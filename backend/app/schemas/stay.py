from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel, Field
from app.schemas.order import OrderResponse
from app.schemas.payment import PaymentResponse
from app.schemas.discount import DiscountResponse


class StayBase(BaseModel):
    room_id: int
    guest_id: int
    number_of_guests: int = 1
    package_description: Optional[str] = None
    package_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"))
    notes: Optional[str] = None


class StayCreate(BaseModel):
    room_id: int
    guest_name: str = Field(..., min_length=1, max_length=100)
    mobile_number: str = Field(..., min_length=5, max_length=20)
    email: Optional[str] = None
    number_of_guests: int = Field(default=1, ge=1)
    package_description: Optional[str] = None
    package_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"))
    advance_payment: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"))
    notes: Optional[str] = None


class StayResponse(BaseModel):
    id: int
    invoice_number: Optional[str] = None
    invoice_pdf_url: Optional[str] = None
    room_id: int
    room_number: Optional[str] = None
    guest_id: int
    guest_name: Optional[str] = None
    guest_mobile: Optional[str] = None
    check_in_at: datetime
    check_out_at: Optional[datetime] = None
    number_of_guests: int
    package_description: Optional[str] = None
    package_amount: Decimal
    food_total: Decimal = Decimal("0.00")
    subtotal: Decimal
    discount_amount: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    amount_paid: Decimal
    total_refunded: Decimal = Decimal("0.00")
    balance_due: Decimal
    status: str
    notes: Optional[str] = None
    orders: List[OrderResponse] = []
    payments: List[PaymentResponse] = []
    discounts: List[DiscountResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
