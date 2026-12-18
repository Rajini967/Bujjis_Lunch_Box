from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.routers import (
    admin,
    admin_operations,
    auth,
    cart_orders,
    catering,
    menu,
    payments,
    public,
    subscriptions,
)
from app.seed import seed_database

settings = get_settings()

UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def create_app(app_settings=settings) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        app_settings.validate_production_settings()
        # Create tables automatically in non-production environments; production uses Alembic migrations.
        if not app_settings.is_production:
            Base.metadata.create_all(bind=engine)
            db = SessionLocal()
            try:
                seed_database(db)
            finally:
                db.close()
        yield

    docs_disabled = app_settings.is_production
    application = FastAPI(
        title="Buji's Lunch Box API",
        description="Complete Food Business API for daily meals, subscriptions, catering, and Cash on Delivery (COD) orders.",
        version="1.0.0",
        lifespan=lifespan,
        docs_url=None if docs_disabled else "/docs",
        redoc_url=None if docs_disabled else "/redoc",
        openapi_url=None if docs_disabled else "/openapi.json",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Accept"],
    )

    application.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

    application.include_router(public.router)
    application.include_router(auth.router)
    application.include_router(menu.router)
    application.include_router(cart_orders.router)
    application.include_router(subscriptions.router)
    application.include_router(catering.router)
    application.include_router(payments.router)
    application.include_router(admin.router)
    application.include_router(admin_operations.router)

    @application.get("/api/health", tags=["Health"])
    def health_check():
        return {"status": "ok", "service": app_settings.APP_NAME}

    return application


app = create_app(settings)
