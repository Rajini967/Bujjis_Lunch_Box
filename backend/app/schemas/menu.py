from datetime import date, datetime
from decimal import Decimal
from typing import Literal, Optional
from pydantic import BaseModel, Field


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    slug: Optional[str] = Field(None, max_length=120)
    dietary_type: Literal["veg", "non_veg", "both"] = "veg"
    description: str = Field(default="", max_length=500)
    sort_order: int = 0
    is_active: bool = True


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    dietary_type: Optional[Literal["veg", "non_veg", "both"]] = None
    description: Optional[str] = Field(None, max_length=500)
    sort_order: Optional[int] = None
    is_active: Optional[bool] = None


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    dietary_type: str
    description: str
    sort_order: int
    is_active: bool

    model_config = {"from_attributes": True}


class FoodItemCreate(BaseModel):
    category_id: int
    name: str = Field(..., min_length=2, max_length=150)
    slug: Optional[str] = Field(None, max_length=170)
    description: str = Field(default="", max_length=1000)
    price: Decimal = Field(..., gt=0)
    dietary_type: Literal["veg", "non_veg"] = "veg"
    image_url: str = Field(default="", max_length=500)
    is_available: bool = True
    is_featured: bool = False
    is_daily_special: bool = False
    package_tag: Literal["daily", "festival", "travel", "combo"] = "daily"


class FoodItemUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = Field(None, min_length=2, max_length=150)
    description: Optional[str] = Field(None, max_length=1000)
    price: Optional[Decimal] = Field(None, gt=0)
    dietary_type: Optional[Literal["veg", "non_veg"]] = None
    image_url: Optional[str] = Field(None, max_length=500)
    is_available: Optional[bool] = None
    is_featured: Optional[bool] = None
    is_daily_special: Optional[bool] = None
    package_tag: Optional[Literal["daily", "festival", "travel", "combo"]] = None


class FoodItemOut(BaseModel):
    id: int
    category_id: int
    name: str
    slug: str
    description: str
    price: Decimal
    dietary_type: str
    image_url: str
    is_available: bool
    is_featured: bool
    is_daily_special: bool
    package_tag: str
    created_at: datetime
    category: Optional[CategoryOut] = None

    model_config = {"from_attributes": True}


class DailyMenuCreate(BaseModel):
    menu_date: date
    meal_slot: Literal["lunch", "dinner", "both"] = "lunch"
    food_item_id: int
    special_price: Optional[Decimal] = Field(None, gt=0)
    is_available: bool = True
    is_published: bool = True
    notes: str = Field(default="", max_length=255)


class DailyMenuUpdate(BaseModel):
    special_price: Optional[Decimal] = Field(None, gt=0)
    is_available: Optional[bool] = None
    is_published: Optional[bool] = None
    notes: Optional[str] = Field(None, max_length=255)


class DailyMenuBulkPublish(BaseModel):
    menu_date: date
    meal_slot: Optional[Literal["lunch", "dinner", "both"]] = None
    is_published: bool


class DailyMenuOut(BaseModel):
    id: int
    menu_date: date
    meal_slot: str
    food_item_id: int
    special_price: Optional[Decimal]
    is_available: bool
    is_published: bool
    notes: str
    food_item: FoodItemOut

    model_config = {"from_attributes": True}
