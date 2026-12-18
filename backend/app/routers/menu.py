from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models.menu import DailyMenu, FoodCategory, FoodItem
from app.schemas.menu import CategoryOut, DailyMenuOut, FoodItemOut

router = APIRouter(prefix="/api/menu", tags=["Menu"])


@router.get("/categories", response_model=List[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return (
        db.query(FoodCategory)
        .filter(FoodCategory.is_active.is_(True))
        .order_by(FoodCategory.sort_order.asc(), FoodCategory.id.asc())
        .all()
    )


@router.get("/items", response_model=List[FoodItemOut])
def list_food_items(
    category_id: Optional[int] = None,
    dietary_type: Optional[str] = Query(None, pattern="^(veg|non_veg)$"),
    featured: Optional[bool] = None,
    daily_special: Optional[bool] = None,
    package_tag: Optional[str] = None,
    search: Optional[str] = None,
    only_available: bool = False,
    db: Session = Depends(get_db),
):
    query = db.query(FoodItem).options(joinedload(FoodItem.category))
    if category_id is not None:
        query = query.filter(FoodItem.category_id == category_id)
    if dietary_type:
        query = query.filter(FoodItem.dietary_type == dietary_type)
    if featured is not None:
        query = query.filter(FoodItem.is_featured.is_(featured))
    if daily_special is not None:
        query = query.filter(FoodItem.is_daily_special.is_(daily_special))
    if package_tag:
        query = query.filter(FoodItem.package_tag == package_tag)
    if only_available:
        query = query.filter(FoodItem.is_available.is_(True))
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (FoodItem.name.ilike(term)) | (FoodItem.description.ilike(term))
        )
    return query.order_by(FoodItem.is_featured.desc(), FoodItem.id.asc()).all()


@router.get("/daily", response_model=List[DailyMenuOut])
def get_daily_menu(
    menu_date: Optional[date] = None,
    meal_slot: Optional[str] = Query(None, pattern="^(lunch|dinner|both)$"),
    db: Session = Depends(get_db),
):
    target_date = menu_date or date.today()
    query = (
        db.query(DailyMenu)
        .options(joinedload(DailyMenu.food_item).joinedload(FoodItem.category))
        .filter(
            DailyMenu.menu_date == target_date,
            DailyMenu.is_available.is_(True),
            DailyMenu.is_published.is_(True),
        )
    )
    if meal_slot:
        query = query.filter(DailyMenu.meal_slot.in_([meal_slot, "both"]))
    return query.order_by(DailyMenu.id.asc()).all()
