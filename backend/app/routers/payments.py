from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.payment import Payment
from app.models.user import User
from app.schemas.common import PaymentOut

router = APIRouter(prefix="/api/payments", tags=["Payments"])


@router.get("/my", response_model=List[PaymentOut])
def list_my_payments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Payment)
        .filter(Payment.user_id == current_user.id)
        .order_by(Payment.created_at.desc())
        .all()
    )
