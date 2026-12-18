import csv
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import io
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_admin
from app.models.catering import CateringRequest
from app.models.operations import Coupon, DeliveryArea, Expense, Ingredient, StockMovement
from app.models.order import Order
from app.models.payment import DeliveryTracking, Payment
from app.models.subscription import Subscription
from app.models.user import AdminUser, User
from app.schemas.auth import AddressOut, UserOut
from app.schemas.catering import CateringRequestOut
from app.schemas.operations import (
    CouponCreate,
    CouponOut,
    CouponUpdate,
    CustomerStatusUpdate,
    DeliveryAreaCreate,
    DeliveryAreaOut,
    DeliveryAreaUpdate,
    DeliveryTrackingUpdate,
    ExpenseCreate,
    ExpenseOut,
    IngredientCreate,
    IngredientOut,
    IngredientUpdate,
    StockMovementCreate,
    StockMovementOut,
)
from app.schemas.order import OrderOut
from app.schemas.subscription import SubscriptionOut
from app.services.audit_service import log_admin_action

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin Operations & Finance"],
    dependencies=[Depends(get_current_admin)],
)


def _utc_start(d: date) -> datetime:
    return datetime(d.year, d.month, d.day, tzinfo=timezone.utc)


def _utc_end(d: date) -> datetime:
    return datetime(d.year, d.month, d.day, 23, 59, 59, 999999, tzinfo=timezone.utc)


# ---------------------------------------------------------------------------
# Customer Management
# ---------------------------------------------------------------------------
@router.get("/customers")
def admin_list_customers(
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db),
):
    query = db.query(User).order_by(User.created_at.desc())
    if is_active is not None:
        query = query.filter(User.is_active.is_(is_active))
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            (User.full_name.ilike(term))
            | (User.email.ilike(term))
            | (User.phone.ilike(term))
        )
    users = query.all()

    order_stats = {
        uid: (cnt, float(tot or 0))
        for uid, cnt, tot in db.query(
            Order.user_id, func.count(Order.id), func.coalesce(func.sum(Order.total_amount), 0)
        )
        .group_by(Order.user_id)
        .all()
    }
    sub_counts = {
        uid: cnt
        for uid, cnt in db.query(Subscription.user_id, func.count(Subscription.id))
        .group_by(Subscription.user_id)
        .all()
    }

    results = []
    for u in users:
        orders_count, total_spent = order_stats.get(u.id, (0, 0.0))
        results.append(
            {
                "id": u.id,
                "full_name": u.full_name,
                "email": u.email,
                "phone": u.phone,
                "is_active": u.is_active,
                "created_at": u.created_at,
                "orders_count": orders_count,
                "subscriptions_count": sub_counts.get(u.id, 0),
                "total_spent": total_spent,
            }
        )
    return results


@router.get("/customers/{user_id}")
def admin_get_customer_detail(user_id: int, db: Session = Depends(get_db)):
    user = (
        db.query(User)
        .options(joinedload(User.addresses))
        .filter(User.id == user_id)
        .first()
    )
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found.")

    orders = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.tracking_events))
        .filter(Order.user_id == user_id)
        .order_by(Order.created_at.desc())
        .all()
    )
    subs = (
        db.query(Subscription)
        .options(joinedload(Subscription.plan), joinedload(Subscription.tracking_events))
        .filter(Subscription.user_id == user_id)
        .order_by(Subscription.created_at.desc())
        .all()
    )
    catering = (
        db.query(CateringRequest)
        .filter(CateringRequest.user_id == user_id)
        .order_by(CateringRequest.created_at.desc())
        .all()
    )

    return {
        "profile": UserOut.model_validate(user).model_dump(),
        "addresses": [AddressOut.model_validate(a).model_dump() for a in user.addresses],
        "orders": [OrderOut.model_validate(o).model_dump() for o in orders],
        "subscriptions": [SubscriptionOut.model_validate(s).model_dump() for s in subs],
        "catering_requests": [CateringRequestOut.model_validate(c).model_dump() for c in catering],
    }


