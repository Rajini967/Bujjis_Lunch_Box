from pathlib import Path
import uuid

import cloudinary
import cloudinary.uploader
from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"


async def upload_food_image(file: UploadFile) -> str:
    """Upload image to Cloudinary if configured; otherwise save locally under /uploads."""
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload JPG, PNG, or WebP.",
        )

    contents = await file.read()
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image size must not exceed 5 MB.",
        )

    settings = get_settings()
    if settings.cloudinary_configured:
        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET,
            secure=True,
        )
        result = cloudinary.uploader.upload(
            contents,
            folder="bujis_lunch_box/menu",
            resource_type="image",
        )
        return result["secure_url"]

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    ext = Path(file.filename or "image.png").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".png"
    filename = f"{uuid.uuid4().hex}{ext}"
    target = UPLOAD_DIR / filename
    target.write_bytes(contents)
    return f"/uploads/{filename}"
