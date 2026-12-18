from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_admin,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.user import AdminUser, CustomerAddress, User
from app.schemas.auth import (
    AddressCreate,
    AddressOut,
    AddressUpdate,
    AdminOut,
    AdminPasswordChange,
    TokenResponse,
    UserLogin,
    UserOut,
    UserProfileUpdate,
    UserRegister,
)

router = APIRouter(tags=["Authentication & Account"])


@router.post("/api/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_customer(payload: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower().strip(),
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=str(user.id), role="customer", extra={"email": user.email})
    return TokenResponse(access_token=token, role="customer", user=UserOut.model_validate(user))


@router.post("/api/auth/login", response_model=TokenResponse)
def login_customer(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is inactive. Please contact support.",
        )

    token = create_access_token(subject=str(user.id), role="customer", extra={"email": user.email})
    return TokenResponse(access_token=token, role="customer", user=UserOut.model_validate(user))


@router.get("/api/auth/me", response_model=UserOut)
def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/api/auth/me", response_model=UserOut)
def update_my_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip()
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/api/auth/addresses", response_model=List[AddressOut])
def list_addresses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(CustomerAddress)
        .filter(CustomerAddress.user_id == current_user.id)
        .order_by(CustomerAddress.is_default.desc(), CustomerAddress.id.desc())
        .all()
    )


@router.post("/api/auth/addresses", response_model=AddressOut, status_code=status.HTTP_201_CREATED)
def create_address(
    payload: AddressCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    has_any = db.query(CustomerAddress).filter(CustomerAddress.user_id == current_user.id).count() > 0
    is_default = payload.is_default or not has_any
    if is_default:
        db.query(CustomerAddress).filter(CustomerAddress.user_id == current_user.id).update(
            {"is_default": False}
        )

    addr = CustomerAddress(
        user_id=current_user.id,
        label=payload.label.strip(),
        recipient_name=payload.recipient_name.strip(),
        phone=payload.phone.strip(),
        address_line1=payload.address_line1.strip(),
        address_line2=payload.address_line2.strip(),
        landmark=payload.landmark.strip(),
        city=payload.city.strip(),
        state=payload.state.strip(),
        postal_code=payload.postal_code.strip(),
        delivery_instructions=payload.delivery_instructions.strip(),
        is_default=is_default,
    )
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return addr


@router.put("/api/auth/addresses/{address_id}", response_model=AddressOut)
def update_address(
    address_id: int,
    payload: AddressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.id == address_id, CustomerAddress.user_id == current_user.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Address not found.")

    data = payload.model_dump(exclude_unset=True)
    if data.get("is_default"):
        db.query(CustomerAddress).filter(CustomerAddress.user_id == current_user.id).update(
            {"is_default": False}
        )
    for k, v in data.items():
        setattr(addr, k, v.strip() if isinstance(v, str) else v)

    db.commit()
    db.refresh(addr)
    return addr


@router.delete("/api/auth/addresses/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_address(
    address_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.id == address_id, CustomerAddress.user_id == current_user.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Address not found.")
    db.delete(addr)
    db.commit()
    return None


@router.post("/api/admin/auth/login", response_model=TokenResponse)
def login_admin(payload: UserLogin, db: Session = Depends(get_db)):
    admin = db.query(AdminUser).filter(AdminUser.email == payload.email.lower().strip()).first()
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials.",
        )
    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin account is disabled.",
        )

    token = create_access_token(subject=str(admin.id), role="admin", extra={"email": admin.email})
    return TokenResponse(access_token=token, role="admin", user=AdminOut.model_validate(admin))


@router.get("/api/admin/auth/me", response_model=AdminOut)
def get_admin_me(current_admin: AdminUser = Depends(get_current_admin)):
    return current_admin


@router.post("/api/admin/auth/change-password")
def change_admin_password(
    payload: AdminPasswordChange,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    if payload.new_password == "Admin@12345":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Default password Admin@12345 cannot be used as the new password.",
        )
    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from the current password.",
        )
    current_admin.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"detail": "Admin password updated successfully."}
