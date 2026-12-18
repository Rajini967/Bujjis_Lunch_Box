from datetime import date
from decimal import Decimal
import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.menu import DailyMenu, FoodItem
from app.models.operations import DeliveryArea
from app.models.order import Cart, CartItem, Order, OrderItem
from app.models.payment import DeliveryTracking, Payment
from app.models.user import CustomerAddress, User
from app.schemas.operations import CouponValidateRequest
from app.schemas.order import (
    CartItemAdd,
    CartItemUpdate,
    CartOut,
    OrderCreate,
    OrderOut,
)
from app.services.coupon_service import validate_and_calculate_coupon
from app.services.settings_service import calculate_order_totals

router = APIRouter(tags=["Cart & Daily Orders"])


def _get_or_create_cart(db: Session, user_id: int) -> Cart:
    cart = (
        db.query(Cart)
        .options(joinedload(Cart.items).joinedload(CartItem.food_item).joinedload(FoodItem.category))
        .filter(Cart.user_id == user_id)
        .first()
    )
    if not cart:
        cart = Cart(user_id=user_id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


def _serialize_cart(db: Session, cart: Cart) -> CartOut:
    subtotal = Decimal("0.00")
    for ci in cart.items:
        if ci.food_item and ci.food_item.is_available:
            subtotal += Decimal(ci.food_item.price) * ci.quantity
    totals = calculate_order_totals(db, subtotal) if subtotal > 0 else {
        "subtotal": Decimal("0.00"),
        "delivery_fee": Decimal("0.00"),
        "tax_amount": Decimal("0.00"),
        "total_amount": Decimal("0.00"),
    }
    return CartOut(
        id=cart.id,
        items=cart.items,
        subtotal=totals["subtotal"],
        delivery_fee=totals["delivery_fee"],
        tax_amount=totals["tax_amount"],
        total_amount=totals["total_amount"],
    )


def resolve_address_snapshot(
    db: Session, user_id: int, address_id: int | None, delivery_address
) -> tuple[int | None, dict]:
    if address_id is not None:
        addr = (
            db.query(CustomerAddress)
            .filter(CustomerAddress.id == address_id, CustomerAddress.user_id == user_id)
            .first()
        )
        if not addr:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected address not found.")
        return addr.id, {
            "label": addr.label,
            "recipient_name": addr.recipient_name,
            "phone": addr.phone,
            "address_line1": addr.address_line1,
            "address_line2": addr.address_line2,
            "landmark": addr.landmark,
            "city": addr.city,
            "state": addr.state,
            "postal_code": addr.postal_code,
            "delivery_instructions": addr.delivery_instructions,
        }
    if delivery_address is not None:
        return None, delivery_address.model_dump()
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Please select a saved address or enter a delivery address.",
    )


