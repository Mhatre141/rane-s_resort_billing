from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field


class ResortSettingsUpdate(BaseModel):
    resort_name: Optional[str] = Field(None, max_length=100)
    contact_number: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = None
    logo_url: Optional[str] = None
    currency: Optional[str] = Field(None, max_length=10)
    invoice_prefix: Optional[str] = Field(None, max_length=10)
    tax_enabled: Optional[bool] = None
    tax_percentage: Optional[Decimal] = Field(None, ge=Decimal("0.00"), le=Decimal("100.00"))


class ResortSettingsResponse(BaseModel):
    id: int
    resort_name: str
    contact_number: str
    email: str
    address: str
    logo_url: Optional[str] = None
    currency: str
    invoice_prefix: str
    tax_enabled: bool
    tax_percentage: Decimal
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