@router.patch("/customers/{user_id}/status", response_model=UserOut)
def admin_update_customer_status(
    user_id: int,
    payload: CustomerStatusUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found.")
    user.is_active = payload.is_active
    log_admin_action(db, current_admin, "update_customer_status", "user", user.id, {"is_active": payload.is_active})
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------------
# Delivery Areas & Delivery Tracking Management
# ---------------------------------------------------------------------------
@router.get("/delivery-areas", response_model=List[DeliveryAreaOut])
def admin_list_delivery_areas(db: Session = Depends(get_db)):
    return db.query(DeliveryArea).order_by(DeliveryArea.name.asc()).all()


@router.post("/delivery-areas", response_model=DeliveryAreaOut, status_code=status.HTTP_201_CREATED)
def admin_create_delivery_area(
    payload: DeliveryAreaCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if db.query(DeliveryArea).filter(DeliveryArea.name == payload.name.strip()).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Delivery area already exists.")
    area = DeliveryArea(
        name=payload.name.strip(),
        postal_codes=payload.postal_codes.strip(),
        delivery_fee=payload.delivery_fee,
        min_order_amount=payload.min_order_amount,
        estimated_time=payload.estimated_time.strip(),
        is_active=payload.is_active,
    )
    db.add(area)
    db.flush()
    log_admin_action(db, current_admin, "create_delivery_area", "delivery_area", area.id, {"name": area.name})
    db.commit()
    db.refresh(area)
    return area


@router.put("/delivery-areas/{area_id}", response_model=DeliveryAreaOut)
def admin_update_delivery_area(
    area_id: int,
    payload: DeliveryAreaUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    area = db.query(DeliveryArea).filter(DeliveryArea.id == area_id).first()
    if not area:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery area not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(area, k, v.strip() if isinstance(v, str) else v)
    log_admin_action(db, current_admin, "update_delivery_area", "delivery_area", area.id, {"name": area.name})
    db.commit()
    db.refresh(area)
    return area


@router.delete("/delivery-areas/{area_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_delivery_area(
    area_id: int,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    area = db.query(DeliveryArea).filter(DeliveryArea.id == area_id).first()
    if not area:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery area not found.")
    log_admin_action(db, current_admin, "delete_delivery_area", "delivery_area", area.id, {"name": area.name})
    db.delete(area)
    db.commit()
    return None


@router.get("/deliveries")
def admin_list_deliveries(
    delivery_date: Optional[date] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    db: Session = Depends(get_db),
):
    query = (
        db.query(DeliveryTracking)
        .options(
            joinedload(DeliveryTracking.order).joinedload(Order.user),
            joinedload(DeliveryTracking.subscription).joinedload(Subscription.user),
        )
        .order_by(DeliveryTracking.delivery_date.desc(), DeliveryTracking.id.desc())
    )
    if delivery_date:
        query = query.filter(DeliveryTracking.delivery_date == delivery_date)
    if status_filter:
        query = query.filter(DeliveryTracking.status == status_filter)

    rows = query.all()
    summary = {"pending": 0, "delivered": 0, "failed": 0}
    items = []
    for r in rows:
        if r.status in ("scheduled", "preparing", "ready", "packed", "out_for_delivery"):
            summary["pending"] += 1
        elif r.status == "delivered":
            summary["delivered"] += 1
        elif r.status == "failed":
            summary["failed"] += 1

        ref_number = ""
        customer_name = ""
        customer_phone = ""
        address = {}
        payment_status = "pending"
        kind = "order"
        if r.order:
            ref_number = r.order.order_number
            customer_name = r.order.user.full_name if r.order.user else ""
            customer_phone = r.order.user.phone if r.order.user else ""
            address = r.order.delivery_address_snapshot
            payment_status = r.order.payment_status
        elif r.subscription:
            kind = "subscription"
            ref_number = r.subscription.subscription_number
            customer_name = r.subscription.user.full_name if r.subscription.user else ""
            customer_phone = r.subscription.user.phone if r.subscription.user else ""
            address = r.subscription.delivery_address_snapshot
            payment_status = r.subscription.payment_status

        items.append(
            {
                "id": r.id,
                "kind": kind,
                "reference_number": ref_number,
                "customer_name": customer_name,
                "customer_phone": customer_phone,
                "address": address,
                "payment_status": payment_status,
                "delivery_date": r.delivery_date,
                "meal_slot": r.meal_slot,
                "status": r.status,
                "delivery_person": r.delivery_person,
                "delivery_area": r.delivery_area,
                "failure_reason": r.failure_reason,
                "notes": r.notes,
                "updated_at": r.updated_at,
            }
        )
    return {"summary": summary, "items": items}


@router.patch("/deliveries/{tracking_id}")
def admin_update_delivery_tracking(
    tracking_id: int,
    payload: DeliveryTrackingUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    tr = db.query(DeliveryTracking).filter(DeliveryTracking.id == tracking_id).first()
    if not tr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery record not found.")

    tr.status = payload.status
    if payload.delivery_person is not None:
        tr.delivery_person = payload.delivery_person.strip()
    if payload.delivery_area is not None:
        tr.delivery_area = payload.delivery_area.strip()
    if payload.failure_reason is not None:
        tr.failure_reason = payload.failure_reason.strip()
    if payload.notes is not None:
        tr.notes = payload.notes.strip()
    tr.updated_by_admin_id = current_admin.id

    if tr.order_id and payload.status in ("out_for_delivery", "delivered", "preparing", "ready"):
        order = db.query(Order).filter(Order.id == tr.order_id).first()
        if order:
            order.order_status = payload.status
            if tr.delivery_person:
                order.assigned_delivery_person = tr.delivery_person
            if tr.delivery_area:
                order.delivery_area = tr.delivery_area
            if payload.mark_payment_paid:
                from app.routers.admin import apply_payment_status_update

                payment = db.query(Payment).filter(Payment.order_id == order.id).first()
                if payment:
                    apply_payment_status_update(db, payment, "paid", current_admin)
                else:
                    order.payment_status = "paid"

    log_admin_action(db, current_admin, "update_delivery", "delivery_tracking", tr.id, {"status": tr.status, "delivery_person": tr.delivery_person})
    db.commit()
    return {"id": tr.id, "status": tr.status}


# ---------------------------------------------------------------------------
# Inventory Management (Ingredients & Stock Movements)
# ---------------------------------------------------------------------------
@router.get("/inventory/ingredients", response_model=List[IngredientOut])
def admin_list_ingredients(low_stock_only: bool = False, db: Session = Depends(get_db)):
    query = db.query(Ingredient).order_by(Ingredient.name.asc())
    if low_stock_only:
        query = query.filter(Ingredient.current_stock <= Ingredient.min_stock_threshold)
    return query.all()


@router.post("/inventory/ingredients", response_model=IngredientOut, status_code=status.HTTP_201_CREATED)
def admin_create_ingredient(
    payload: IngredientCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if db.query(Ingredient).filter(Ingredient.name == payload.name.strip()).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ingredient already exists.")
    ing = Ingredient(
        name=payload.name.strip(),
        unit=payload.unit.strip(),
        current_stock=payload.current_stock,
        min_stock_threshold=payload.min_stock_threshold,
        unit_cost=payload.unit_cost,
        supplier_name=payload.supplier_name.strip(),
        supplier_phone=payload.supplier_phone.strip(),
        supplier_notes=payload.supplier_notes.strip(),
        is_active=payload.is_active,
    )
    db.add(ing)
    db.flush()
    if payload.current_stock > 0:
        db.add(
            StockMovement(
                ingredient_id=ing.id,
                movement_type="purchase",
                quantity_change=payload.current_stock,
                unit_cost=payload.unit_cost,
                total_cost=(payload.current_stock * payload.unit_cost).quantize(Decimal("0.01")),
                reference_note="Initial opening stock",
                admin_id=current_admin.id,
            )
        )
    log_admin_action(db, current_admin, "create_ingredient", "ingredient", ing.id, {"name": ing.name})
    db.commit()
    db.refresh(ing)
    return ing


@router.put("/inventory/ingredients/{ingredient_id}", response_model=IngredientOut)
def admin_update_ingredient(
    ingredient_id: int,
    payload: IngredientUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    ing = db.query(Ingredient).filter(Ingredient.id == ingredient_id).first()
    if not ing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(ing, k, v.strip() if isinstance(v, str) else v)
    log_admin_action(db, current_admin, "update_ingredient", "ingredient", ing.id, {"name": ing.name})
    db.commit()
    db.refresh(ing)
    return ing


@router.get("/inventory/movements", response_model=List[StockMovementOut])
def admin_list_stock_movements(ingredient_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(StockMovement).options(joinedload(StockMovement.ingredient)).order_by(StockMovement.created_at.desc())
    if ingredient_id:
        query = query.filter(StockMovement.ingredient_id == ingredient_id)
    rows = query.limit(200).all()
    results = []
    for m in rows:
        out = StockMovementOut.model_validate(m).model_dump()
        out["ingredient_name"] = m.ingredient.name if m.ingredient else ""
        results.append(out)
    return results


@router.post("/inventory/movements", response_model=StockMovementOut, status_code=status.HTTP_201_CREATED)
def admin_create_stock_movement(
    payload: StockMovementCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    ing = db.query(Ingredient).filter(Ingredient.id == payload.ingredient_id).first()
    if not ing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found.")

    unit_cost = payload.unit_cost if payload.unit_cost is not None else ing.unit_cost
    if payload.movement_type == "purchase":
        delta = payload.quantity
        ing.current_stock = (Decimal(ing.current_stock) + delta).quantize(Decimal("0.01"))
        if payload.unit_cost is not None:
            ing.unit_cost = payload.unit_cost
    elif payload.movement_type == "consumption":
        delta = -payload.quantity
        new_stock = Decimal(ing.current_stock) + delta
        if new_stock < 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Insufficient stock for consumption entry.")
        ing.current_stock = new_stock.quantize(Decimal("0.01"))
    else:
        # adjustment sets stock directly via quantity
        delta = (payload.quantity - Decimal(ing.current_stock)).quantize(Decimal("0.01"))
        ing.current_stock = payload.quantity.quantize(Decimal("0.01"))

    total_cost = (abs(delta) * Decimal(unit_cost)).quantize(Decimal("0.01"))
    mv = StockMovement(
        ingredient_id=ing.id,
        movement_type=payload.movement_type,
        quantity_change=delta,
        unit_cost=unit_cost,
        total_cost=total_cost,
        reference_note=payload.reference_note.strip(),
        admin_id=current_admin.id,
    )
    db.add(mv)

    if payload.movement_type == "purchase" and payload.record_expense and total_cost > 0:
        db.add(
            Expense(
                expense_date=date.today(),
                category="ingredient_purchase",
                title=f"Stock Purchase: {ing.name} ({payload.quantity} {ing.unit})",
                amount=total_cost,
                vendor_name=ing.supplier_name,
                notes=payload.reference_note.strip(),
                admin_id=current_admin.id,
            )
        )

    log_admin_action(
        db,
        current_admin,
        "stock_movement",
        "ingredient",
        ing.id,
        {"type": payload.movement_type, "delta": str(delta), "new_stock": str(ing.current_stock)},
    )
    db.commit()
    db.refresh(mv)
    out = StockMovementOut.model_validate(mv).model_dump()
    out["ingredient_name"] = ing.name
    return out


# ---------------------------------------------------------------------------
# Offers & Coupons
# ---------------------------------------------------------------------------
@router.get("/coupons", response_model=List[CouponOut])
def admin_list_coupons(db: Session = Depends(get_db)):
    return db.query(Coupon).order_by(Coupon.created_at.desc()).all()


@router.post("/coupons", response_model=CouponOut, status_code=status.HTTP_201_CREATED)
def admin_create_coupon(
    payload: CouponCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    code = payload.code.strip().upper()
    if payload.valid_until < payload.valid_from:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="End date must be on or after start date.")
    if db.query(Coupon).filter(Coupon.code == code).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Coupon code already exists.")

    coupon = Coupon(
        code=code,
        description=payload.description.strip(),
        discount_type=payload.discount_type,
        discount_value=payload.discount_value,
        min_order_amount=payload.min_order_amount,
        max_discount_amount=payload.max_discount_amount,
        valid_from=payload.valid_from,
        valid_until=payload.valid_until,
        usage_limit=payload.usage_limit,
        is_active=payload.is_active,
    )
    db.add(coupon)
    db.flush()
    log_admin_action(db, current_admin, "create_coupon", "coupon", coupon.code, {"type": coupon.discount_type, "value": str(coupon.discount_value)})
    db.commit()
    db.refresh(coupon)
    return coupon


@router.put("/coupons/{coupon_id}", response_model=CouponOut)
def admin_update_coupon(
    coupon_id: int,
    payload: CouponUpdate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Coupon not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(coupon, k, v.strip() if isinstance(v, str) else v)
    log_admin_action(db, current_admin, "update_coupon", "coupon", coupon.code, {"is_active": coupon.is_active})
    db.commit()
    db.refresh(coupon)
    return coupon


@router.delete("/coupons/{coupon_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_coupon(
    coupon_id: int,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Coupon not found.")
    log_admin_action(db, current_admin, "delete_coupon", "coupon", coupon.code)
    db.delete(coupon)
    db.commit()
    return None


# ---------------------------------------------------------------------------
# Expenses & Financial Reports (with CSV Export)
# ---------------------------------------------------------------------------
@router.get("/expenses", response_model=List[ExpenseOut])
def admin_list_expenses(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Expense).order_by(Expense.expense_date.desc(), Expense.id.desc())
    if start_date:
        query = query.filter(Expense.expense_date >= start_date)
    if end_date:
        query = query.filter(Expense.expense_date <= end_date)
    if category:
        query = query.filter(Expense.category == category)
    return query.all()


@router.post("/expenses", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def admin_create_expense(
    payload: ExpenseCreate,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    exp = Expense(
        expense_date=payload.expense_date,
        category=payload.category,
        title=payload.title.strip(),
        amount=payload.amount,
        vendor_name=payload.vendor_name.strip(),
        notes=payload.notes.strip(),
        admin_id=current_admin.id,
    )
    db.add(exp)
    db.flush()
    log_admin_action(db, current_admin, "create_expense", "expense", exp.id, {"title": exp.title, "amount": str(exp.amount)})
    db.commit()
    db.refresh(exp)
    return exp


@router.delete("/expenses/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_expense(
    expense_id: int,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    exp = db.query(Expense).filter(Expense.id == expense_id).first()
    if not exp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found.")
    log_admin_action(db, current_admin, "delete_expense", "expense", exp.id, {"title": exp.title})
    db.delete(exp)
    db.commit()
    return None


def _compute_financial_report(db: Session, start_d: date, end_d: date) -> dict:
    s_dt = _utc_start(start_d)
    e_dt = _utc_end(end_d)

    # Gross Billed Revenue (non-cancelled/non-rejected Orders + non-cancelled Subscriptions + Confirmed Catering Quotes)
    order_rev = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(
            Order.created_at >= s_dt,
            Order.created_at <= e_dt,
            Order.order_status.notin_(["rejected", "cancelled"]),
        )
        .scalar()
    )
    sub_rev = (
        db.query(func.coalesce(func.sum(Subscription.price_paid), 0))
        .filter(
            Subscription.created_at >= s_dt,
            Subscription.created_at <= e_dt,
            Subscription.status != "cancelled",
        )
        .scalar()
    )
    catering_confirmed_rev = (
        db.query(func.coalesce(func.sum(CateringRequest.quoted_amount), 0))
        .filter(
            CateringRequest.event_date >= start_d,
            CateringRequest.event_date <= end_d,
            CateringRequest.status.in_(["approved", "confirmed", "completed"]),
            CateringRequest.quoted_amount.isnot(None),
        )
        .scalar()
    )

    # Collected vs Pending Payments
    collected_payments = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(
            Payment.created_at >= s_dt,
            Payment.created_at <= e_dt,
            Payment.status.in_(["paid", "collected"]),
        )
        .scalar()
    )
    catering_advance_collected = (
        db.query(func.coalesce(func.sum(CateringRequest.advance_paid), 0))
        .filter(
            CateringRequest.event_date >= start_d,
            CateringRequest.event_date <= end_d,
            CateringRequest.status.in_(["approved", "confirmed", "completed"]),
        )
        .scalar()
    )

    pending_payments = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(
            Payment.created_at >= s_dt,
            Payment.created_at <= e_dt,
            Payment.status.in_(["pending", "cod_pending"]),
        )
        .scalar()
    )
    catering_remaining = (
        db.query(func.coalesce(func.sum(CateringRequest.remaining_amount), 0))
        .filter(
            CateringRequest.event_date >= start_d,
            CateringRequest.event_date <= end_d,
            CateringRequest.status.in_(["approved", "confirmed", "completed"]),
        )
        .scalar()
    )

    # Expenses by category
    expenses = (
        db.query(Expense)
        .filter(Expense.expense_date >= start_d, Expense.expense_date <= end_d)
        .all()
    )
    expense_by_cat = {}
    total_expenses = Decimal("0.00")
    for exp in expenses:
        amt = Decimal(exp.amount or 0)
        total_expenses += amt
        expense_by_cat[exp.category] = float(Decimal(expense_by_cat.get(exp.category, 0)) + amt)

    gross_revenue = float(Decimal(order_rev or 0) + Decimal(sub_rev or 0) + Decimal(catering_confirmed_rev or 0))
    total_collected = float(Decimal(collected_payments or 0) + Decimal(catering_advance_collected or 0))
    total_pending = float(Decimal(pending_payments or 0) + Decimal(catering_remaining or 0))
    expenses_num = float(total_expenses)

    # Daily breakdown for chart/table
    daily_map = {}
    cur = start_d
    while cur <= end_d:
        daily_map[cur.isoformat()] = {"date": cur.isoformat(), "collected": 0.0, "expenses": 0.0, "estimated_profit": 0.0}
        cur += timedelta(days=1)

    for p in (
        db.query(Payment)
        .filter(Payment.created_at >= s_dt, Payment.created_at <= e_dt, Payment.status.in_(["paid", "collected"]))
        .all()
    ):
        k = p.created_at.date().isoformat()
        if k in daily_map:
            daily_map[k]["collected"] += float(p.amount or 0)

    for exp in expenses:
        k = exp.expense_date.isoformat()
        if k in daily_map:
            daily_map[k]["expenses"] += float(exp.amount or 0)

    for row in daily_map.values():
        row["estimated_profit"] = round(row["collected"] - row["expenses"], 2)

    return {
        "start_date": start_d.isoformat(),
        "end_date": end_d.isoformat(),
        "gross_revenue": round(gross_revenue, 2),
        "order_revenue": float(order_rev or 0),
        "subscription_revenue": float(sub_rev or 0),
        "catering_revenue": float(catering_confirmed_rev or 0),
        "collected_payments": round(total_collected, 2),
        "pending_payments": round(total_pending, 2),
        "total_expenses": round(expenses_num, 2),
        "expenses_by_category": expense_by_cat,
        "estimated_profit_collected_basis": round(total_collected - expenses_num, 2),
        "estimated_profit_accrual_basis": round(gross_revenue - expenses_num, 2),
        "daily_breakdown": list(daily_map.values()),
    }


@router.get("/reports/financial")
def admin_financial_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
):
    today = date.today()
    start_d = start_date or today.replace(day=1)
    end_d = end_date or today
    return _compute_financial_report(db, start_d, end_d)


@router.get("/reports/financial/export")
def admin_export_financial_report_csv(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
):
    today = date.today()
    start_d = start_date or today.replace(day=1)
    end_d = end_date or today
    report = _compute_financial_report(db, start_d, end_d)

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Buji's Lunch Box Financial Report", f"{start_d} to {end_d}"])
    writer.writerow([])
    writer.writerow(["Metric", "Amount (INR)"])
    writer.writerow(["Gross Billed Revenue", report["gross_revenue"]])
    writer.writerow(["Order Revenue", report["order_revenue"]])
    writer.writerow(["Subscription Revenue", report["subscription_revenue"]])
    writer.writerow(["Catering Revenue", report["catering_revenue"]])
    writer.writerow(["Collected Payments", report["collected_payments"]])
    writer.writerow(["Pending Payments", report["pending_payments"]])
    writer.writerow(["Total Expenses", report["total_expenses"]])
    writer.writerow(["Estimated Profit (Collected - Expenses)", report["estimated_profit_collected_basis"]])
    writer.writerow(["Estimated Profit (Gross Revenue - Expenses)", report["estimated_profit_accrual_basis"]])
    writer.writerow([])
    writer.writerow(["Date", "Collected Payments (INR)", "Expenses (INR)", "Estimated Profit (INR)"])
    for row in report["daily_breakdown"]:
        writer.writerow([row["date"], row["collected"], row["expenses"], row["estimated_profit"]])

    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="bujis-financial-{start_d}-to-{end_d}.csv"'},
    )