@router.get("/api/cart", response_model=CartOut)
def get_cart(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(db, current_user.id)
    return _serialize_cart(db, cart)


@router.post("/api/cart/items", response_model=CartOut)
def add_to_cart(
    payload: CartItemAdd,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = db.query(FoodItem).filter(FoodItem.id == payload.food_item_id).first()
    if not item or not item.is_available:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This food item is currently unavailable.",
        )

    cart = _get_or_create_cart(db, current_user.id)
    existing = (
        db.query(CartItem)
        .filter(CartItem.cart_id == cart.id, CartItem.food_item_id == item.id)
        .first()
    )
    if existing:
        existing.quantity = min(existing.quantity + payload.quantity, 50)
    else:
        db.add(CartItem(cart_id=cart.id, food_item_id=item.id, quantity=payload.quantity))

    db.commit()
    db.expire(cart)
    cart = _get_or_create_cart(db, current_user.id)
    return _serialize_cart(db, cart)


@router.put("/api/cart/items/{food_item_id}", response_model=CartOut)
def update_cart_item(
    food_item_id: int,
    payload: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    ci = (
        db.query(CartItem)
        .filter(CartItem.cart_id == cart.id, CartItem.food_item_id == food_item_id)
        .first()
    )
    if not ci:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not in cart.")

    if payload.quantity == 0:
        db.delete(ci)
    else:
        ci.quantity = payload.quantity

    db.commit()
    db.expire(cart)
    cart = _get_or_create_cart(db, current_user.id)
    return _serialize_cart(db, cart)


@router.delete("/api/cart/items/{food_item_id}", response_model=CartOut)
def remove_cart_item(
    food_item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    ci = (
        db.query(CartItem)
        .filter(CartItem.cart_id == cart.id, CartItem.food_item_id == food_item_id)
        .first()
    )
    if ci:
        db.delete(ci)
        db.commit()
    db.expire(cart)
    cart = _get_or_create_cart(db, current_user.id)
    return _serialize_cart(db, cart)


@router.delete("/api/cart", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(db, current_user.id)
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit()
    return None


@router.post("/api/coupons/validate")
def validate_coupon_endpoint(
    payload: CouponValidateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    coupon, discount = validate_and_calculate_coupon(db, payload.code, payload.subtotal)
    return {
        "code": coupon.code,
        "discount_type": coupon.discount_type,
        "discount_value": float(coupon.discount_value),
        "discount_amount": float(discount),
        "description": coupon.description,
    }


@router.post("/api/orders", status_code=status.HTTP_201_CREATED)
def place_order(
    payload: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    if not cart.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Your cart is empty.")

    addr_id, addr_snapshot = resolve_address_snapshot(
        db, current_user.id, payload.address_id, payload.delivery_address
    )

    today = date.today()
    daily_overrides = {
        dm.food_item_id: dm.special_price
        for dm in db.query(DailyMenu)
        .filter(DailyMenu.menu_date == today, DailyMenu.is_available.is_(True), DailyMenu.special_price.isnot(None))
        .all()
    }

    subtotal = Decimal("0.00")
    order_items_data = []
    for ci in cart.items:
        fi = ci.food_item
        if not fi or not fi.is_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Item '{fi.name if fi else ci.food_item_id}' is no longer available.",
            )
        unit_price = Decimal(daily_overrides.get(fi.id) or fi.price)
        line_total = (unit_price * ci.quantity).quantize(Decimal("0.01"))
        subtotal += line_total
        order_items_data.append(
            OrderItem(
                food_item_id=fi.id,
                item_name=fi.name,
                dietary_type=fi.dietary_type,
                unit_price=unit_price,
                quantity=ci.quantity,
                line_total=line_total,
            )
        )

    totals = calculate_order_totals(db, subtotal)
    delivery_fee = totals["delivery_fee"]
    if payload.delivery_area:
        area = (
            db.query(DeliveryArea)
            .filter(DeliveryArea.name == payload.delivery_area, DeliveryArea.is_active.is_(True))
            .first()
        )
        if area and delivery_fee > Decimal("0.00"):
            delivery_fee = Decimal(area.delivery_fee)

    coupon_id = None
    coupon_code = ""
    discount_amount = Decimal("0.00")
    if payload.coupon_code and payload.coupon_code.strip():
        coupon, discount_amount = validate_and_calculate_coupon(db, payload.coupon_code, subtotal)
        coupon_id = coupon.id
        coupon_code = coupon.code
        coupon.times_used += 1

    final_total = max(
        Decimal("0.00"),
        (totals["subtotal"] - discount_amount + delivery_fee + totals["tax_amount"]).quantize(Decimal("0.01")),
    )
    order_number = f"BLB-{today.strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

    order = Order(
        order_number=order_number,
        user_id=current_user.id,
        address_id=addr_id,
        delivery_address_snapshot=addr_snapshot,
        meal_slot=payload.meal_slot,
        subtotal=totals["subtotal"],
        delivery_fee=delivery_fee,
        tax_amount=totals["tax_amount"],
        coupon_id=coupon_id,
        coupon_code=coupon_code,
        discount_amount=discount_amount,
        total_amount=final_total,
        payment_method="cod",
        payment_status="pending",
        order_status="pending",
        delivery_area=payload.delivery_area or "",
        customer_notes=payload.customer_notes.strip(),
        items=order_items_data,
    )
    db.add(order)
    db.flush()

    payment = Payment(
        user_id=current_user.id,
        order_id=order.id,
        payment_method="cod",
        amount=order.total_amount,
        currency="INR",
        status="pending",
        notes="Cash on Delivery",
    )
    db.add(payment)
    db.add(
        DeliveryTracking(
            order_id=order.id,
            delivery_date=today,
            meal_slot=order.meal_slot,
            delivery_area=order.delivery_area,
            status="scheduled",
            notes="Order placed (Cash on Delivery). Awaiting kitchen confirmation.",
        )
    )
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()

    db.commit()
    db.refresh(order)

    return {
        "order": OrderOut.model_validate(order),
    }


@router.get("/api/orders/my", response_model=List[OrderOut])
def list_my_orders(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.tracking_events))
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )


@router.get("/api/orders/my/{order_id}", response_model=OrderOut)
def get_my_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.tracking_events))
        .filter(Order.id == order_id, Order.user_id == current_user.id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return order
