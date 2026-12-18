from datetime import date, datetime, timezone
from decimal import Decimal
from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, JSON, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class SubscriptionPlan(Base):
    __tablename__ = "subscription_plans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(140), nullable=False)
    duration_type: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # weekly | monthly
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False)  # e.g. 7 or 30 (admin controlled)
    meal_type: Mapped[str] = mapped_column(String(30), index=True, nullable=False)  # lunch_only | dinner_only | lunch_and_dinner
    dietary_type: Mapped[str] = mapped_column(String(20), default="veg", nullable=False)  # veg | non_veg | mixed
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    subscriptions = relationship("Subscription", back_populates="plan")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    subscription_number: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="RESTRICT"), index=True, nullable=False)
    plan_id: Mapped[int] = mapped_column(Integer, ForeignKey("subscription_plans.id", ondelete="RESTRICT"), index=True, nullable=False)
    address_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("customer_addresses.id", ondelete="SET NULL"), nullable=True)
    delivery_address_snapshot: Mapped[dict] = mapped_column(JSON, nullable=False)
    start_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    price_paid: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    payment_method: Mapped[str] = mapped_column(String(20), default="cod", nullable=False)  # cod
    payment_status: Mapped[str] = mapped_column(String(30), default="pending", index=True, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="pending", index=True, nullable=False)  # pending | active | paused | expired | cancelled
    skipped_dates: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    paused_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    renewal_reminded: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="subscriptions")
    plan = relationship("SubscriptionPlan", back_populates="subscriptions")
    payments = relationship("Payment", back_populates="subscription")
    tracking_events = relationship("DeliveryTracking", back_populates="subscription", cascade="all, delete-orphan")


class SubscriptionMenu(Base):
    __tablename__ = "subscription_menu"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    day_of_week: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # monday..sunday or date label
    menu_date: Mapped[date | None] = mapped_column(Date, index=True, nullable=True)
    meal_slot: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # lunch | dinner
    dietary_type: Mapped[str] = mapped_column(String(20), default="veg", nullable=False)  # veg | non_veg
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    items_description: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
