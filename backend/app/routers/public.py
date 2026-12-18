from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.operations import DeliveryArea
from app.models.settings import ContactMessage
from app.schemas.common import ContactMessageCreate, ContactMessageOut
from app.schemas.operations import DeliveryAreaOut
from app.services.settings_service import get_settings_dict

router = APIRouter(prefix="/api/public", tags=["Public Business Info"])

SENSITIVE_KEY_TOKENS = ("secret", "password", "token", "private")


@router.get("/settings")
def get_public_business_settings(db: Session = Depends(get_db)):
    all_settings = get_settings_dict(db)
    return {
        k: v
        for k, v in all_settings.items()
        if not any(tok in k.lower() for tok in SENSITIVE_KEY_TOKENS)
    }


@router.get("/delivery-areas", response_model=List[DeliveryAreaOut])
def list_public_delivery_areas(db: Session = Depends(get_db)):
    return (
        db.query(DeliveryArea)
        .filter(DeliveryArea.is_active.is_(True))
        .order_by(DeliveryArea.name.asc())
        .all()
    )


@router.post("/contact", response_model=ContactMessageOut, status_code=status.HTTP_201_CREATED)
def submit_contact_message(payload: ContactMessageCreate, db: Session = Depends(get_db)):
    msg = ContactMessage(
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        email=payload.email.strip(),
        subject=payload.subject.strip(),
        message=payload.message.strip(),
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg
