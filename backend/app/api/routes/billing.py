from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_admin
from app.models.user import User
from app.schemas.discount import DiscountCreate, DiscountResponse
from app.schemas.billing import CheckoutRequest, BillSummaryResponse
from app.schemas.stay import StayResponse
from app.services.billing_service import billing_service

router = APIRouter(prefix="/billing", tags=["Billing & Checkout"])


@router.post("/discounts", response_model=DiscountResponse, status_code=status.HTTP_201_CREATED)
def apply_discount(
    discount_in: DiscountCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> DiscountResponse:
    """
    Apply a fixed amount or percentage discount to an active stay.
    Requires a mandatory audit reason and validates that discount does not exceed subtotal.
    """
    return billing_service.apply_discount(db, discount_in=discount_in)


@router.get("/summary/{stay_id}", response_model=BillSummaryResponse)
def get_bill_summary(
    stay_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> BillSummaryResponse:
    """
    Retrieve comprehensive bill breakdown and checkout eligibility status.
    """
    return billing_service.get_bill_summary(db, stay_id=stay_id)


@router.post("/checkout", response_model=StayResponse)
def checkout_stay(
    checkout_in: CheckoutRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> StayResponse:
    """
    Close active stay bill and checkout guest.
    Enforces that remaining balance due is 0.00 and releases the room.
    """
    stay = billing_service.checkout_stay(db, stay_id=checkout_in.stay_id, notes=checkout_in.notes)
    return stay

