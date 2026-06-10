"""
schemas.py — Pydantic v2 schemas for request/response validation in ResiRent.
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from enum import Enum
from datetime import datetime


# ─────────────────────────────────────────────
# Enums
# ─────────────────────────────────────────────

class UserRole(str, Enum):
    tenant = "tenant"
    landlord = "landlord"


class RentalStatus(str, Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    active = "active"
    terminated = "terminated"


# ─────────────────────────────────────────────
# Auth Schemas
# ─────────────────────────────────────────────

class UserRegister(BaseModel):
    """Schema for new user registration."""
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6)
    role: UserRole = UserRole.tenant
    wallet_address: Optional[str] = None


class UserLogin(BaseModel):
    """Schema for user login credentials."""
    email: EmailStr
    password: str


class UserOut(BaseModel):
    """Public-safe user response — excludes password."""
    id: int
    name: str
    email: str
    role: UserRole
    wallet_address: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    """JWT token response."""
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ─────────────────────────────────────────────
# Property Schemas
# ─────────────────────────────────────────────

class PropertyCreate(BaseModel):
    """Schema for creating a new property listing."""
    title: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    location: str = Field(..., min_length=3)
    rent: float = Field(..., gt=0)
    bedrooms: int = Field(default=1, ge=1)


class PropertyOut(BaseModel):
    """Property response with owner info."""
    id: int
    title: str
    description: Optional[str]
    location: str
    rent: float
    bedrooms: int
    is_available: bool
    owner_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


# ─────────────────────────────────────────────
# Rental Schemas
# ─────────────────────────────────────────────

class RentalApply(BaseModel):
    """
    Tenant sends this when applying for a rental.
    Includes financial data used for AI scoring.
    """
    property_id: int
    income: float = Field(..., gt=0, description="Monthly income in USD")
    credit_score: int = Field(..., ge=300, le=850, description="Credit score 300–850")
    rental_history_years: int = Field(..., ge=0, description="Years of rental history")
    duration_months: int = Field(default=12, ge=1, le=60)


class RentalApprove(BaseModel):
    """Landlord sends this to approve/reject a rental application."""
    rental_id: int
    approve: bool  # True = approve, False = reject
    contract_address: Optional[str] = None  # Blockchain contract address after deployment


class RentalPayment(BaseModel):
    """Record rent payment after on-chain transaction."""
    rental_id: int
    tx_hash: str  # Ethereum transaction hash


class RentalOut(BaseModel):
    """Full rental response including AI score and status."""
    id: int
    tenant_id: int
    property_id: int
    status: RentalStatus
    income: Optional[float]
    credit_score: Optional[int]
    rental_history_years: Optional[int]
    ai_score: Optional[float]
    ai_recommendation: Optional[str]
    contract_address: Optional[str]
    rent_paid: bool
    duration_months: int
    rent: float
    created_at: datetime

    model_config = {"from_attributes": True}


# ─────────────────────────────────────────────
# AI Score Schema
# ─────────────────────────────────────────────

class AIScoreInput(BaseModel):
    """Input schema for standalone AI score endpoint."""
    income: float
    credit_score: int
    rental_history_years: int


class AIScoreOutput(BaseModel):
    """Output schema with score and recommendation."""
    score: float
    recommendation: str  # "Approved" | "Risky" | "Reject"
    details: dict
