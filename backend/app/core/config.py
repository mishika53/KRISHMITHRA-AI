"""Application configuration loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent
PROJECT_ROOT = BASE_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(PROJECT_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "KrishiMitra AI"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api"

    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Primary MySQL connection string (override via .env)
    DATABASE_URL: str = "mysql+pymysql://krishimitra:krishimitra_pass@localhost:3306/krishimitra_db"

    JWT_SECRET_KEY: str = "dev-only-change-this-secret-key-before-production-deployment"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    MAX_IMAGE_SIZE_MB: int = 5
    UPLOAD_DIR: str = str(BASE_DIR / "uploads")
    RATE_LIMIT_REQUESTS_PER_MINUTE: int = 60

    ML_MODEL_PATH: str = str(PROJECT_ROOT / "ml" / "models" / "krishimitra_crop_disease.onnx")
    ML_LABELS_PATH: str = str(PROJECT_ROOT / "ml" / "models" / "class_labels.json")
    ML_CONFIDENCE_THRESHOLD: float = 0.65

    LLM_PROVIDER: str = "grounded_fallback"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    LLM_BASE_URL: str = "https://api.openai.com/v1"
    LLM_TIMEOUT_SECONDS: int = 20

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def max_image_size_bytes(self) -> int:
        return self.MAX_IMAGE_SIZE_MB * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
