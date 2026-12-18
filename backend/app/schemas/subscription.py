from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

from app.schemas.order import DeliveryAddressInput, TrackingOut


class SubscriptionPlanCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=140)
    duration_type: Literal["weekly", "monthly"]
    duration_days: int = Field(..., ge=1, le=365)
    meal_type: Literal["lunch_only", "dinner_only", "lunch_and_dinner"]
    dietary_type: Literal["veg", "non_veg", "mixed"] = "veg"
    price: Decimal = Field(..., gt=0)
    description: str = Field(default="", max_length=1000)
    is_active: bool = True


class SubscriptionPlanUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=3, max_length=140)
    duration_type: Optional[Literal["weekly", "monthly"]] = None
    duration_days: Optional[int] = Field(None, ge=1, le=365)
    meal_type: Optional[Literal["lunch_only", "dinner_only", "lunch_and_dinner"]] = None
    dietary_type: Optional[Literal["veg", "non_veg", "mixed"]] = None
    price: Optional[Decimal] = Field(None, gt=0)
    description: Optional[str] = Field(None, max_length=1000)
    is_active: Optional[bool] = None


class SubscriptionPlanOut(BaseModel):
    id: int
    name: str
    duration_type: str
    duration_days: int
    meal_type: str
    dietary_type: str
    price: Decimal
    description: str
    is_active: bool

    model_config = {"from_attributes": True}


class SubscriptionCreate(BaseModel):
    plan_id: int
    start_date: date
    address_id: Optional[int] = None
    delivery_address: Optional[DeliveryAddressInput] = None
    payment_method: Literal["cod"] = "cod"
    notes: str = Field(default="", max_length=500)


class SubscriptionOut(BaseModel):
    id: int
    subscription_number: str
    user_id: int
    plan_id: int
    delivery_address_snapshot: dict
    start_date: date
    end_date: date
    price_paid: Decimal
    payment_method: str
    payment_status: str
    status: str
    skipped_dates: List[str] = []
    paused_at: Optional[datetime] = None
    renewal_reminded: bool = False
    notes: str
    created_at: datetime
    plan: SubscriptionPlanOut
    tracking_events: List[TrackingOut] = []

    model_config = {"from_attributes": True}


class SubscriptionStatusUpdate(BaseModel):
    status: Optional[Literal["pending", "pending_payment", "active", "paused", "expired", "cancelled"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    extend_days: Optional[int] = Field(None, ge=1, le=365)
    add_skip_date: Optional[date] = None
    remove_skip_date: Optional[date] = None
    renewal_reminded: Optional[bool] = None
    payment_status: Optional[Literal["pending", "paid", "failed"]] = None
    notes: Optional[str] = Field(None, max_length=500)


class SubscriptionDeliveryLogCreate(BaseModel):
    delivery_date: date
    meal_slot: Literal["lunch", "dinner"]
    status: Literal["scheduled", "preparing", "packed", "out_for_delivery", "delivered", "skipped"]
    notes: str = Field(default="", max_length=500)


class SubscriptionMenuCreate(BaseModel):
    day_of_week: Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    menu_date: Optional[date] = None
    meal_slot: Literal["lunch", "dinner"]
    dietary_type: Literal["veg", "non_veg"] = "veg"
    title: str = Field(..., min_length=2, max_length=150)
    items_description: str = Field(..., min_length=4, max_length=1000)
    is_active: bool = True


class SubscriptionMenuUpdate(BaseModel):
    day_of_week: Optional[Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]] = None
    menu_date: Optional[date] = None
    meal_slot: Optional[Literal["lunch", "dinner"]] = None
    dietary_type: Optional[Literal["veg", "non_veg"]] = None
    title: Optional[str] = Field(None, min_length=2, max_length=150)
    items_description: Optional[str] = Field(None, min_length=4, max_length=1000)
    is_active: Optional[bool] = None


class SubscriptionMenuOut(BaseModel):
    id: int
    day_of_week: str
    menu_date: Optional[date]
    meal_slot: str
    dietary_type: str
    title: str
    items_description: str
    is_active: bool

    model_config = {"from_attributes": True}
