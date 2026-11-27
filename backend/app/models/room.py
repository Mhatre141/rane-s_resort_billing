from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional, List
from sqlalchemy import Boolean, DateTime, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base


class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    room_number: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    floor: Mapped[int] = mapped_column(Integer, default=1, server_default="1", nullable=False)
    room_type: Mapped[str] = mapped_column(String(50), default="Room", server_default="Room", nullable=False)
    configuration: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    default_package_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships: One room has many stays over time
    stays: Mapped[List["Stay"]] = relationship("Stay", back_populates="room")

    def __repr__(self) -> str:
        return f"<Room id={self.id} room_number='{self.room_number}' active={self.is_active}>"

