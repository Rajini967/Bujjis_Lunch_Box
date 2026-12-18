from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import re
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_admin
from app.models.catering import CateringRequest
from app.models.menu import DailyMenu, FoodCategory, FoodItem
from app.models.operations import AdminAuditLog, Ingredient
from app.models.order import Order
from app.models.payment import DeliveryTracking, Payment
from app.models.settings import BusinessSetting, ContactMessage
from app.models.subscription import Subscription, SubscriptionMenu, SubscriptionPlan
from app.models.user import AdminUser, User
from app.schemas.catering import CateringQuoteUpdate, CateringRequestOut
from app.schemas.common import BusinessSettingUpdate, ContactMessageOut, PaymentOut
from app.schemas.menu import (
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    DailyMenuBulkPublish,
    DailyMenuCreate,
    DailyMenuOut,
    DailyMenuUpdate,
    FoodItemCreate,
    FoodItemOut,
    FoodItemUpdate,
)
from app.schemas.operations import AuditLogOut
from app.schemas.order import OrderOut, OrderStatusUpdate
from app.schemas.subscription import (
    SubscriptionDeliveryLogCreate,
    SubscriptionMenuCreate,
    SubscriptionMenuOut,
    SubscriptionMenuUpdate,
    SubscriptionOut,
    SubscriptionPlanCreate,
    SubscriptionPlanOut,
    SubscriptionPlanUpdate,
    SubscriptionStatusUpdate,
)
from app.services.audit_service import log_admin_action
from app.services.settings_service import get_settings_dict
from app.services.storage_service import upload_food_image

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin Dashboard"],
    dependencies=[Depends(get_current_admin)],
)


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower().strip()).strip("-")
    return slug or "item"


def _utc_start(d: date) -> datetime:
    return datetime(d.year, d.month, d.day, tzinfo=timezone.utc)


def _utc_end(d: date) -> datetime:
    return datetime(d.year, d.month, d.day, 23, 59, 59, 999999, tzinfo=timezone.utc)


def apply_payment_status_update(
    db: Session,
    payment: Payment,
    status_value: str,
    admin: AdminUser,
) -> None:
    """Uniformly update a payment record, its collection metadata, and linked Order/Subscription."""
    normalized = "paid" if status_value in ("paid", "collected") else (
        "pending" if status_value in ("pending", "cod_pending") else status_value
    )
    payment.status = normalized
    if normalized == "paid":
        payment.collected_at = datetime.now(timezone.utc)
        payment.collected_by_admin_id = admin.id
    elif normalized == "pending":
        payment.collected_at = None
        payment.collected_by_admin_id = None

    if payment.order_id:
        order = db.query(Order).filter(Order.id == payment.order_id).first()
        if order:
            order.payment_status = normalized
    if payment.subscription_id:
        sub = db.query(Subscription).filter(Subscription.id == payment.subscription_id).first()
        if sub:
            sub.payment_status = normalized


