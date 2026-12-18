from datetime import date, datetime
from decimal import Decimal
from typing import Literal, Optional
from pydantic import BaseModel, Field


class CateringRequestCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=8, max_length=20)
    email: str = Field(default="", max_length=180)
    event_type: str = Field(..., min_length=2, max_length=100)
    group_size_category: Literal["small", "large", "corporate"] = "small"
    event_date: date
    guest_count: int = Field(..., ge=10, le=10000)
    dietary_preference: Literal["veg", "non_veg", "both"]
    delivery_location: str = Field(..., min_length=4, max_length=500)
    additional_requirements: str = Field(default="", max_length=1500)


class CateringQuoteUpdate(BaseModel):
    quoted_amount: Optional[Decimal] = Field(None, gt=0)
    quotation_notes: Optional[str] = Field(None, max_length=1000)
    advance_amount: Optional[Decimal] = Field(None, ge=0)
    advance_paid: Optional[Decimal] = Field(None, ge=0)
    payment_status: Optional[Literal["pending", "partial", "paid"]] = None
    status: Literal["pending", "quoted", "approved", "confirmed", "rejected", "completed"]


class CateringRequestOut(BaseModel):
    id: int
    request_number: str
    user_id: Optional[int]
    customer_name: str
    phone: str
    email: str
    event_type: str
    group_size_category: str
    event_date: date
    guest_count: int
    dietary_preference: str
    delivery_location: str
    additional_requirements: str
    quoted_amount: Optional[Decimal]
    quotation_notes: str
    advance_amount: Decimal = Decimal("0.00")
    advance_paid: Decimal = Decimal("0.00")
    remaining_amount: Decimal = Decimal("0.00")
    payment_status: str = "pending"
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}
