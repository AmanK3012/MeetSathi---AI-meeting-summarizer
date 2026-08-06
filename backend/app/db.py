import logging
import socket
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.config import config

logger = logging.getLogger(__name__)


class Base(DeclarativeBase):
    """Base class for all ORM models."""
    pass


def _get_database_url() -> str:
    url = config.DATABASE_URL
    if "postgresql" in url:
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(1.0)
            host = "127.0.0.1"
            port = 5432
            if "@" in url and ":" in url.split("@")[-1]:
                host_port = url.split("@")[-1].split("/")[0]
                if ":" in host_port:
                    h_str, p_str = host_port.split(":")
                    if h_str:
                        host = h_str
                    if p_str:
                        port = int(p_str)
                else:
                    host = host_port
            result = sock.connect_ex((host, port))
            sock.close()
            if result != 0:
                logger.warning(
                    f"PostgreSQL at {host}:{port} is unreachable. Falling back to local SQLite database (sqlite+aiosqlite:///./meetsaathi.db)."
                )
                url = "sqlite+aiosqlite:///./meetsaathi.db"
        except Exception as e:
            logger.warning(f"Could not connect to PostgreSQL. Falling back to local SQLite database: {e}")
            url = "sqlite+aiosqlite:///./meetsaathi.db"
    return url


database_url = _get_database_url()
engine_args: dict = {"echo": False, "future": True}

if "sqlite" in database_url:
    engine_args["connect_args"] = {"check_same_thread": False}
else:
    engine_args["pool_pre_ping"] = True

engine = create_async_engine(database_url, **engine_args)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency that yields an AsyncSession and ensures cleanup."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
