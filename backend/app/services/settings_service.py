from decimal import Decimal
from typing import Dict
from sqlalchemy.orm import Session

from app.models.settings import BusinessSetting


def get_settings_dict(db: Session) -> Dict[str, str]:
    rows = db.query(BusinessSetting).all()
    return {row.key: row.value for row in rows}


def get_decimal_setting(db: Session, key: str, default: str = "0.00") -> Decimal:
    row = db.query(BusinessSetting).filter(BusinessSetting.key == key).first()
    if not row:
        return Decimal(default)
    try:
        return Decimal(row.value)
    except Exception:
        return Decimal(default)


def calculate_order_totals(db: Session, subtotal: Decimal) -> dict:
    """Calculate delivery fee and tax dynamically from database business_settings."""
    delivery_charge = get_decimal_setting(db, "delivery_charge", "30.00")
    free_threshold = get_decimal_setting(db, "free_delivery_threshold", "499.00")
    tax_pct = get_decimal_setting(db, "tax_percentage", "5.00")

    delivery_fee = Decimal("0.00") if subtotal >= free_threshold else delivery_charge
    tax_amount = (subtotal * tax_pct / Decimal("100")).quantize(Decimal("0.01"))
    total_amount = (subtotal + delivery_fee + tax_amount).quantize(Decimal("0.01"))

    return {
        "subtotal": subtotal.quantize(Decimal("0.01")),
        "delivery_fee": delivery_fee.quantize(Decimal("0.01")),
        "tax_amount": tax_amount,
        "total_amount": total_amount,
    }
