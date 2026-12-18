from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

from app.schemas.menu import FoodItemOut


class CartItemAdd(BaseModel):
    food_item_id: int
    quantity: int = Field(default=1, ge=1, le=50)


class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=0, le=50)


class CartItemOut(BaseModel):
    id: int
    food_item_id: int
    quantity: int
    food_item: FoodItemOut

    model_config = {"from_attributes": True}


class CartOut(BaseModel):
    id: int
    items: List[CartItemOut]
    subtotal: Decimal
    delivery_fee: Decimal
    tax_amount: Decimal
    total_amount: Decimal


class DeliveryAddressInput(BaseModel):
    recipient_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=8, max_length=20)
    address_line1: str = Field(..., min_length=4, max_length=255)
    address_line2: str = Field(default="", max_length=255)
    landmark: str = Field(default="", max_length=150)
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    postal_code: str = Field(..., min_length=4, max_length=20)
    delivery_instructions: str = Field(default="", max_length=500)


class OrderCreate(BaseModel):
    address_id: Optional[int] = None
    delivery_address: Optional[DeliveryAddressInput] = None
    meal_slot: Literal["lunch", "dinner", "anytime"] = "lunch"
    payment_method: Literal["cod"] = "cod"
    coupon_code: Optional[str] = Field(None, max_length=40)
    delivery_area: Optional[str] = Field(None, max_length=120)
    customer_notes: str = Field(default="", max_length=500)


class OrderItemOut(BaseModel):
    id: int
    food_item_id: Optional[int]
    item_name: str
    dietary_type: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal

    model_config = {"from_attributes": True}


class TrackingOut(BaseModel):
    id: int
    delivery_date: date
    meal_slot: str
    status: str
    delivery_person: str = ""
    delivery_area: str = ""
    failure_reason: str = ""
    notes: str
    created_at: datetime

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: int
    order_number: str
    user_id: int
    delivery_address_snapshot: dict
    meal_slot: str
    subtotal: Decimal
    delivery_fee: Decimal
    tax_amount: Decimal
    coupon_code: str = ""
    discount_amount: Decimal = Decimal("0.00")
    total_amount: Decimal
    payment_method: str
    payment_status: str
    order_status: str
    delivery_area: str = ""
    assigned_delivery_person: str = ""
    customer_notes: str
    admin_notes: str
    created_at: datetime
    items: List[OrderItemOut] = []
    tracking_events: List[TrackingOut] = []

    model_config = {"from_attributes": True}


class OrderStatusUpdate(BaseModel):
    order_status: Literal[
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "out_for_delivery",
        "delivered",
        "rejected",
        "cancelled",
    ]
    delivery_status: Optional[
        Literal["scheduled", "preparing", "ready", "packed", "out_for_delivery", "delivered", "failed"]
    ] = None
    payment_status: Optional[Literal["pending", "paid", "failed", "refunded"]] = None
    assigned_delivery_person: Optional[str] = Field(None, max_length=120)
    delivery_area: Optional[str] = Field(None, max_length=120)
    failure_reason: Optional[str] = Field(None, max_length=255)
    admin_notes: Optional[str] = Field(None, max_length=500)
    tracking_notes: str = Field(default="", max_length=500)
