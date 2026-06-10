"""
database.py — SQLAlchemy engine and session factory for ResiRent backend.
Uses SQLite for local development. Swap DATABASE_URL in .env for PostgreSQL in production.
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./resirent.db")

# SQLite requires connect_args for thread safety in FastAPI
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)

# Each request gets its own session via SessionLocal
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# All ORM models will inherit from Base
Base = declarative_base()


def get_db():
    """
    Dependency injected into route functions.
    Yields a database session and ensures it closes after each request.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
