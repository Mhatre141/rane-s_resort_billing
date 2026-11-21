from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel, Field


class OrderItemCreate(BaseModel):
    menu_item_id: Optional[int] = Field(None, description="Menu item ID if selected from menu catalog")
    item_name: Optional[str] = Field(None, max_length=100, description="Required for custom items or overrides")
    unit_price: Optional[Decimal] = Field(None, ge=Decimal("0.00"), description="Unit price for custom items or overrides")
    quantity: int = Field(default=1, ge=1, description="Quantity ordered (must be >= 1)")


class OrderCreate(BaseModel):
    stay_id: int = Field(..., description="ID of the active stay")
    notes: Optional[str] = Field(None, description="Special cooking or delivery notes")
    items: List[OrderItemCreate] = Field(..., min_length=1, description="List of items to order")


class OrderItemCancelRequest(BaseModel):
    cancellation_reason: str = Field(..., min_length=2, description="Mandatory audit reason for item cancellation")


class OrderItemResponse(BaseModel):
    id: int
    order_id: int
    menu_item_id: Optional[int] = None
    item_name_snapshot: str
    unit_price_snapshot: Decimal
    quantity: int
    line_total: Decimal
    status: str
    cancellation_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class OrderResponse(BaseModel):
    id: int
    stay_id: int
    order_number: str
    status: str
    notes: Optional[str] = None
    order_total: Decimal = Decimal("0.00")
    items: List[OrderItemResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

