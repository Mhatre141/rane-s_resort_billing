from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel, Field


class PaymentSplit(BaseModel):
    amount: Decimal = Field(..., gt=Decimal("0.00"), description="Split payment amount")
    payment_method: str = Field(..., pattern="^(cash|upi|card)$", description="Method: cash, upi, card")
    transaction_reference: Optional[str] = Field(None, max_length=100, description="UPI/Card transaction ID")
    notes: Optional[str] = Field(None, description="Optional notes")


class PaymentCreate(BaseModel):
    stay_id: int = Field(..., description="ID of active stay")
    payment_type: str = Field(default="regular", description="Payment type: regular or advance")
    splits: Optional[List[PaymentSplit]] = Field(None, description="List of payment splits if paying with multiple methods")
    amount: Optional[Decimal] = Field(None, gt=Decimal("0.00"), description="Single payment amount if not splitting")
    payment_method: Optional[str] = Field(None, pattern="^(cash|upi|card)$", description="Method if single payment")
    transaction_reference: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = None


class RefundCreate(BaseModel):
    stay_id: int = Field(..., description="ID of active stay")
    original_payment_id: Optional[int] = Field(None, description="ID of original payment transaction being refunded")
    amount: Decimal = Field(..., gt=Decimal("0.00"), description="Refund amount")
    reason: str = Field(..., min_length=2, max_length=255, description="Mandatory reason for refund")
    payment_method: Optional[str] = Field(None, pattern="^(cash|upi|card)$", description="Method used for refund")
    transaction_reference: Optional[str] = Field(None, max_length=100)


class PaymentResponse(BaseModel):
    id: int
    stay_id: int
    amount: Decimal
    payment_method: str
    transaction_reference: Optional[str] = None
    payment_type: str
    original_payment_id: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

