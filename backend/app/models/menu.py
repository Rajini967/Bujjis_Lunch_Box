from datetime import date, datetime, timezone
from decimal import Decimal
from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class FoodCategory(Base):
    __tablename__ = "food_categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    dietary_type: Mapped[str] = mapped_column(String(20), default="veg", index=True, nullable=False)  # veg | non_veg | both
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    items = relationship("FoodItem", back_populates="category")


class FoodItem(Base):
    __tablename__ = "food_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    category_id: Mapped[int] = mapped_column(Integer, ForeignKey("food_categories.id", ondelete="RESTRICT"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(150), index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(170), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    dietary_type: Mapped[str] = mapped_column(String(20), default="veg", index=True, nullable=False)  # veg | non_veg
    image_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)
    is_daily_special: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    package_tag: Mapped[str] = mapped_column(String(40), default="daily", nullable=False)  # daily | festival | travel | combo
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    category = relationship("FoodCategory", back_populates="items")
    daily_menus = relationship("DailyMenu", back_populates="food_item", cascade="all, delete-orphan")


class DailyMenu(Base):
    __tablename__ = "daily_menus"
    __table_args__ = (
        UniqueConstraint("menu_date", "meal_slot", "food_item_id", name="uq_daily_menu_date_slot_item"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    menu_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    meal_slot: Mapped[str] = mapped_column(String(20), default="lunch", index=True, nullable=False)  # lunch | dinner | both
    food_item_id: Mapped[int] = mapped_column(Integer, ForeignKey("food_items.id", ondelete="CASCADE"), index=True, nullable=False)
    special_price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)
    notes: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    food_item = relationship("FoodItem", back_populates="daily_menus")
