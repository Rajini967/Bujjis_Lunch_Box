from datetime import date, datetime
from decimal import Decimal
from typing import Any, Dict, Literal, Optional
from pydantic import BaseModel, Field


class DeliveryAreaCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    postal_codes: str = Field(default="", max_length=300)
    delivery_fee: Decimal = Field(default=Decimal("30.00"), ge=0)
    min_order_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    estimated_time: str = Field(default="35-45 mins", max_length=60)
    is_active: bool = True


class DeliveryAreaUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    postal_codes: Optional[str] = Field(None, max_length=300)
    delivery_fee: Optional[Decimal] = Field(None, ge=0)
    min_order_amount: Optional[Decimal] = Field(None, ge=0)
    estimated_time: Optional[str] = Field(None, max_length=60)
    is_active: Optional[bool] = None


class DeliveryAreaOut(BaseModel):
    id: int
    name: str
    postal_codes: str
    delivery_fee: Decimal
    min_order_amount: Decimal
    estimated_time: str
    is_active: bool

    model_config = {"from_attributes": True}


class DeliveryTrackingUpdate(BaseModel):
    status: Literal["scheduled", "preparing", "ready", "packed", "out_for_delivery", "delivered", "failed", "skipped"]
    delivery_person: Optional[str] = Field(None, max_length=120)
    delivery_area: Optional[str] = Field(None, max_length=120)
    failure_reason: Optional[str] = Field(None, max_length=255)
    notes: Optional[str] = Field(None, max_length=500)
    mark_payment_paid: bool = False


class IngredientCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=140)
    unit: str = Field(default="kg", min_length=1, max_length=30)
    current_stock: Decimal = Field(default=Decimal("0.00"), ge=0)
    min_stock_threshold: Decimal = Field(default=Decimal("5.00"), ge=0)
    unit_cost: Decimal = Field(default=Decimal("0.00"), ge=0)
    supplier_name: str = Field(default="", max_length=140)
    supplier_phone: str = Field(default="", max_length=30)
    supplier_notes: str = Field(default="", max_length=500)
    is_active: bool = True


class IngredientUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=140)
    unit: Optional[str] = Field(None, min_length=1, max_length=30)
    min_stock_threshold: Optional[Decimal] = Field(None, ge=0)
    unit_cost: Optional[Decimal] = Field(None, ge=0)
    supplier_name: Optional[str] = Field(None, max_length=140)
    supplier_phone: Optional[str] = Field(None, max_length=30)
    supplier_notes: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None


class IngredientOut(BaseModel):
    id: int
    name: str
    unit: str
    current_stock: Decimal
    min_stock_threshold: Decimal
    unit_cost: Decimal
    supplier_name: str
    supplier_phone: str
    supplier_notes: str
    is_active: bool
    updated_at: datetime

    model_config = {"from_attributes": True}


class StockMovementCreate(BaseModel):
    ingredient_id: int
    movement_type: Literal["purchase", "consumption", "adjustment"]
    quantity: Decimal = Field(..., gt=0)
    unit_cost: Optional[Decimal] = Field(None, ge=0)
    reference_note: str = Field(default="", max_length=255)
    record_expense: bool = False


class StockMovementOut(BaseModel):
    id: int
    ingredient_id: int
    ingredient_name: str = ""
    movement_type: str
    quantity_change: Decimal
    unit_cost: Decimal
    total_cost: Decimal
    reference_note: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CouponCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=40)
    description: str = Field(default="", max_length=255)
    discount_type: Literal["percentage", "fixed"] = "percentage"
    discount_value: Decimal = Field(..., gt=0)
    min_order_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    max_discount_amount: Optional[Decimal] = Field(None, gt=0)
    valid_from: date
    valid_until: date
    usage_limit: Optional[int] = Field(None, ge=1)
    is_active: bool = True


class CouponUpdate(BaseModel):
    description: Optional[str] = Field(None, max_length=255)
    discount_type: Optional[Literal["percentage", "fixed"]] = None
    discount_value: Optional[Decimal] = Field(None, gt=0)
    min_order_amount: Optional[Decimal] = Field(None, ge=0)
    max_discount_amount: Optional[Decimal] = Field(None, gt=0)
    valid_from: Optional[date] = None
    valid_until: Optional[date] = None
    usage_limit: Optional[int] = Field(None, ge=1)
    is_active: Optional[bool] = None


class CouponOut(BaseModel):
    id: int
    code: str
    description: str
    discount_type: str
    discount_value: Decimal
    min_order_amount: Decimal
    max_discount_amount: Optional[Decimal]
    valid_from: date
    valid_until: date
    usage_limit: Optional[int]
    times_used: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CouponValidateRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=40)
    subtotal: Decimal = Field(..., ge=0)


class ExpenseCreate(BaseModel):
    expense_date: date
    category: Literal["ingredient_purchase", "packaging", "delivery", "operations", "other"]
    title: str = Field(..., min_length=2, max_length=160)
    amount: Decimal = Field(..., gt=0)
    vendor_name: str = Field(default="", max_length=140)
    notes: str = Field(default="", max_length=1000)


class ExpenseOut(BaseModel):
    id: int
    expense_date: date
    category: str
    title: str
    amount: Decimal
    vendor_name: str
    notes: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CustomerStatusUpdate(BaseModel):
    is_active: bool


class AuditLogOut(BaseModel):
    id: int
    admin_id: Optional[int]
    admin_email: str
    action: str
    entity_type: str
    entity_id: str
    details: Dict[str, Any]
    created_at: datetime

    model_config = {"from_attributes": True}
