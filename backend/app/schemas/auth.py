from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=8, max_length=20)
    password: str = Field(..., min_length=6, max_length=100)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    phone: Optional[str] = Field(None, min_length=8, max_length=20)


class UserOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    phone: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminPasswordChange(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=10, max_length=100)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user: UserOut | AdminOut


class AddressCreate(BaseModel):
    label: str = Field(default="Home", min_length=1, max_length=50)
    recipient_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=8, max_length=20)
    address_line1: str = Field(..., min_length=4, max_length=255)
    address_line2: str = Field(default="", max_length=255)
    landmark: str = Field(default="", max_length=150)
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    postal_code: str = Field(..., min_length=4, max_length=20)
    delivery_instructions: str = Field(default="", max_length=500)
    is_default: bool = False


class AddressUpdate(BaseModel):
    label: Optional[str] = Field(None, min_length=1, max_length=50)
    recipient_name: Optional[str] = Field(None, min_length=2, max_length=120)
    phone: Optional[str] = Field(None, min_length=8, max_length=20)
    address_line1: Optional[str] = Field(None, min_length=4, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    landmark: Optional[str] = Field(None, max_length=150)
    city: Optional[str] = Field(None, min_length=2, max_length=100)
    state: Optional[str] = Field(None, min_length=2, max_length=100)
    postal_code: Optional[str] = Field(None, min_length=4, max_length=20)
    delivery_instructions: Optional[str] = Field(None, max_length=500)
    is_default: Optional[bool] = None


class AddressOut(BaseModel):
    id: int
    user_id: int
    label: str
    recipient_name: str
    phone: str
    address_line1: str
    address_line2: str
    landmark: str
    city: str
    state: str
    postal_code: str
    delivery_instructions: str
    is_default: bool
    created_at: datetime

    model_config = {"from_attributes": True}
