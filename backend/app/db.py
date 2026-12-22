"""Database setup.

Production target is PostgreSQL + pgvector on Supabase (set DATABASE_URL).
For a zero-setup local prototype it falls back to a SQLite file next to the backend.
"""
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DEFAULT_SQLITE = "sqlite:///" + os.path.join(os.path.dirname(os.path.dirname(__file__)), "studentpulse.db")
DATABASE_URL = os.getenv("DATABASE_URL") or DEFAULT_SQLITE

# Supabase gives "postgres://" / "postgresql://" URLs; use the psycopg 3 driver for them.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

IS_SQLITE = DATABASE_URL.startswith("sqlite")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if IS_SQLITE else {},
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def db_kind() -> str:
    return "sqlite (local)" if IS_SQLITE else "postgresql"
