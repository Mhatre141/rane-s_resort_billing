from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import DateTime, ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base


class Discount(Base):
    __tablename__ = "discounts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    stay_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("stays.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    discount_type: Mapped[str] = mapped_column(String(20), default="fixed", nullable=False)  # fixed, percentage
    discount_value: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    discount_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    reason: Mapped[str] = mapped_column(String(255), nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    stay: Mapped["Stay"] = relationship("Stay", back_populates="discounts")

    def __repr__(self) -> str:
        return f"<Discount id={self.id} stay_id={self.stay_id} amount={self.discount_amount} reason='{self.reason}'>"

