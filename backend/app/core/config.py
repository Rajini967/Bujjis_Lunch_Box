from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    APP_NAME: str = "Buji's Lunch Box"
    APP_ENV: str = "development"
    SECRET_KEY: str = "dev-only-secret-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/bujis_lunch_box"

    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    INITIAL_ADMIN_EMAIL: str = "admin@bujislunchbox.com"
    INITIAL_ADMIN_PASSWORD: str = "Admin@12345"
    INITIAL_ADMIN_NAME: str = "Buji's Kitchen Admin"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.strip().lower() == "production"

    @property
    def cloudinary_configured(self) -> bool:
        return bool(
            self.CLOUDINARY_CLOUD_NAME
            and self.CLOUDINARY_API_KEY
            and self.CLOUDINARY_API_SECRET
        )

    def validate_production_settings(self) -> None:
        """Fail fast if unsafe development defaults or missing config remain active in production."""
        if not self.is_production:
            return
        weak_secrets = {
            "",
            "dev-only-secret-change-in-production",
            "bujis-lunch-box-dev-secret-key-change-in-prod-9f8e7d6c5b4a",
            "change-this-to-a-strong-64-char-random-secret-key-in-production",
            "secret",
            "changeme",
        }
        secret = self.SECRET_KEY.strip()
        if (
            secret in weak_secrets
            or len(secret) < 32
            or secret.startswith("<")
        ):
            raise RuntimeError(
                "Unsafe or missing SECRET_KEY for production. Provide a unique random SECRET_KEY (>= 32 chars)."
            )
        origins = self.cors_origin_list
        if not origins:
            raise RuntimeError(
                "CORS_ORIGINS must be configured with at least one allowed origin in production."
            )
        if "*" in origins:
            raise RuntimeError(
                "Wildcard CORS_ORIGINS ('*') is not allowed when allow_credentials=True in production."
            )
        db_url = self.DATABASE_URL.strip()
        if (
            not db_url
            or db_url.startswith("sqlite")
            or db_url == "postgresql+psycopg2://postgres:postgres@localhost:5432/bujis_lunch_box"
            or "<PROD_DB_HOST>" in db_url
        ):
            raise RuntimeError(
                "DATABASE_URL must point to your dedicated production PostgreSQL instance (not SQLite or dev default)."
            )


@lru_cache
def get_settings() -> Settings:
    return Settings()
