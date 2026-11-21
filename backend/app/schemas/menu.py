from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel, Field


class MenuCategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    is_active: bool = True


class MenuCategoryCreate(MenuCategoryBase):
    pass


class MenuCategoryResponse(MenuCategoryBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MenuItemBase(BaseModel):
    category_id: int
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    current_price: Decimal = Field(..., ge=Decimal("0.00"))
    is_available: bool = True


class MenuItemCreate(MenuItemBase):
    pass


class MenuItemUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    current_price: Optional[Decimal] = Field(None, ge=Decimal("0.00"))
    is_available: Optional[bool] = None


class MenuItemResponse(MenuItemBase):
    id: int
    category_name: Optional[str] = None
    has_orders: bool = False
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MenuItemDeleteResponse(BaseModel):
    id: int
    name: str
    action: str  # "deleted" or "deactivated"
    message: str
