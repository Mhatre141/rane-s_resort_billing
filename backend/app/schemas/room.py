from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field


class RoomBase(BaseModel):
    room_number: str = Field(..., max_length=20, description="Unique room number (e.g., 101)")
    floor: int = Field(default=1, ge=1, description="Floor number (1, 2, 3)")
    room_type: str = Field(default="Room", max_length=50, description="Room category (e.g., Room, Villa)")
    configuration: Optional[str] = Field(default=None, max_length=100, description="Room configuration (e.g., 4 BHK)")
    default_package_price: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"), description="Default base rate")
    is_active: bool = True
    notes: Optional[str] = None


class RoomCreate(RoomBase):
    pass


class RoomUpdate(BaseModel):
    floor: Optional[int] = Field(default=None, ge=1)
    room_type: Optional[str] = Field(default=None, max_length=50)
    configuration: Optional[str] = Field(default=None, max_length=100)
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
