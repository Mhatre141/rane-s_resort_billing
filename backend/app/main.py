import logging
import os
import uvicorn
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from app.core.config import settings
from app.api.routes.health import router as health_router
from app.api.routes import api_router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application Lifespan:
    Executes on startup and shutdown.
    Automatically checks and seeds initial administrator if ADMIN_USERNAME and
    ADMIN_PASSWORD environment variables are supplied (ideal for zero-touch cloud deployments on Render).
    """
    admin_user = os.environ.get("ADMIN_USERNAME")
    admin_pass = os.environ.get("ADMIN_PASSWORD")
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@ranesresort.com")
    if admin_user and admin_pass:
        try:
            from app.database.session import SessionLocal
            from app.services.auth_service import auth_service
            with SessionLocal() as db:
                existing = auth_service.get_by_username_or_email(db, admin_user, admin_email)
                if not existing:
                    auth_service.create_admin(db, admin_user, admin_email, admin_pass)
                    logger.info(f"Initialized administrator account '{admin_user}' from environment variables")
        except Exception as e:
            logger.warning(f"Admin auto-initialization skipped: {e}")
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Room-Based Billing & Invoice Management System for Rane's Resort",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Safe database operational error handler
# Prevents leaking database credentials or server connection strings on database errors
@app.exception_handler(OperationalError)
async def db_operational_exception_handler(request: Request, exc: OperationalError):
    logger.error(f"Database operational error on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": "Database connection error. Service is temporarily unavailable."},
    )

@app.exception_handler(SQLAlchemyError)
async def db_general_exception_handler(request: Request, exc: SQLAlchemyError):
    logger.error(f"Database error on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred while processing the request."},
    )

# CORS Configuration
# Supports local Vite frontend and production Vercel frontend domains
cors_origins = list(settings.CORS_ORIGINS) if isinstance(settings.CORS_ORIGINS, list) else [settings.CORS_ORIGINS]
if settings.FRONTEND_URL and settings.FRONTEND_URL not in cors_origins:
    cors_origins.append(settings.FRONTEND_URL)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=r"https://.*\.vercel\.app",  # Automatically permit Vercel deployment & preview URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Root-level health check endpoint for Render health monitoring
app.include_router(health_router)

# Versioned API Router
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/", tags=["Root"])
def root():
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "online",
        "health_check": "/health",
        "docs": "/docs",
        "frontend_target": settings.FRONTEND_URL,
    }


if __name__ == "__main__":
    # Ensure compatibility with Render dynamic $PORT
    port = int(os.environ.get("PORT", settings.PORT))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=(settings.APP_ENV == "development"))

