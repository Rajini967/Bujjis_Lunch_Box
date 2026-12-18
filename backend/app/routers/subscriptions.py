from datetime import date, timedelta
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.payment import DeliveryTracking, Payment
from app.models.subscription import Subscription, SubscriptionMenu, SubscriptionPlan
from app.models.user import User
from app.routers.cart_orders import resolve_address_snapshot
from app.schemas.subscription import (
    SubscriptionCreate,
    SubscriptionMenuOut,
    SubscriptionOut,
    SubscriptionPlanOut,
)

router = APIRouter(prefix="/api/subscriptions", tags=["Subscriptions"])


@router.get("/plans", response_model=List[SubscriptionPlanOut])
def list_active_plans(
    duration_type: Optional[str] = Query(None, pattern="^(weekly|monthly)$"),
    meal_type: Optional[str] = Query(None, pattern="^(lunch_only|dinner_only|lunch_and_dinner)$"),
    db: Session = Depends(get_db),
):
    query = db.query(SubscriptionPlan).filter(SubscriptionPlan.is_active.is_(True))
    if duration_type:
        query = query.filter(SubscriptionPlan.duration_type == duration_type)
    if meal_type:
        query = query.filter(SubscriptionPlan.meal_type == meal_type)
    return query.order_by(SubscriptionPlan.duration_days.asc(), SubscriptionPlan.price.asc()).all()


@router.get("/menu", response_model=List[SubscriptionMenuOut])
def list_subscription_menu(db: Session = Depends(get_db)):
    """Return the admin-curated subscription menu schedule (customers cannot pick custom daily items)."""
    return (
        db.query(SubscriptionMenu)
        .filter(SubscriptionMenu.is_active.is_(True))
        .order_by(SubscriptionMenu.id.asc())
        .all()
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def subscribe_to_plan(
    payload: SubscriptionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.start_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Subscription start date cannot be in the past.",
        )

    plan = (
        db.query(SubscriptionPlan)
        .filter(SubscriptionPlan.id == payload.plan_id, SubscriptionPlan.is_active.is_(True))
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected subscription plan not found or inactive.",
        )

    addr_id, addr_snapshot = resolve_address_snapshot(
        db, current_user.id, payload.address_id, payload.delivery_address
    )

    end_date = payload.start_date + timedelta(days=plan.duration_days - 1)
    sub_number = f"SUB-{date.today().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

    # COD-only: subscription starts in 'pending' until admin confirms and collects cash
    subscription = Subscription(
        subscription_number=sub_number,
        user_id=current_user.id,
        plan_id=plan.id,
        address_id=addr_id,
        delivery_address_snapshot=addr_snapshot,
        start_date=payload.start_date,
        end_date=end_date,
        price_paid=plan.price,  # Strictly taken from DB plan, never frontend
        payment_method="cod",
        payment_status="pending",
        status="pending",
        notes=payload.notes.strip(),
    )
    db.add(subscription)
    db.flush()

    db.add(
        Payment(
            user_id=current_user.id,
            subscription_id=subscription.id,
            payment_method="cod",
            amount=plan.price,
            currency="INR",
            status="pending",
            notes=f"COD subscription request: {plan.name}",
        )
    )
    initial_slot = "dinner" if plan.meal_type == "dinner_only" else "lunch"
    db.add(
        DeliveryTracking(
            subscription_id=subscription.id,
            delivery_date=payload.start_date,
            meal_slot=initial_slot,
            status="scheduled",
            notes=f"Subscription request submitted ({plan.name}). Awaiting admin confirmation.",
        )
    )

    db.commit()
    subscription = (
        db.query(Subscription)
        .options(joinedload(Subscription.plan), joinedload(Subscription.tracking_events))
        .filter(Subscription.id == subscription.id)
        .first()
    )

    return {
        "subscription": SubscriptionOut.model_validate(subscription),
    }


@router.get("/my", response_model=List[SubscriptionOut])
def list_my_subscriptions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Subscription)
        .options(joinedload(Subscription.plan), joinedload(Subscription.tracking_events))
        .filter(Subscription.user_id == current_user.id)
        .order_by(Subscription.created_at.desc())
        .all()
    )


@router.get("/my/{subscription_id}", response_model=SubscriptionOut)
def get_my_subscription(
    subscription_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = (
        db.query(Subscription)
        .options(joinedload(Subscription.plan), joinedload(Subscription.tracking_events))
        .filter(Subscription.id == subscription_id, Subscription.user_id == current_user.id)
        .first()
    )
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found.")
    return sub
