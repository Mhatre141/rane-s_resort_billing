from decimal import Decimal
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import select
from app.api.deps import get_db, get_current_admin
from app.models.stay import Stay
from app.models.room import Room
from app.models.guest import Guest
from app.models.payment import Payment
from app.models.order import Order, OrderItem
from app.models.user import User
from app.schemas.stay import StayResponse, StayCreate
from app.services.billing_service import billing_service

router = APIRouter(prefix="/stays", tags=["Stays & Billing"])


@router.get("", response_model=List[StayResponse])
def list_stays(
    room_id: Optional[int] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[StayResponse]:
    """List historical or active stays/bills."""
    stmt = (
        select(Stay)
        .options(
            joinedload(Stay.room),
            joinedload(Stay.guest),
            joinedload(Stay.orders).joinedload(Order.items),
            joinedload(Stay.payments),
            joinedload(Stay.discounts),
        )
    )
    if room_id:
        stmt = stmt.where(Stay.room_id == room_id)
    if status_filter:
        stmt = stmt.where(Stay.status == status_filter)
    stmt = stmt.order_by(Stay.check_in_at.desc()).offset(offset).limit(limit)
    stays = db.execute(stmt).unique().scalars().all()
    for s in stays:
        billing_service.recalculate_stay_totals(db, s)
    return stays


@router.get("/active/{room_id}", response_model=Optional[StayResponse])
def get_active_stay_for_room(
    room_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> Optional[StayResponse]:
    """Retrieve the current active running stay and bill for a room, if any."""
    stmt = (
        select(Stay)
        .options(
            joinedload(Stay.room),
            joinedload(Stay.guest),
            joinedload(Stay.orders).joinedload(Order.items),
            joinedload(Stay.payments),
            joinedload(Stay.discounts),
        )
        .where(Stay.room_id == room_id, Stay.status == "active")
    )
    stay = db.execute(stmt).unique().scalar_one_or_none()
    if stay:
        billing_service.recalculate_stay_totals(db, stay)
    return stay


@router.get("/{stay_id}", response_model=StayResponse)
def get_stay_by_id(
    stay_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> StayResponse:
    """Retrieve specific stay by ID."""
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
    return stay


@router.post("", response_model=StayResponse, status_code=status.HTTP_201_CREATED)
def create_stay(
    stay_in: StayCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> StayResponse:
    """Create a new stay / check in guest to a room."""
    room = db.get(Room, stay_in.room_id)
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Room with id {stay_in.room_id} not found",
        )
    if not room.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Room {room.room_number} is deactivated",
        )

    # Check if room already has an active stay
    existing_active = db.execute(
        select(Stay).where(Stay.room_id == room.id, Stay.status == "active")
    ).scalar_one_or_none()
    if existing_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Room {room.room_number} already has an active stay (ID: {existing_active.id})",
        )

    # Find or create Guest by mobile number
    guest = db.execute(
        select(Guest).where(Guest.mobile_number == stay_in.mobile_number.strip())
    ).scalar_one_or_none()

    if not guest:
        guest = Guest(
            full_name=stay_in.guest_name.strip(),
            mobile_number=stay_in.mobile_number.strip(),
            email=stay_in.email.strip() if stay_in.email else None,
        )
        db.add(guest)
        db.flush()
    else:
        guest.full_name = stay_in.guest_name.strip()
        if stay_in.email:
            guest.email = stay_in.email.strip()
        db.flush()

    subtotal = stay_in.package_amount
    total_amount = stay_in.package_amount
    balance_due = max(Decimal("0.00"), total_amount - stay_in.advance_payment)

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        number_of_guests=stay_in.number_of_guests,
        package_description=stay_in.package_description,
        package_amount=stay_in.package_amount,
        subtotal=subtotal,
        discount_amount=Decimal("0.00"),
        tax_amount=Decimal("0.00"),
        total_amount=total_amount,
        amount_paid=stay_in.advance_payment,
        balance_due=balance_due,
        status="active",
        notes=stay_in.notes,
    )
    db.add(stay)
    db.flush()

    if stay_in.advance_payment > Decimal("0.00"):
        payment = Payment(
            stay_id=stay.id,
            amount=stay_in.advance_payment,
            payment_method="cash",
            payment_type="advance",
            notes="Initial advance payment during check-in",
        )
        db.add(payment)

    db.commit()
    db.refresh(stay)

    # Load relationships for full serialization
    stmt = (
        select(Stay)
        .options(
            joinedload(Stay.room),
            joinedload(Stay.guest),
            joinedload(Stay.orders).joinedload(Order.items),
            joinedload(Stay.payments),
            joinedload(Stay.discounts),
        )
        .where(Stay.id == stay.id)
    )
    return db.execute(stmt).unique().scalar_one()
