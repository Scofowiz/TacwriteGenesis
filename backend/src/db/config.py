"""Database configuration and session management.

Uses SQLAlchemy async for database operations with PostgreSQL.
Configuration follows the Drizzle ORM patterns adapted for Python.
"""

import os
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from sqlalchemy import MetaData
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.pool import NullPool

# Database URL from environment
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://tacwrite:tacwrite_dev@localhost:5432/tacwrite",
)

# Pool configuration
DATABASE_POOL_SIZE = int(os.getenv("DATABASE_POOL_SIZE", "10"))
DATABASE_MAX_OVERFLOW = int(os.getenv("DATABASE_MAX_OVERFLOW", "5"))

# Naming convention for constraints (Alembic-friendly)
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}

# Metadata with naming convention
metadata = MetaData(naming_convention=NAMING_CONVENTION)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy models."""

    metadata = metadata


def create_engine(url: str | None = None, pool_size: int | None = None) -> AsyncEngine:
    """Create an async database engine.

    Args:
        url: Database URL. Defaults to DATABASE_URL env var.
        pool_size: Connection pool size. Use 0 for NullPool (testing).

    Returns:
        AsyncEngine instance.
    """
    db_url = url or DATABASE_URL
    size = pool_size if pool_size is not None else DATABASE_POOL_SIZE

    # Use NullPool for testing (size=0)
    if size == 0:
        return create_async_engine(
            db_url,
            poolclass=NullPool,
            echo=os.getenv("DEBUG", "false").lower() == "true",
        )

    return create_async_engine(
        db_url,
        pool_size=size,
        max_overflow=DATABASE_MAX_OVERFLOW,
        pool_pre_ping=True,  # Check connection health
        echo=os.getenv("DEBUG", "false").lower() == "true",
    )


# Default engine (lazy initialization)
_engine: AsyncEngine | None = None


def get_engine() -> AsyncEngine:
    """Get or create the default database engine."""
    global _engine
    if _engine is None:
        _engine = create_engine()
    return _engine


# Session factory
def create_session_factory(engine: AsyncEngine | None = None) -> async_sessionmaker[AsyncSession]:
    """Create an async session factory.

    Args:
        engine: AsyncEngine to use. Defaults to the global engine.

    Returns:
        Session factory configured for async operations.
    """
    return async_sessionmaker(
        bind=engine or get_engine(),
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )


# Default session factory
_session_factory: async_sessionmaker[AsyncSession] | None = None


def get_session_factory() -> async_sessionmaker[AsyncSession]:
    """Get or create the default session factory."""
    global _session_factory
    if _session_factory is None:
        _session_factory = create_session_factory()
    return _session_factory


@asynccontextmanager
async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """Async context manager for database sessions.

    Usage:
        async with get_session() as session:
            result = await session.execute(query)

    Yields:
        AsyncSession instance with automatic commit/rollback.
    """
    factory = get_session_factory()
    async with factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def init_db() -> None:
    """Initialize database tables.

    Creates all tables defined in models. Use this for development/testing.
    For production, use Alembic migrations.
    """
    engine = get_engine()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def drop_db() -> None:
    """Drop all database tables.

    WARNING: This destroys all data. Use only for testing.
    """
    engine = get_engine()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


async def close_db() -> None:
    """Close database connections.

    Call this during application shutdown.
    """
    global _engine, _session_factory
    if _engine is not None:
        await _engine.dispose()
        _engine = None
        _session_factory = None
