from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.api.deps import get_db, get_current_admin
from app.models.payment import Payment
from app.models.user import User
from app.schemas.payment import (
    PaymentCreate,
    RefundCreate,
    PaymentResponse,
)
from app.services.billing_service import billing_service

router = APIRouter(prefix="/payments", tags=["Payments & Refunds"])


@router.get("", response_model=List[PaymentResponse])
def list_payments(
    stay_id: Optional[int] = Query(None, description="Filter payments by Stay ID"),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[PaymentResponse]:
    """List recorded payments, advance receipts, and refunds for a stay."""
    stmt = select(Payment)
    if stay_id:
        stmt = stmt.where(Payment.stay_id == stay_id)
    stmt = stmt.order_by(Payment.created_at.desc())
    return db.execute(stmt).scalars().all()


@router.post("", response_model=List[PaymentResponse], status_code=status.HTTP_201_CREATED)
def record_payment(
    payment_in: PaymentCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[PaymentResponse]:
    """
    Record payment against an active stay.
    Supports single payment or split payments across Cash, UPI, and Card.
    """
    return billing_service.record_payment(db, payment_in=payment_in)


@router.post("/refund", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
def record_refund(
    refund_in: RefundCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> PaymentResponse:
    """
    Issue an audited refund against recorded payments.
    Preserves original payment records and excludes refunded amount from stay total.
    """
    return billing_service.record_refund(db, refund_in=refund_in)