# ---------------------------------------------------------------------------
# Dashboard Analytics, Notifications & Audit Logs
# ---------------------------------------------------------------------------
@router.get("/dashboard")
def get_dashboard_summary(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
):
    today = date.today()
    today_start = _utc_start(today)
    month_start = _utc_start(today.replace(day=1))
    range_start = _utc_start(start_date or (today - timedelta(days=13)))
    range_end = _utc_end(end_date or today)

    total_orders = db.query(func.count(Order.id)).scalar() or 0
    todays_orders = db.query(func.count(Order.id)).filter(Order.created_at >= today_start).scalar() or 0
    pending_orders = (
        db.query(func.count(Order.id))
        .filter(Order.order_status.in_(["pending", "confirmed", "preparing", "ready", "out_for_delivery"]))
        .scalar()
        or 0
    )
    completed_orders = (
        db.query(func.count(Order.id)).filter(Order.order_status == "delivered").scalar() or 0
    )

    paid_revenue = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(Payment.status.in_(["paid", "collected"]))
        .scalar()
    )
    todays_revenue = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(Payment.status.in_(["paid", "collected"]), Payment.created_at >= today_start)
        .scalar()
    )
    todays_sales = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(Order.created_at >= today_start, Order.order_status.notin_(["rejected", "cancelled"]))
        .scalar()
    )
    monthly_revenue = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(Payment.status.in_(["paid", "collected"]), Payment.created_at >= month_start)
        .scalar()
    )
    pending_cod_revenue = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(Payment.status.in_(["pending", "cod_pending"]))
        .scalar()
    )

    active_subscriptions = (
        db.query(func.count(Subscription.id)).filter(Subscription.status == "active").scalar() or 0
    )
    upcoming_expiries = (
        db.query(func.count(Subscription.id))
        .filter(
            Subscription.status == "active",
            Subscription.end_date >= today,
            Subscription.end_date <= today + timedelta(days=7),
        )
        .scalar()
        or 0
    )
    pending_catering = (
        db.query(func.count(CateringRequest.id))
        .filter(CateringRequest.status.in_(["pending", "quoted"]))
        .scalar()
        or 0
    )
    upcoming_catering_bookings = (
        db.query(func.count(CateringRequest.id))
        .filter(
            CateringRequest.event_date >= today,
            CateringRequest.status.in_(["pending", "quoted", "approved", "confirmed"]),
        )
        .scalar()
        or 0
    )
    low_stock_count = (
        db.query(func.count(Ingredient.id))
        .filter(Ingredient.is_active.is_(True), Ingredient.current_stock <= Ingredient.min_stock_threshold)
        .scalar()
        or 0
    )

    # Sales chart series by day within selected date range
    range_orders = (
        db.query(Order)
        .filter(Order.created_at >= range_start, Order.created_at <= range_end)
        .all()
    )
    range_payments = (
        db.query(Payment)
        .filter(
            Payment.created_at >= range_start,
            Payment.created_at <= range_end,
            Payment.status.in_(["paid", "collected"]),
        )
        .all()
    )

    chart_map = {}
    cursor = (start_date or (today - timedelta(days=13)))
    end_d = (end_date or today)
    while cursor <= end_d:
        chart_map[cursor.isoformat()] = {"date": cursor.isoformat(), "orders": 0, "revenue": 0.0}
        cursor += timedelta(days=1)

    for o in range_orders:
        key = o.created_at.date().isoformat()
        if key in chart_map:
            chart_map[key]["orders"] += 1

    for p in range_payments:
        key = p.created_at.date().isoformat()
        if key in chart_map:
            chart_map[key]["revenue"] += float(p.amount or 0)

    recent_orders = (
        db.query(Order)
        .options(joinedload(Order.user), joinedload(Order.items))
        .order_by(Order.created_at.desc())
        .limit(8)
        .all()
    )
    recent_audit = (
        db.query(AdminAuditLog)
        .order_by(AdminAuditLog.created_at.desc())
        .limit(8)
        .all()
    )

    return {
        "total_orders": total_orders,
        "todays_orders": todays_orders,
        "pending_orders": pending_orders,
        "completed_orders": completed_orders,
        "todays_revenue": float(todays_revenue or 0),
        "todays_sales": float(todays_sales or 0),
        "monthly_revenue": float(monthly_revenue or 0),
        "revenue_collected": float(paid_revenue or 0),
        "revenue_cod_pending": float(pending_cod_revenue or 0),
        "active_subscriptions": active_subscriptions,
        "upcoming_subscription_expiries": upcoming_expiries,
        "pending_catering_requests": pending_catering,
        "upcoming_catering_bookings": upcoming_catering_bookings,
        "low_stock_ingredients": low_stock_count,
        "sales_chart": list(chart_map.values()),
        "recent_orders": [
            {
                "id": o.id,
                "order_number": o.order_number,
                "customer_name": o.user.full_name if o.user else "",
                "total_amount": float(o.total_amount),
                "payment_method": o.payment_method,
                "payment_status": o.payment_status,
                "order_status": o.order_status,
                "created_at": o.created_at,
            }
            for o in recent_orders
        ],
        "recent_activity": [AuditLogOut.model_validate(a).model_dump() for a in recent_audit],
    }


