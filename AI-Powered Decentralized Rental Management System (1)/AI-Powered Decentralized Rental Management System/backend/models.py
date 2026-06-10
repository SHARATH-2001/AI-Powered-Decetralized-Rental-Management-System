"""
models.py — SQLAlchemy ORM models for ResiRent.
Defines User, Property, and Rental tables.
"""

from sqlalchemy import Column, Integer, String, Float, ForeignKey, Enum, DateTime, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from database import Base


class UserRole(str, enum.Enum):
    """Role enum to distinguish tenants from landlords."""
    tenant = "tenant"
    landlord = "landlord"


class RentalStatus(str, enum.Enum):
    """Status lifecycle of a rental application."""
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    active = "active"
    terminated = "terminated"


class User(Base):
    """
    User model — stores both tenants and landlords.
    Role determines which features are accessible.
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.tenant)
    wallet_address = Column(String(42), nullable=True)  # Ethereum wallet address
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    properties = relationship("Property", back_populates="owner")
    rental_applications = relationship("Rental", back_populates="tenant", foreign_keys="Rental.tenant_id")


class Property(Base):
    """
    Property model — listings created by landlords.
    """
    __tablename__ = "properties"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(String(1000), nullable=True)
    location = Column(String(300), nullable=False)
    rent = Column(Float, nullable=False)          # Monthly rent in ETH or USD
    bedrooms = Column(Integer, default=1)
    is_available = Column(Boolean, default=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    owner = relationship("User", back_populates="properties")
    rentals = relationship("Rental", back_populates="property")


class Rental(Base):
    """
    Rental model — tracks applications, AI scores, and contract state.
    """
    __tablename__ = "rentals"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    status = Column(Enum(RentalStatus), default=RentalStatus.pending)

    # AI scoring fields (provided by tenant at application time)
    income = Column(Float, nullable=True)
    credit_score = Column(Integer, nullable=True)
    rental_history_years = Column(Integer, nullable=True)
    ai_score = Column(Float, nullable=True)            # 0–100
    ai_recommendation = Column(String(20), nullable=True)  # Approved / Risky / Reject

    # Blockchain/contract state
    contract_address = Column(String(42), nullable=True)   # Deployed contract address
    rent_paid = Column(Boolean, default=False)
    duration_months = Column(Integer, default=12)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    tenant = relationship("User", back_populates="rental_applications", foreign_keys=[tenant_id])

    @property
    def rent(self):
        return self.property.rent if self.property else 0

    property = relationship("Property", back_populates="rentals")
