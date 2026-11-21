from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import select, or_
from app.api.deps import get_db, get_current_admin
from app.models.guest import Guest
from app.models.stay import Stay
from app.models.order import Order
from app.models.user import User
from app.schemas.guest import GuestResponse, GuestCreate
from app.schemas.stay import StayResponse
from app.services.billing_service import billing_service

router = APIRouter(prefix="/guests", tags=["Guests"])


@router.get("", response_model=List[GuestResponse])
def list_guests(
    q: Optional[str] = Query(None, description="Search by name or mobile number"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[GuestResponse]:
    """Search and list resort guests."""
    stmt = select(Guest)
    if q:
        search_filter = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Guest.full_name.ilike(search_filter),
                Guest.mobile_number.like(search_filter),
            )
        )
    stmt = stmt.order_by(Guest.full_name.asc()).offset(offset).limit(limit)
    return db.execute(stmt).scalars().all()


@router.get("/{guest_id}", response_model=GuestResponse)
def get_guest(
    guest_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> GuestResponse:
    """Retrieve details for a specific guest."""
    guest = db.get(Guest, guest_id)
    if not guest:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Guest with id {guest_id} not found",
        )
    return guest


@router.get("/{guest_id}/history", response_model=List[StayResponse])
def get_guest_stay_history(
    guest_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[StayResponse]:
    """Retrieve complete historical stays and invoices for a specific guest."""
    guest = db.get(Guest, guest_id)
    if not guest:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Guest with id {guest_id} not found",
        )

    stmt = (
        select(Stay)
        .options(
            joinedload(Stay.room),
            joinedload(Stay.guest),
            joinedload(Stay.orders).joinedload(Order.items),
            joinedload(Stay.payments),
            joinedload(Stay.discounts),
        )
        .where(Stay.guest_id == guest_id)
        .order_by(Stay.check_in_at.desc())
    )
    stays = db.execute(stmt).unique().scalars().all()
    for s in stays:
        billing_service.recalculate_stay_totals(db, s)
    return stays


@router.post("", response_model=GuestResponse, status_code=status.HTTP_201_CREATED)
def create_guest(
    guest_in: GuestCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> GuestResponse:
    """Register a new guest in the resort registry."""
    guest = Guest(
        full_name=guest_in.full_name.strip(),
        mobile_number=guest_in.mobile_number.strip(),
        email=guest_in.email.strip().lower() if guest_in.email else None,
    )
    db.add(guest)
    db.commit()
    db.refresh(guest)
    return guest
