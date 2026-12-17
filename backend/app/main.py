"""KrishiMitra AI FastAPI application entrypoint."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from sqlalchemy.orm import Session

from app.api.routes import assistant, auth, dashboard, detection, diseases
from app.core.config import get_settings
from app.core.database import Base, _build_engine
from app.core.logging_config import setup_logging
from app.core.rate_limiter import RateLimiterMiddleware
from app.db.seed import seed_database

settings = get_settings()
setup_logging(debug=settings.DEBUG)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    upload_path = Path(settings.UPLOAD_DIR)
    upload_path.mkdir(parents=True, exist_ok=True)

    try:
        active_engine = _build_engine(get_settings().DATABASE_URL)
        Base.metadata.create_all(bind=active_engine)
        with Session(active_engine) as db:
            stats = seed_database(db)
            logger.info("Database ready and seeded: %s", stats)
    except Exception as exc:
        logger.warning("Startup DB initialization/seed skipped or failed: %s", exc)

    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        description="AI-Powered Crop Disease Detection & Multilingual Farming Assistant for Punjab Farmers",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RateLimiterMiddleware, requests_per_minute=settings.RATE_LIMIT_REQUESTS_PER_MINUTE)

    upload_path = Path(settings.UPLOAD_DIR)
    upload_path.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=str(upload_path)), name="uploads")

    prefix = settings.API_V1_PREFIX
    app.include_router(auth.router, prefix=prefix)
    app.include_router(detection.router, prefix=prefix)
    app.include_router(diseases.router, prefix=prefix)
    app.include_router(assistant.router, prefix=prefix)
    app.include_router(dashboard.router, prefix=prefix)

    @app.get("/health", tags=["Health"])
    def health_check():
        return {"status": "ok", "service": settings.APP_NAME}

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_: Request, exc: Exception):
        logger.exception("Unhandled server exception: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An unexpected internal server error occurred."},
        )

    return app


app = create_app()
