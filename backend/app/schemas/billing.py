from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel, Field
from app.schemas.discount import DiscountResponse
from app.schemas.payment import PaymentResponse
from app.schemas.order import OrderResponse


class CheckoutRequest(BaseModel):
    stay_id: int = Field(..., description="ID of stay being checked out")
    notes: Optional[str] = Field(None, description="Checkout notes or remarks")


class BillSummaryResponse(BaseModel):
    stay_id: int
    invoice_number: Optional[str] = None
    room_id: int
    room_number: str
    guest_name: str
    guest_mobile: str
    check_in_at: datetime
    check_out_at: Optional[datetime] = None
    status: str

    package_amount: Decimal
    package_description: Optional[str] = None
    food_total: Decimal
    subtotal: Decimal
    discount_amount: Decimal
    discounts: List[DiscountResponse] = []
    tax_amount: Decimal
    total_amount: Decimal

    total_paid: Decimal
    total_refunded: Decimal
    net_paid: Decimal
    balance_due: Decimal
    can_checkout: bool

    payments: List[PaymentResponse] = []
    orders: List[OrderResponse] = []
    created_at: datetime
    updated_at: datetime

