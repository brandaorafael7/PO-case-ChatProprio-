from collections.abc import AsyncGenerator
import logging
import socket

from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlmodel import SQLModel

from app.core.config import settings

logger = logging.getLogger("uvicorn.error")


def _is_postgres_reachable(host: str, port: int) -> bool:
    try:
        with socket.create_connection((host, port), timeout=0.35):
            return True
    except OSError:
        return False


def _create_default_engine() -> AsyncEngine:
    if settings.ENVIRONMENT == "production" and _is_postgres_reachable(
        settings.POSTGRES_HOST, settings.POSTGRES_PORT
    ):
        return create_async_engine(
            settings.DATABASE_URL,
            echo=False,
            future=True,
            pool_pre_ping=True,
        )
    return create_async_engine(
        settings.SQLITE_DATABASE_URL,
        echo=False,
        future=True,
    )


engine: AsyncEngine = _create_default_engine()

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def init_db() -> None:
    """Inicializa o banco de dados ChatProprio (SQLite local por padrão ou PostgreSQL)."""
    global engine, AsyncSessionLocal
    import app.models  # noqa: F401

    try:
        async with engine.begin() as conn:
            await conn.run_sync(SQLModel.metadata.create_all)
        logger.info("ChatProprio banco de dados inicializado (%s).", engine.dialect.name)
    except Exception as exc:
        logger.warning("Fallback para SQLite local ativado (%s).", exc)
        await engine.dispose()
        engine = create_async_engine(
            settings.SQLITE_DATABASE_URL,
            echo=False,
            future=True,
        )
        AsyncSessionLocal = async_sessionmaker(
            bind=engine,
            class_=AsyncSession,
            expire_on_commit=False,
            autoflush=False,
        )
        async with engine.begin() as conn:
            await conn.run_sync(SQLModel.metadata.create_all)


async def close_db() -> None:
    await engine.dispose()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
