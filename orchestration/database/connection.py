"""Safe SQLAlchemy engine creation."""

from sqlalchemy import URL, Engine, create_engine

from orchestration.configuration.settings import DatabaseSettings
from orchestration.logger import logger


def create_database_engine(settings: DatabaseSettings) -> Engine:
    """Create a pooled PostgreSQL engine without rendering secrets into logs."""
    url = URL.create(
        "postgresql+psycopg",
        username=settings.user,
        password=settings.password.get_secret_value(),
        host=settings.host,
        port=settings.port,
        database=settings.database,
    )
    logger.info(
        "Creating PostgreSQL engine for {}:{}/{}", settings.host, settings.port, settings.database
    )
    return create_engine(url, pool_pre_ping=True)
