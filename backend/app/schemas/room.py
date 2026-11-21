from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field


class RoomBase(BaseModel):
    room_number: str = Field(..., max_length=20, description="Unique room number (e.g., 101)")
    default_package_price: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"), description="Default base rate")
    is_active: bool = True
    notes: Optional[str] = None


class RoomCreate(RoomBase):
    pass


class RoomUpdate(BaseModel):
    default_package_price: Optional[Decimal] = None
    is_active: Optional[bool] = None
    notes: Optional[str] = None


class RoomResponse(RoomBase):
    id: int
    has_active_stay: bool = False
    active_stay_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
