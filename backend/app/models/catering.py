from datetime import date, datetime, timezone
from decimal import Decimal
from sqlalchemy import Date, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class CateringRequest(Base):
    __tablename__ = "catering_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    request_number: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    user_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    customer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    email: Mapped[str] = mapped_column(String(180), default="", nullable=False)
    event_type: Mapped[str] = mapped_column(String(100), nullable=False)
    group_size_category: Mapped[str] = mapped_column(String(30), default="small", nullable=False)  # small | large | corporate
    event_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    guest_count: Mapped[int] = mapped_column(Integer, nullable=False)
    dietary_preference: Mapped[str] = mapped_column(String(30), nullable=False)  # veg | non_veg | both
    delivery_location: Mapped[str] = mapped_column(Text, nullable=False)
    additional_requirements: Mapped[str] = mapped_column(Text, default="", nullable=False)
    quoted_amount: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    quotation_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    advance_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"), nullable=False)
    advance_paid: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"), nullable=False)
    remaining_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"), nullable=False)
    payment_status: Mapped[str] = mapped_column(String(30), default="pending", index=True, nullable=False)  # pending | partial | paid
    status: Mapped[str] = mapped_column(String(30), default="pending", index=True, nullable=False)  # pending | quoted | approved | confirmed | rejected | completed
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="catering_requests")
