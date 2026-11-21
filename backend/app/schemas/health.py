from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(default="healthy", description="Application service status")
    app: str = Field(default="Rane's Resort Billing System")
    version: str = Field(default="1.0.0")
    environment: str = Field(default="development")
    database: Dict[str, Any] = Field(description="Database connectivity diagnostics")
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat() + "Z")

