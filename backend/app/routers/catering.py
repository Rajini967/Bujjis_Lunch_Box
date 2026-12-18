from datetime import date
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, get_optional_user
from app.models.catering import CateringRequest
from app.models.user import User
from app.schemas.catering import CateringRequestCreate, CateringRequestOut

router = APIRouter(prefix="/api/catering", tags=["Catering"])


@router.post("/requests", response_model=CateringRequestOut, status_code=status.HTTP_201_CREATED)
def submit_catering_request(
    payload: CateringRequestCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if payload.event_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event date must be today or in the future.",
        )

    req_number = f"CAT-{date.today().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    group_size = payload.group_size_category
    if payload.guest_count >= 100 and group_size == "small":
        group_size = "large"

    req = CateringRequest(
        request_number=req_number,
        user_id=current_user.id if current_user else None,
        customer_name=payload.customer_name.strip(),
        phone=payload.phone.strip(),
        email=payload.email.strip(),
        event_type=payload.event_type.strip(),
        group_size_category=group_size,
        event_date=payload.event_date,
        guest_count=payload.guest_count,
        dietary_preference=payload.dietary_preference,
        delivery_location=payload.delivery_location.strip(),
        additional_requirements=payload.additional_requirements.strip(),
        status="pending",
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


@router.get("/my", response_model=List[CateringRequestOut])
def list_my_catering_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(CateringRequest)
        .filter(CateringRequest.user_id == current_user.id)
        .order_by(CateringRequest.created_at.desc())
        .all()
    )
