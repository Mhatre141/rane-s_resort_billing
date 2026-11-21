from typing import Optional
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.api.deps import get_db, get_current_admin
from app.models.settings import ResortSettings
from app.models.user import User
from app.schemas.settings import ResortSettingsResponse, ResortSettingsUpdate

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("", response_model=ResortSettingsResponse)
def get_resort_settings(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> ResortSettingsResponse:
    """Retrieve the primary resort configuration and billing rules."""
    stmt = select(ResortSettings).limit(1)
    settings_obj = db.execute(stmt).scalar_one_or_none()
    if not settings_obj:
        settings_obj = ResortSettings(
            resort_name="Rane's Resort",
            contact_number="+91 98201 54321",
            email="stay@ranesresort.com",
            address="Devbagh Beach Road, Malvan, Maharashtra 416606",
            currency="INR",
            invoice_prefix="RR-",
            tax_enabled=False,
            tax_percentage=Decimal("0.00"),
        )
        db.add(settings_obj)
        db.commit()
        db.refresh(settings_obj)
    return settings_obj


@router.put("", response_model=ResortSettingsResponse)
def update_resort_settings(
    settings_in: ResortSettingsUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> ResortSettingsResponse:
    """Update resort details, tax settings (GST enabled/rate), and branding."""
    stmt = select(ResortSettings).limit(1)
    settings_obj = db.execute(stmt).scalar_one_or_none()
    if not settings_obj:
        settings_obj = ResortSettings(
            resort_name="Rane's Resort",
            contact_number="+91 98201 54321",
            email="stay@ranesresort.com",
            address="Devbagh Beach Road, Malvan, Maharashtra 416606",
            currency="INR",
            invoice_prefix="RR-",
            tax_enabled=False,
            tax_percentage=Decimal("0.00"),
        )
        db.add(settings_obj)

    update_data = settings_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(settings_obj, field, val)

    db.commit()
    db.refresh(settings_obj)
    return settings_obj
