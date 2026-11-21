import urllib.parse
from datetime import datetime, date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import select, and_, or_
from app.api.deps import get_db, get_current_admin
from app.models.stay import Stay
from app.models.room import Room
from app.models.guest import Guest
from app.models.order import Order
from app.models.payment import Payment
from app.models.discount import Discount
from app.models.settings import ResortSettings
from app.models.user import User
from app.schemas.stay import StayResponse
from app.services.pdf_service import pdf_service
from app.services.storage_service import storage_service
from app.services.billing_service import billing_service

router = APIRouter(prefix="/invoices", tags=["Invoices & History"])


@router.get("", response_model=List[StayResponse])
def list_invoices(
    search: Optional[str] = Query(None, description="General search query"),
    invoice_number: Optional[str] = Query(None, description="Filter by invoice number"),
    guest_name: Optional[str] = Query(None, description="Filter by guest name"),
    mobile: Optional[str] = Query(None, description="Filter by mobile number"),
    room_number: Optional[str] = Query(None, description="Filter by room number"),
    date_from: Optional[str] = Query(None, description="Filter check-in from date (YYYY-MM-DD)"),
    date_to: Optional[str] = Query(None, description="Filter check-in to date (YYYY-MM-DD)"),
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by stay status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[StayResponse]:
    """
    Search and filter historical invoices and guest billing history.
    Supports multi-criteria filtering across invoice number, guest name, mobile, room, and dates.
    """
    stmt = (
        select(Stay)
        .join(Stay.room)
        .join(Stay.guest)
        .options(
            joinedload(Stay.room),
            joinedload(Stay.guest),
            joinedload(Stay.orders).joinedload(Order.items),
            joinedload(Stay.payments),
            joinedload(Stay.discounts),
        )
    )

    filters = []

    # Free text search across multiple dimensions
    if isinstance(search, str) and search.strip():
        term = f"%{search.strip()}%"
        filters.append(
            or_(
                Stay.invoice_number.ilike(term),
                Guest.full_name.ilike(term),
                Guest.mobile_number.ilike(term),
                Room.room_number.ilike(term),
            )
        )

    if isinstance(invoice_number, str) and invoice_number.strip():
        filters.append(Stay.invoice_number.ilike(f"%{invoice_number.strip()}%"))

    if isinstance(guest_name, str) and guest_name.strip():
        filters.append(Guest.full_name.ilike(f"%{guest_name.strip()}%"))

    if isinstance(mobile, str) and mobile.strip():
        filters.append(Guest.mobile_number.ilike(f"%{mobile.strip()}%"))

    if isinstance(room_number, str) and room_number.strip():
        filters.append(Room.room_number.ilike(f"%{room_number.strip()}%"))

    if isinstance(status_filter, str) and status_filter.strip():
        filters.append(Stay.status == status_filter.strip().lower())

    if isinstance(date_from, str) and date_from.strip():
        try:
            dt_from = datetime.fromisoformat(date_from.strip())
            filters.append(Stay.check_in_at >= dt_from)
        except ValueError:
            pass

    if isinstance(date_to, str) and date_to.strip():
        try:
            dt_to = datetime.fromisoformat(date_to.strip())
            filters.append(Stay.check_in_at <= dt_to)
        except ValueError:
            pass

    if filters:
        stmt = stmt.where(and_(*filters))

    stmt = stmt.order_by(Stay.check_in_at.desc()).offset(offset).limit(limit)
    stays = db.execute(stmt).unique().scalars().all()

    for s in stays:
        billing_service.recalculate_stay_totals(db, s)

    return stays


@router.get("/storage-status")
def get_storage_configuration_status(
    current_admin: User = Depends(get_current_admin),
):
    """Inspect persistent object storage status (Cloudflare R2 / AWS S3)."""
    return storage_service.get_configuration_status()


@router.get("/{stay_id}/pdf")
def get_invoice_pdf(
    stay_id: int,
    download: bool = Query(False, description="Set True to force browser download attachment"),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """
    Generate or retrieve the official PDF invoice for a stay.
    Returns binary PDF with appropriate Content-Disposition headers.
    """
    stmt = (
        select(Stay)
        .options(
            joinedload(Stay.room),
            joinedload(Stay.guest),
            joinedload(Stay.orders).joinedload(Order.items),
            joinedload(Stay.payments),
            joinedload(Stay.discounts),
        )
        .where(Stay.id == stay_id)
    )
    stay = db.execute(stmt).unique().scalar_one_or_none()
    if not stay:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Stay with id {stay_id} not found",
        )

    # Recalculate totals
    billing_service.recalculate_stay_totals(db, stay)

    inv_num = stay.invoice_number or f"INV-{stay.id:04d}"
    filename = f"Invoice-{inv_num}.pdf"

    # Try retrieving from storage if already saved
    pdf_bytes = None
    if stay.invoice_storage_key:
        pdf_bytes = storage_service.get_invoice_pdf(stay.invoice_storage_key, filename=filename)

    # If not stored or not found, generate on-the-fly and save
    if not pdf_bytes:
        settings_obj = db.execute(select(ResortSettings)).scalars().first()
        pdf_bytes = pdf_service.generate_invoice_pdf(stay, settings=settings_obj)
        upload_res = storage_service.upload_invoice_pdf(pdf_bytes, filename=filename, stay_id=stay.id)
        stay.invoice_pdf_url = upload_res.get("public_url")
        stay.invoice_storage_key = upload_res.get("storage_key")
        db.commit()

    disposition_type = "attachment" if download else "inline"
    headers = {
        "Content-Disposition": f'{disposition_type}; filename="{filename}"',
        "Content-Type": "application/pdf",
        "Cache-Control": "private, max-age=3600",
    }
    return Response(content=pdf_bytes, media_type="application/pdf", headers=headers)


@router.post("/{stay_id}/generate")
def generate_or_regenerate_invoice(
    stay_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """
    Explicitly generate or refresh the persistent PDF invoice.
    """
    stmt = (
        select(Stay)
        .options(
            joinedload(Stay.room),
            joinedload(Stay.guest),
            joinedload(Stay.orders).joinedload(Order.items),
            joinedload(Stay.payments),
            joinedload(Stay.discounts),
        )
        .where(Stay.id == stay_id)
    )
    stay = db.execute(stmt).unique().scalar_one_or_none()
    if not stay:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Stay with id {stay_id} not found",
        )

    billing_service.recalculate_stay_totals(db, stay)

    if not stay.invoice_number:
        year = datetime.now().year
        count = db.execute(select(Stay.id).where(Stay.invoice_number.isnot(None))).scalars().all()
        stay.invoice_number = f"INV-{year}-{len(count) + 1:04d}"

    filename = f"Invoice-{stay.invoice_number}.pdf"
    settings_obj = db.execute(select(ResortSettings)).scalars().first()
    pdf_bytes = pdf_service.generate_invoice_pdf(stay, settings=settings_obj)
    upload_res = storage_service.upload_invoice_pdf(pdf_bytes, filename=filename, stay_id=stay.id)

    stay.invoice_pdf_url = upload_res.get("public_url")
    stay.invoice_storage_key = upload_res.get("storage_key")
    db.commit()

    return {
        "success": True,
        "stay_id": stay.id,
        "invoice_number": stay.invoice_number,
        "invoice_pdf_url": stay.invoice_pdf_url,
        "storage_key": stay.invoice_storage_key,
        "storage_provider": upload_res.get("provider"),
    }


@router.get("/{stay_id}/whatsapp")
def get_whatsapp_share_details(
    stay_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """
    Generate WhatsApp share link and prefilled message for guest invoicing.
    Provides clear instructions when manual PDF attachment is required.
    """
    stmt = (
        select(Stay)
        .options(
            joinedload(Stay.room),
            joinedload(Stay.guest),
        )
        .where(Stay.id == stay_id)
    )
    stay = db.execute(stmt).unique().scalar_one_or_none()
    if not stay:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Stay with id {stay_id} not found",
        )

    guest_name = stay.guest.full_name if stay.guest else "Valued Guest"
    raw_mobile = stay.guest.mobile_number if stay.guest else ""
    # Clean mobile number: remove spaces, dashes, parentheses
    clean_mobile = "".join([c for c in raw_mobile if c.isdigit()])
    # Prepend India 91 if 10-digit number
    if len(clean_mobile) == 10:
        clean_mobile = f"91{clean_mobile}"

    inv_num = stay.invoice_number or f"INV-{stay.id:04d}"
    amount = f"{Number(stay.total_amount):.2f}"
    room_num = stay.room.room_number if stay.room else str(stay.room_id)

    has_public_url = bool(stay.invoice_pdf_url and not stay.invoice_pdf_url.startswith("/api/"))
    pdf_download_url = stay.invoice_pdf_url or f"/api/v1/invoices/{stay.id}/pdf"

    if has_public_url:
        message = (
            f"Dear {guest_name}, thank you for choosing Rane's Resort! "
            f"Your invoice #{inv_num} for Cottage {room_num} (Total: ₹{amount}) has been generated. "
            f"You can view and download your official invoice here: {stay.invoice_pdf_url} "
            f"\n\nWe hope you had a relaxing stay and look forward to welcoming you again! 🌊🏖️"
        )
    else:
        message = (
            f"Dear {guest_name}, thank you for choosing Rane's Resort! "
            f"Your invoice #{inv_num} for Cottage {room_num} (Total: ₹{amount}) has been finalized. "
            f"Please find your invoice PDF attached below. "
            f"\n\nWe hope you had a relaxing coastal holiday and look forward to your next visit! 🌊🏖️"
        )

    encoded_msg = urllib.parse.quote(message)
    whatsapp_url = f"https://api.whatsapp.com/send?phone={clean_mobile}&text={encoded_msg}"

    return {
        "stay_id": stay.id,
        "guest_name": guest_name,
        "mobile": raw_mobile,
        "clean_mobile": clean_mobile,
        "invoice_number": inv_num,
        "total_amount": stay.total_amount,
        "balance_due": stay.balance_due,
        "pdf_download_url": pdf_download_url,
        "has_public_link": has_public_url,
        "prefilled_message": message,
        "whatsapp_url": whatsapp_url,
        "instructions": (
            "Clicking the WhatsApp button opens WhatsApp with this prefilled message. "
            "If using local storage, download the PDF first using the 'Download PDF' button and attach it in the WhatsApp chat."
        ),
    }


def Number(val) -> float:
    try:
        return float(val)
    except (ValueError, TypeError):
        return 0.0
