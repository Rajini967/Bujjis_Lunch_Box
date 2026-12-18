from datetime import date
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.operations import Coupon


def validate_and_calculate_coupon(db: Session, code: str, subtotal: Decimal) -> tuple[Coupon, Decimal]:
    """Validate coupon code rules and compute server-side discount amount."""
    normalized = code.strip().upper()
    if not normalized:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Coupon code cannot be empty.")

    coupon = db.query(Coupon).filter(Coupon.code == normalized).first()
    if not coupon or not coupon.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid or inactive coupon code.")

    today = date.today()
    if today < coupon.valid_from or today > coupon.valid_until:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This coupon has expired or is not active yet.")

    if coupon.usage_limit is not None and coupon.times_used >= coupon.usage_limit:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Coupon usage limit has been reached.")

    if subtotal < Decimal(coupon.min_order_amount):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Minimum order amount of ₹{coupon.min_order_amount} required for this coupon.",
        )

    if coupon.discount_type == "percentage":
        discount = (subtotal * Decimal(coupon.discount_value) / Decimal("100")).quantize(Decimal("0.01"))
        if coupon.max_discount_amount is not None:
            discount = min(discount, Decimal(coupon.max_discount_amount))
    else:
        discount = Decimal(coupon.discount_value).quantize(Decimal("0.01"))

    discount = min(discount, subtotal)
    return coupon, discount
