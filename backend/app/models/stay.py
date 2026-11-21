from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional, List
from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    column,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base


class Stay(Base):
    __tablename__ = "stays"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    invoice_number: Mapped[Optional[str]] = mapped_column(String(50), unique=True, index=True, nullable=True)
    invoice_pdf_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    invoice_storage_key: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    
    room_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("rooms.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    guest_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("guests.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    check_in_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    check_out_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    number_of_guests: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    package_description: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    package_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)

    subtotal: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)
    discount_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)
    tax_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)
    amount_paid: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)
    balance_due: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)

    status: Mapped[str] = mapped_column(String(20), default="active", index=True, nullable=False)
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

    # Relationships
    room: Mapped["Room"] = relationship("Room", back_populates="stays")
    guest: Mapped["Guest"] = relationship("Guest", back_populates="stays")
    orders: Mapped[List["Order"]] = relationship("Order", back_populates="stay")
    payments: Mapped[List["Payment"]] = relationship("Payment", back_populates="stay")
    discounts: Mapped[List["Discount"]] = relationship("Discount", back_populates="stay")

    @property
    def room_number(self) -> Optional[str]:
        return self.room.room_number if self.room else None

    @property
    def guest_name(self) -> Optional[str]:
        return self.guest.full_name if self.guest else None

    @property
    def guest_mobile(self) -> Optional[str]:
        return self.guest.mobile_number if self.guest else None

    @property
    def food_total(self) -> Decimal:
        if not self.orders:
            return Decimal("0.00")
        total = Decimal("0.00")
        for o in self.orders:
            for item in o.items:
                if item.status == "active":
                    total += item.line_total
        return total

    @property
    def total_refunded(self) -> Decimal:
        if not self.payments:
            return Decimal("0.00")
        return sum(
            (p.amount for p in self.payments if p.payment_type == "refund"),
            Decimal("0.00"),
        )

    __table_args__ = (
        # Partial unique index: A room cannot have two active stays simultaneously.
        # Historical stays (checked_out, cancelled) are not constrained.
        Index(
            "uq_active_stay_per_room",
            "room_id",
            unique=True,
            postgresql_where=(column("status") == "active"),
            sqlite_where=(column("status") == "active"),
        ),
    )

    def __repr__(self) -> str:
        return f"<Stay id={self.id} room_id={self.room_id} guest_id={self.guest_id} status='{self.status}'>"

