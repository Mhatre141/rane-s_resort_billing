import logging
from typing import Generator
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings

logger = logging.getLogger(__name__)

# Determine connection arguments based on environment and database provider
connect_args = {}
if settings.sync_database_url.startswith("postgresql"):
    # If connecting to hosted PostgreSQL (Render / Neon / Supabase) and sslmode is not explicitly specified,
    # use 'prefer' so it negotiates SSL if available without breaking internal service networks
    if "sslmode" not in settings.sync_database_url and "localhost" not in settings.sync_database_url and "127.0.0.1" not in settings.sync_database_url:
        connect_args["sslmode"] = "prefer"
    engine = create_engine(
        settings.sync_database_url,
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20,
        connect_args=connect_args,
    )
elif settings.sync_database_url.startswith("sqlite"):
    connect_args["check_same_thread"] = False
    engine = create_engine(
        settings.sync_database_url,
        connect_args=connect_args,
    )
else:
    engine = create_engine(settings.sync_database_url)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """Dependency that provides an active database session and ensures cleanup."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_connection() -> dict:
    """Helper to verify database connectivity status."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "connected", "database": "postgresql"}
    except Exception as e:
        logger.warning(f"Database connection check returned: {str(e)}")
        return {"status": "unreachable", "detail": str(e)}

