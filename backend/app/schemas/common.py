from datetime import datetime
from decimal import Decimal
from typing import Dict, Optional
from pydantic import BaseModel, Field


class PaymentOut(BaseModel):
    id: int
    user_id: int
    order_id: Optional[int]
    subscription_id: Optional[int]
    payment_method: str
    amount: Decimal
    currency: str
    status: str
    collected_at: Optional[datetime] = None
    collected_by_admin_id: Optional[int] = None
    notes: str
    created_at: datetime

    model_config = {"from_attributes": True}


class BusinessSettingUpdate(BaseModel):
    settings: Dict[str, str]


class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=8, max_length=20)
    email: str = Field(default="", max_length=180)
    subject: str = Field(default="", max_length=180)
    message: str = Field(..., min_length=5, max_length=2000)


class ContactMessageOut(BaseModel):
    id: int
    name: str
    phone: str
    email: str
    subject: str
    message: str
    is_resolved: bool
    created_at: datetime

    model_config = {"from_attributes": True}
