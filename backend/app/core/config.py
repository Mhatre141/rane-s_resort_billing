import os
from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Rane's Resort Billing System"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Environment
    APP_ENV: str = "development"
    DEBUG: bool = False
    PORT: int = int(os.environ.get("PORT", 8000))

    # Security & JWT Authentication
    JWT_SECRET_KEY: str = "development-secret-key-change-in-production-min32chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12  # 12 hours
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12      # Alias for backwards compatibility
    PASSWORD_HASH_ALGORITHM: str = "bcrypt"

    # Database
    # Render PostgreSQL provides URLs starting with 'postgres://', which SQLAlchemy 2.x
    # requires to be 'postgresql://' or 'postgresql+psycopg2://'.
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/ranes_resort"

    @property
    def sync_database_url(self) -> str:
        """Returns a normalized database URL compatible with SQLAlchemy 2.0+."""
        url = self.DATABASE_URL
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql://", 1)
        return url

    # CORS & Allowed Origins
    FRONTEND_URL: str = "http://localhost:5173"
    CORS_ORIGINS: Union[List[str], str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            return v
        return ["http://localhost:5173", "http://127.0.0.1:5173"]

    # External Object Storage (Cloudflare R2 / S3) - Ephemeral Disk Safety
    S3_ENDPOINT_URL: str = ""
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_BUCKET_NAME: str = ""
    S3_REGION_NAME: str = "auto"
    S3_PUBLIC_URL: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
