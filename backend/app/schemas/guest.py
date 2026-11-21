from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class GuestBase(BaseModel):
    full_name: str = Field(..., max_length=100)
    mobile_number: str = Field(..., max_length=20)
    email: Optional[str] = None


class GuestCreate(GuestBase):
    pass


class GuestResponse(GuestBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