@router.get("/notifications")
def get_admin_notifications(db: Session = Depends(get_db)):
    """Return real database-driven operational notifications for the admin top bar."""
    today = date.today()
    notifications = []

    pending_orders = (
        db.query(Order)
        .options(joinedload(Order.user))
        .filter(Order.order_status == "pending")
        .order_by(Order.created_at.desc())
        .limit(5)
        .all()
    )
    for o in pending_orders:
        notifications.append(
            {
                "id": f"order-{o.id}",
                "type": "new_order",
                "severity": "info",
                "title": f"New Order {o.order_number}",
                "message": f"{o.user.full_name if o.user else 'Customer'} placed ₹{float(o.total_amount):.2f} ({o.payment_method.upper()})",
                "target_tab": "orders",
                "created_at": o.created_at,
            }
        )

    pending_catering = (
        db.query(CateringRequest)
        .filter(CateringRequest.status == "pending")
        .order_by(CateringRequest.created_at.desc())
        .limit(5)
        .all()
    )
    for c in pending_catering:
        notifications.append(
            {
                "id": f"catering-{c.id}",
                "type": "catering_request",
                "severity": "warning",
                "title": f"Catering Request {c.request_number}",
                "message": f"{c.customer_name} • {c.guest_count} guests on {c.event_date}",
                "target_tab": "catering",
                "created_at": c.created_at,
            }
        )

    recent_payments = (
        db.query(Payment)
        .filter(Payment.status.in_(["paid", "collected"]), Payment.created_at >= _utc_start(today - timedelta(days=2)))
        .order_by(Payment.created_at.desc())
        .limit(4)
        .all()
    )
    for p in recent_payments:
        notifications.append(
            {
                "id": f"payment-{p.id}",
                "type": "payment_confirmed",
                "severity": "success",
                "title": f"COD Payment Collected (₹{float(p.amount):.2f})",
                "message": f"Cash collected on {(p.collected_at or p.updated_at).strftime('%Y-%m-%d %H:%M')}",
                "target_tab": "finance",
                "created_at": p.collected_at or p.created_at,
            }
        )

    expiring_subs = (
        db.query(Subscription)
        .options(joinedload(Subscription.user), joinedload(Subscription.plan))
        .filter(
            Subscription.status == "active",
            Subscription.end_date >= today,
            Subscription.end_date <= today + timedelta(days=7),
        )
        .order_by(Subscription.end_date.asc())
        .limit(5)
        .all()
    )
    for s in expiring_subs:
        notifications.append(
            {
                "id": f"sub-expiry-{s.id}",
                "type": "subscription_expiry",
                "severity": "warning",
                "title": f"Subscription Expiring ({s.end_date})",
                "message": f"{s.user.full_name if s.user else 'Subscriber'} — {s.plan.name if s.plan else ''}",
                "target_tab": "subscriptions",
                "created_at": s.updated_at,
            }
        )

    low_stock = (
        db.query(Ingredient)
        .filter(Ingredient.is_active.is_(True), Ingredient.current_stock <= Ingredient.min_stock_threshold)
        .order_by(Ingredient.current_stock.asc())
        .limit(5)
        .all()
    )
    for ing in low_stock:
        notifications.append(
            {
                "id": f"stock-{ing.id}",
                "type": "low_stock",
                "severity": "danger",
                "title": f"Low Stock: {ing.name}",
                "message": f"{float(ing.current_stock)} {ing.unit} remaining (min {float(ing.min_stock_threshold)} {ing.unit})",
                "target_tab": "inventory",
                "created_at": ing.updated_at,
            }
        )

    return {"count": len(notifications), "items": notifications}


