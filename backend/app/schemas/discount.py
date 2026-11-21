from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field


class DiscountCreate(BaseModel):
    stay_id: int = Field(..., description="ID of active stay")
    discount_type: str = Field(default="fixed", pattern="^(fixed|percentage)$", description="Discount type: fixed or percentage")
    discount_value: Decimal = Field(..., gt=Decimal("0.00"), description="Value of discount (amount in ₹ or percentage %)")
    reason: str = Field(..., min_length=2, max_length=255, description="Mandatory audit reason for discount")


class DiscountResponse(BaseModel):
    id: int
    stay_id: int
    discount_type: str
    discount_value: Decimal
    discount_amount: Decimal
    reason: str
    created_at: datetime

    class Config:
        from_attributes = True