@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_logs(
    entity_type: Optional[str] = None,
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    query = db.query(AdminAuditLog).order_by(AdminAuditLog.created_at.desc())
    if entity_type:
        query = query.filter(AdminAuditLog.entity_type == entity_type)
    return query.limit(limit).all()


# ---------------------------------------------------------------------------
# Categories & Food Items & Image Upload & Daily Menu Calendar
# ---------------------------------------------------------------------------
@router.post("/upload-image")
async def admin_upload_image(file: UploadFile = File(...)):
    url = await upload_food_image(file)
    return {"image_url": url}


@router.get("/categories", response_model=List[CategoryOut])
def admin_list_categories(db: Session = Depends(get_db)):
    return db.query(FoodCategory).order_by(FoodCategory.sort_order.asc(), FoodCategory.id.asc()).all()


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def admin_create_category(
    payload: CategoryCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    slug = payload.slug or _slugify(payload.name)
    if db.query(FoodCategory).filter((FoodCategory.slug == slug) | (FoodCategory.name == payload.name)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category already exists.")
    cat = FoodCategory(
        name=payload.name.strip(),
        slug=slug,
        dietary_type=payload.dietary_type,
        description=payload.description.strip(),
        sort_order=payload.sort_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.flush()
    log_admin_action(db, current_admin, "create_category", "food_category", cat.id, {"name": cat.name})
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/categories/{category_id}", response_model=CategoryOut)
def admin_update_category(
    category_id: int,
    payload: CategoryUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.query(FoodCategory).filter(FoodCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cat, k, v.strip() if isinstance(v, str) else v)
    log_admin_action(db, current_admin, "update_category", "food_category", cat.id, {"name": cat.name})
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_category(
    category_id: int,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.query(FoodCategory).filter(FoodCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    if db.query(FoodItem).filter(FoodItem.category_id == category_id).count() > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete category that still has food items.",
        )
    log_admin_action(db, current_admin, "delete_category", "food_category", cat.id, {"name": cat.name})
    db.delete(cat)
    db.commit()
    return None


@router.get("/food-items", response_model=List[FoodItemOut])
def admin_list_food_items(db: Session = Depends(get_db)):
    return (
        db.query(FoodItem)
        .options(joinedload(FoodItem.category))
        .order_by(FoodItem.id.desc())
        .all()
    )


@router.post("/food-items", response_model=FoodItemOut, status_code=status.HTTP_201_CREATED)
def admin_create_food_item(
    payload: FoodItemCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.query(FoodCategory).filter(FoodCategory.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    base_slug = payload.slug or _slugify(payload.name)
    slug = base_slug
    counter = 1
    while db.query(FoodItem).filter(FoodItem.slug == slug).first():
        counter += 1
        slug = f"{base_slug}-{counter}"

    item = FoodItem(
        category_id=payload.category_id,
        name=payload.name.strip(),
        slug=slug,
        description=payload.description.strip(),
        price=payload.price,
        dietary_type=payload.dietary_type,
        image_url=payload.image_url.strip(),
        is_available=payload.is_available,
        is_featured=payload.is_featured,
        is_daily_special=payload.is_daily_special,
        package_tag=payload.package_tag,
    )
    db.add(item)
    db.flush()
    log_admin_action(db, current_admin, "create_food_item", "food_item", item.id, {"name": item.name, "price": str(item.price)})
    db.commit()
    db.refresh(item)
    return db.query(FoodItem).options(joinedload(FoodItem.category)).filter(FoodItem.id == item.id).first()


@router.put("/food-items/{item_id}", response_model=FoodItemOut)
def admin_update_food_item(
    item_id: int,
    payload: FoodItemUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.query(FoodItem).filter(FoodItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Food item not found.")
    data = payload.model_dump(exclude_unset=True)
    if "category_id" in data:
        if not db.query(FoodCategory).filter(FoodCategory.id == data["category_id"]).first():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    for k, v in data.items():
        setattr(item, k, v.strip() if isinstance(v, str) else v)
    log_admin_action(db, current_admin, "update_food_item", "food_item", item.id, {"name": item.name})
    db.commit()
    return db.query(FoodItem).options(joinedload(FoodItem.category)).filter(FoodItem.id == item.id).first()


@router.delete("/food-items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_food_item(
    item_id: int,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.query(FoodItem).filter(FoodItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Food item not found.")
    log_admin_action(db, current_admin, "delete_food_item", "food_item", item.id, {"name": item.name})
    db.delete(item)
    db.commit()
    return None


@router.get("/daily-menu", response_model=List[DailyMenuOut])
def admin_list_daily_menu(
    menu_date: Optional[date] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    meal_slot: Optional[str] = Query(None, pattern="^(lunch|dinner|both)$"),
    db: Session = Depends(get_db),
):
    query = db.query(DailyMenu).options(joinedload(DailyMenu.food_item).joinedload(FoodItem.category))
    if menu_date:
        query = query.filter(DailyMenu.menu_date == menu_date)
    if start_date:
        query = query.filter(DailyMenu.menu_date >= start_date)
    if end_date:
        query = query.filter(DailyMenu.menu_date <= end_date)
    if meal_slot:
        query = query.filter(DailyMenu.meal_slot == meal_slot)
    return query.order_by(DailyMenu.menu_date.asc(), DailyMenu.id.asc()).all()


@router.post("/daily-menu", response_model=DailyMenuOut, status_code=status.HTTP_201_CREATED)
def admin_upsert_daily_menu(
    payload: DailyMenuCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not db.query(FoodItem).filter(FoodItem.id == payload.food_item_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Food item not found.")
    existing = (
        db.query(DailyMenu)
        .filter(
            DailyMenu.menu_date == payload.menu_date,
            DailyMenu.meal_slot == payload.meal_slot,
            DailyMenu.food_item_id == payload.food_item_id,
        )
        .first()
    )
    if existing:
        existing.special_price = payload.special_price
        existing.is_available = payload.is_available
        existing.is_published = payload.is_published
        existing.notes = payload.notes.strip()
        dm = existing
    else:
        dm = DailyMenu(
            menu_date=payload.menu_date,
            meal_slot=payload.meal_slot,
            food_item_id=payload.food_item_id,
            special_price=payload.special_price,
            is_available=payload.is_available,
            is_published=payload.is_published,
            notes=payload.notes.strip(),
        )
        db.add(dm)
    db.flush()
    log_admin_action(
        db,
        current_admin,
        "upsert_daily_menu",
        "daily_menu",
        dm.id,
        {"menu_date": str(payload.menu_date), "meal_slot": payload.meal_slot, "is_published": payload.is_published},
    )
    db.commit()
    return (
        db.query(DailyMenu)
        .options(joinedload(DailyMenu.food_item).joinedload(FoodItem.category))
        .filter(DailyMenu.id == dm.id)
        .first()
    )


@router.patch("/daily-menu/{daily_menu_id}", response_model=DailyMenuOut)
def admin_update_daily_menu_entry(
    daily_menu_id: int,
    payload: DailyMenuUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    dm = db.query(DailyMenu).filter(DailyMenu.id == daily_menu_id).first()
    if not dm:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Daily menu entry not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(dm, k, v.strip() if isinstance(v, str) else v)
    log_admin_action(db, current_admin, "update_daily_menu", "daily_menu", dm.id, {"is_published": dm.is_published, "is_available": dm.is_available})
    db.commit()
    return (
        db.query(DailyMenu)
        .options(joinedload(DailyMenu.food_item).joinedload(FoodItem.category))
        .filter(DailyMenu.id == dm.id)
        .first()
    )


@router.post("/daily-menu/bulk-publish")
def admin_bulk_publish_daily_menu(
    payload: DailyMenuBulkPublish,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(DailyMenu).filter(DailyMenu.menu_date == payload.menu_date)
    if payload.meal_slot:
        query = query.filter(DailyMenu.meal_slot == payload.meal_slot)
    updated = query.update({"is_published": payload.is_published}, synchronize_session=False)
    log_admin_action(
        db,
        current_admin,
        "bulk_publish_daily_menu",
        "daily_menu",
        str(payload.menu_date),
        {"meal_slot": payload.meal_slot or "all", "is_published": payload.is_published, "count": updated},
    )
    db.commit()
    return {"updated": updated, "is_published": payload.is_published}


@router.delete("/daily-menu/{daily_menu_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_daily_menu(
    daily_menu_id: int,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    dm = db.query(DailyMenu).filter(DailyMenu.id == daily_menu_id).first()
    if not dm:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Daily menu entry not found.")
    log_admin_action(db, current_admin, "delete_daily_menu", "daily_menu", dm.id, {"menu_date": str(dm.menu_date)})
    db.delete(dm)
    db.commit()
    return None


# ---------------------------------------------------------------------------
# Order Management & Invoice
# ---------------------------------------------------------------------------
@router.get("/orders")
def admin_list_orders(
    order_status: Optional[str] = None,
    payment_method: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = (
        db.query(Order)
        .options(joinedload(Order.user), joinedload(Order.items), joinedload(Order.tracking_events))
        .order_by(Order.created_at.desc())
    )
    if order_status:
        query = query.filter(Order.order_status == order_status)
    if payment_method:
        query = query.filter(Order.payment_method == payment_method)
    if start_date:
        query = query.filter(Order.created_at >= _utc_start(start_date))
    if end_date:
        query = query.filter(Order.created_at <= _utc_end(end_date))
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.join(User, Order.user_id == User.id).filter(
            (Order.order_number.ilike(term))
            | (User.full_name.ilike(term))
            | (User.phone.ilike(term))
            | (User.email.ilike(term))
        )

    orders = query.all()
    results = []
    for o in orders:
        out = OrderOut.model_validate(o).model_dump()
        out["customer"] = {
            "id": o.user.id,
            "full_name": o.user.full_name,
            "email": o.user.email,
            "phone": o.user.phone,
        } if o.user else None
        results.append(out)
    return results


@router.get("/orders/{order_id}/invoice")
def admin_get_order_invoice(order_id: int, db: Session = Depends(get_db)):
    order = (
        db.query(Order)
        .options(joinedload(Order.user), joinedload(Order.items), joinedload(Order.payments))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    biz = get_settings_dict(db)
    return {
        "business": {
            "name": biz.get("business_name", "Buji's Lunch Box"),
            "phone": biz.get("phone", ""),
            "email": biz.get("email", ""),
            "address": biz.get("address", ""),
        },
        "order": OrderOut.model_validate(order).model_dump(),
        "customer": {
            "full_name": order.user.full_name if order.user else "",
            "email": order.user.email if order.user else "",
            "phone": order.user.phone if order.user else "",
        },
    }


@router.patch("/orders/{order_id}", response_model=OrderOut)
def admin_update_order(
    order_id: int,
    payload: OrderStatusUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.tracking_events))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    prev_status = order.order_status
    order.order_status = payload.order_status
    if payload.admin_notes is not None:
        order.admin_notes = payload.admin_notes.strip()
    if payload.assigned_delivery_person is not None:
        order.assigned_delivery_person = payload.assigned_delivery_person.strip()
    if payload.delivery_area is not None:
        order.delivery_area = payload.delivery_area.strip()
    if payload.payment_status:
        payment = db.query(Payment).filter(Payment.order_id == order.id).first()
        if payment:
            apply_payment_status_update(db, payment, payload.payment_status, current_admin)
        else:
            order.payment_status = payload.payment_status

    tracking_status = payload.delivery_status
    if not tracking_status and payload.order_status in {"confirmed", "preparing", "ready", "out_for_delivery", "delivered"}:
        tracking_status = "scheduled" if payload.order_status == "confirmed" else payload.order_status

    if tracking_status:
        db.add(
            DeliveryTracking(
                order_id=order.id,
                delivery_date=date.today(),
                meal_slot=order.meal_slot,
                status=tracking_status,
                delivery_person=order.assigned_delivery_person,
                delivery_area=order.delivery_area,
                failure_reason=(payload.failure_reason or "").strip(),
                notes=payload.tracking_notes.strip() or f"Order marked {tracking_status.replace('_', ' ')}",
                updated_by_admin_id=current_admin.id,
            )
        )

    log_admin_action(
        db,
        current_admin,
        "update_order_status",
        "order",
        order.order_number,
        {"from": prev_status, "to": order.order_status, "delivery_person": order.assigned_delivery_person},
    )
    db.commit()
    return (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.tracking_events))
        .filter(Order.id == order.id)
        .first()
    )


# ---------------------------------------------------------------------------
# Subscription Plans, Subscriptions, Calendar & Subscription Menus
# ---------------------------------------------------------------------------
@router.get("/subscription-plans", response_model=List[SubscriptionPlanOut])
def admin_list_subscription_plans(db: Session = Depends(get_db)):
    return db.query(SubscriptionPlan).order_by(SubscriptionPlan.duration_days.asc(), SubscriptionPlan.id.asc()).all()


@router.post("/subscription-plans", response_model=SubscriptionPlanOut, status_code=status.HTTP_201_CREATED)
def admin_create_subscription_plan(
    payload: SubscriptionPlanCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    plan = SubscriptionPlan(
        name=payload.name.strip(),
        duration_type=payload.duration_type,
        duration_days=payload.duration_days,
        meal_type=payload.meal_type,
        dietary_type=payload.dietary_type,
        price=payload.price,
        description=payload.description.strip(),
        is_active=payload.is_active,
    )
    db.add(plan)
    db.flush()
    log_admin_action(db, current_admin, "create_subscription_plan", "subscription_plan", plan.id, {"name": plan.name, "price": str(plan.price)})
    db.commit()
    db.refresh(plan)
    return plan


@router.put("/subscription-plans/{plan_id}", response_model=SubscriptionPlanOut)
def admin_update_subscription_plan(
    plan_id: int,
    payload: SubscriptionPlanUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    plan = db.query(SubscriptionPlan).filter(SubscriptionPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(plan, k, v.strip() if isinstance(v, str) else v)
    log_admin_action(db, current_admin, "update_subscription_plan", "subscription_plan", plan.id, {"name": plan.name, "price": str(plan.price)})
    db.commit()
    db.refresh(plan)
    return plan


@router.get("/subscriptions")
def admin_list_subscriptions(
    status_filter: Optional[str] = Query(None, alias="status"),
    expiring_within_days: Optional[int] = Query(None, ge=1, le=60),
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = (
        db.query(Subscription)
        .options(
            joinedload(Subscription.user),
            joinedload(Subscription.plan),
            joinedload(Subscription.tracking_events),
        )
        .order_by(Subscription.created_at.desc())
    )
    if status_filter:
        query = query.filter(Subscription.status == status_filter)
    if expiring_within_days is not None:
        today = date.today()
        query = query.filter(
            Subscription.status == "active",
            Subscription.end_date >= today,
            Subscription.end_date <= today + timedelta(days=expiring_within_days),
        )
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.join(User, Subscription.user_id == User.id).filter(
            (Subscription.subscription_number.ilike(term))
            | (User.full_name.ilike(term))
            | (User.phone.ilike(term))
        )

    subs = query.all()
    results = []
    for s in subs:
        out = SubscriptionOut.model_validate(s).model_dump()
        out["customer"] = {
            "id": s.user.id,
            "full_name": s.user.full_name,
            "email": s.user.email,
            "phone": s.user.phone,
        } if s.user else None
        results.append(out)
    return results


@router.get("/subscriptions/calendar-summary")
def admin_subscription_calendar_summary(
    target_date: Optional[date] = None,
    days: int = Query(default=7, ge=1, le=31),
    db: Session = Depends(get_db),
):
    """Calculate daily lunch & dinner active subscriber counts factoring in pauses and skip-days."""
    start = target_date or date.today()
    active_subs = (
        db.query(Subscription)
        .options(joinedload(Subscription.plan), joinedload(Subscription.user))
        .filter(Subscription.status == "active")
        .all()
    )

    calendar_days = []
    for i in range(days):
        d = start + timedelta(days=i)
        d_str = d.isoformat()
        lunch_count = 0
        dinner_count = 0
        skipped_count = 0
        for s in active_subs:
            if s.start_date <= d <= s.end_date:
                if d_str in (s.skipped_dates or []):
                    skipped_count += 1
                    continue
                meal_type = s.plan.meal_type if s.plan else "lunch_only"
                if meal_type in ("lunch_only", "lunch_and_dinner"):
                    lunch_count += 1
                if meal_type in ("dinner_only", "lunch_and_dinner"):
                    dinner_count += 1
        calendar_days.append(
            {
                "date": d_str,
                "lunch_subscribers": lunch_count,
                "dinner_subscribers": dinner_count,
                "skipped_subscribers": skipped_count,
            }
        )

    today_str = date.today().isoformat()
    today_d = date.today()
    today_lunch_list = []
    today_dinner_list = []
    for s in active_subs:
        if s.start_date <= today_d <= s.end_date and today_str not in (s.skipped_dates or []):
            meal_type = s.plan.meal_type if s.plan else "lunch_only"
            item = {
                "id": s.id,
                "subscription_number": s.subscription_number,
                "customer_name": s.user.full_name if s.user else "",
                "customer_phone": s.user.phone if s.user else "",
                "plan_name": s.plan.name if s.plan else "",
                "dietary_type": s.plan.dietary_type if s.plan else "veg",
                "payment_status": s.payment_status,
                "address": s.delivery_address_snapshot,
            }
            if meal_type in ("lunch_only", "lunch_and_dinner"):
                today_lunch_list.append(item)
            if meal_type in ("dinner_only", "lunch_and_dinner"):
                today_dinner_list.append(item)

    return {
        "start_date": start.isoformat(),
        "days": calendar_days,
        "total_active": len(active_subs),
        "today_lunch_subscribers": today_lunch_list,
        "today_dinner_subscribers": today_dinner_list,
    }


@router.patch("/subscriptions/{subscription_id}", response_model=SubscriptionOut)
def admin_update_subscription(
    subscription_id: int,
    payload: SubscriptionStatusUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    sub = (
        db.query(Subscription)
        .options(joinedload(Subscription.plan), joinedload(Subscription.tracking_events))
        .filter(Subscription.id == subscription_id)
        .first()
    )
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found.")

    if payload.status:
        sub.status = payload.status
        if payload.status == "paused":
            sub.paused_at = datetime.now(timezone.utc)
        elif payload.status == "active":
            sub.paused_at = None

    if payload.start_date:
        sub.start_date = payload.start_date
    if payload.end_date:
        sub.end_date = payload.end_date
    if payload.extend_days:
        sub.end_date = sub.end_date + timedelta(days=payload.extend_days)
        if sub.status == "expired":
            sub.status = "active"

    skipped = list(sub.skipped_dates or [])
    if payload.add_skip_date:
        d_str = payload.add_skip_date.isoformat()
        if d_str not in skipped:
            skipped.append(d_str)
            sub.skipped_dates = skipped
            # Extend validity by 1 day on skip-day credit
            sub.end_date = sub.end_date + timedelta(days=1)
    if payload.remove_skip_date:
        d_str = payload.remove_skip_date.isoformat()
        if d_str in skipped:
            skipped.remove(d_str)
            sub.skipped_dates = skipped

    if payload.renewal_reminded is not None:
        sub.renewal_reminded = payload.renewal_reminded

    if payload.payment_status:
        payment = db.query(Payment).filter(Payment.subscription_id == sub.id).first()
        if payment:
            apply_payment_status_update(db, payment, payload.payment_status, current_admin)
        else:
            sub.payment_status = payload.payment_status
    if payload.notes is not None:
        sub.notes = payload.notes.strip()

    log_admin_action(
        db,
        current_admin,
        "update_subscription",
        "subscription",
        sub.subscription_number,
        {"status": sub.status, "end_date": str(sub.end_date), "skipped_count": len(sub.skipped_dates or [])},
    )
    db.commit()
    return (
        db.query(Subscription)
        .options(joinedload(Subscription.plan), joinedload(Subscription.tracking_events))
        .filter(Subscription.id == sub.id)
        .first()
    )


@router.post("/subscriptions/{subscription_id}/tracking", response_model=SubscriptionOut)
def admin_add_subscription_tracking(
    subscription_id: int,
    payload: SubscriptionDeliveryLogCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    sub = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found.")
    db.add(
        DeliveryTracking(
            subscription_id=sub.id,
            delivery_date=payload.delivery_date,
            meal_slot=payload.meal_slot,
            status=payload.status,
            notes=payload.notes.strip(),
            updated_by_admin_id=current_admin.id,
        )
    )
    log_admin_action(db, current_admin, "log_subscription_delivery", "subscription", sub.subscription_number, {"date": str(payload.delivery_date), "status": payload.status})
    db.commit()
    return (
        db.query(Subscription)
        .options(joinedload(Subscription.plan), joinedload(Subscription.tracking_events))
        .filter(Subscription.id == sub.id)
        .first()
    )


@router.get("/subscription-menu", response_model=List[SubscriptionMenuOut])
def admin_list_subscription_menu(db: Session = Depends(get_db)):
    return db.query(SubscriptionMenu).order_by(SubscriptionMenu.id.asc()).all()


@router.post("/subscription-menu", response_model=SubscriptionMenuOut, status_code=status.HTTP_201_CREATED)
def admin_create_subscription_menu(
    payload: SubscriptionMenuCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    entry = SubscriptionMenu(
        day_of_week=payload.day_of_week,
        menu_date=payload.menu_date,
        meal_slot=payload.meal_slot,
        dietary_type=payload.dietary_type,
        title=payload.title.strip(),
        items_description=payload.items_description.strip(),
        is_active=payload.is_active,
    )
    db.add(entry)
    db.flush()
    log_admin_action(db, current_admin, "create_subscription_menu", "subscription_menu", entry.id, {"day": entry.day_of_week, "title": entry.title})
    db.commit()
    db.refresh(entry)
    return entry


@router.put("/subscription-menu/{entry_id}", response_model=SubscriptionMenuOut)
def admin_update_subscription_menu(
    entry_id: int,
    payload: SubscriptionMenuUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    entry = db.query(SubscriptionMenu).filter(SubscriptionMenu.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription menu entry not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(entry, k, v.strip() if isinstance(v, str) else v)
    log_admin_action(db, current_admin, "update_subscription_menu", "subscription_menu", entry.id, {"title": entry.title})
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/subscription-menu/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_subscription_menu(
    entry_id: int,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    entry = db.query(SubscriptionMenu).filter(SubscriptionMenu.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription menu entry not found.")
    log_admin_action(db, current_admin, "delete_subscription_menu", "subscription_menu", entry.id, {"title": entry.title})
    db.delete(entry)
    db.commit()
    return None


# ---------------------------------------------------------------------------
# Catering Management
# ---------------------------------------------------------------------------
@router.get("/catering", response_model=List[CateringRequestOut])
def admin_list_catering(
    status_filter: Optional[str] = Query(None, alias="status"),
    event_date: Optional[date] = None,
    group_size_category: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(CateringRequest).order_by(CateringRequest.created_at.desc())
    if status_filter:
        query = query.filter(CateringRequest.status == status_filter)
    if event_date:
        query = query.filter(CateringRequest.event_date == event_date)
    if group_size_category:
        query = query.filter(CateringRequest.group_size_category == group_size_category)
    return query.all()


@router.patch("/catering/{request_id}", response_model=CateringRequestOut)
def admin_update_catering_request(
    request_id: int,
    payload: CateringQuoteUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    req = db.query(CateringRequest).filter(CateringRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Catering request not found.")
    if payload.quoted_amount is not None:
        req.quoted_amount = payload.quoted_amount
    if payload.quotation_notes is not None:
        req.quotation_notes = payload.quotation_notes.strip()
    if payload.advance_amount is not None:
        req.advance_amount = payload.advance_amount
    if payload.advance_paid is not None:
        req.advance_paid = payload.advance_paid

    quote_total = Decimal(req.quoted_amount or 0)
    paid = Decimal(req.advance_paid or 0)
    req.remaining_amount = max(Decimal("0.00"), quote_total - paid)
    if payload.payment_status:
        req.payment_status = payload.payment_status
    elif quote_total > 0:
        if paid >= quote_total:
            req.payment_status = "paid"
        elif paid > 0:
            req.payment_status = "partial"
        else:
            req.payment_status = "pending"

    req.status = payload.status
    log_admin_action(
        db,
        current_admin,
        "update_catering_request",
        "catering_request",
        req.request_number,
        {"status": req.status, "quoted_amount": str(req.quoted_amount or 0), "advance_paid": str(req.advance_paid)},
    )
    db.commit()
    db.refresh(req)
    return req


# ---------------------------------------------------------------------------
# Payment Management
# ---------------------------------------------------------------------------
@router.get("/payments")
def admin_list_payments(
    payment_method: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    db: Session = Depends(get_db),
):
    query = db.query(Payment).options(joinedload(Payment.user)).order_by(Payment.created_at.desc())
    if payment_method:
        query = query.filter(Payment.payment_method == payment_method)
    if status_filter:
        query = query.filter(Payment.status == status_filter)
    payments = query.all()
    results = []
    for p in payments:
        out = PaymentOut.model_validate(p).model_dump()
        out["customer_name"] = p.user.full_name if p.user else ""
        out["customer_phone"] = p.user.phone if p.user else ""
        results.append(out)
    return results


@router.patch("/payments/{payment_id}", response_model=PaymentOut)
def admin_update_payment_status(
    payment_id: int,
    status_value: str = Query(..., pattern="^(pending|paid|failed|refunded)$"),
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment record not found.")
    apply_payment_status_update(db, payment, status_value, current_admin)
    log_admin_action(
        db,
        current_admin,
        "update_payment_status",
        "payment",
        payment.id,
        {"status": payment.status, "collected_at": str(payment.collected_at or "")},
    )
    db.commit()
    db.refresh(payment)
    return payment


# ---------------------------------------------------------------------------
# Business Settings & Contact Messages
# ---------------------------------------------------------------------------
@router.get("/settings")
def admin_get_settings(db: Session = Depends(get_db)):
    return get_settings_dict(db)


@router.put("/settings")
def admin_update_settings(
    payload: BusinessSettingUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    for key, val in payload.settings.items():
        row = db.query(BusinessSetting).filter(BusinessSetting.key == key).first()
        if row:
            row.value = str(val)
        else:
            db.add(BusinessSetting(key=key, value=str(val)))
    log_admin_action(db, current_admin, "update_business_settings", "business_settings", "global", {"keys": list(payload.settings.keys())})
    db.commit()
    return get_settings_dict(db)


@router.get("/contact-messages", response_model=List[ContactMessageOut])
def admin_list_contact_messages(db: Session = Depends(get_db)):
    return db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).all()


@router.patch("/contact-messages/{msg_id}", response_model=ContactMessageOut)
def admin_resolve_contact_message(
    msg_id: int,
    is_resolved: bool = True,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    msg = db.query(ContactMessage).filter(ContactMessage.id == msg_id).first()
    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
    msg.is_resolved = is_resolved
    log_admin_action(db, current_admin, "resolve_contact_message", "contact_message", msg.id, {"is_resolved": is_resolved})
    db.commit()
    db.refresh(msg)
    return msg
