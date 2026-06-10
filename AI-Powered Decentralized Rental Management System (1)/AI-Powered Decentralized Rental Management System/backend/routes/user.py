"""
routes/user.py — Authentication routes for ResiRent.
Handles user registration and login with JWT.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(tags=["Authentication"])


@router.post("/register", response_model=schemas.Token, status_code=status.HTTP_201_CREATED)
def register(user_data: schemas.UserRegister, db: Session = Depends(get_db)):
    """
    Register a new user (tenant or landlord).
    Returns a JWT token immediately on success so the user is logged in.
    """
    # Check for duplicate email
    existing = db.query(models.User).filter(models.User.email == user_data.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Create user record with hashed password
    new_user = models.User(
        name=user_data.name,
        email=user_data.email,
        hashed_password=hash_password(user_data.password),
        role=user_data.role,
        wallet_address=user_data.wallet_address,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Issue JWT for the new user
    token = create_access_token({"sub": str(new_user.id), "role": new_user.role})
    return schemas.Token(
        access_token=token,
        user=schemas.UserOut.model_validate(new_user)
    )


@router.post("/login", response_model=schemas.Token)
def login(credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    """
    Authenticate user and return JWT token.
    """
    user = db.query(models.User).filter(models.User.email == credentials.email).first()

    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return schemas.Token(
        access_token=token,
        user=schemas.UserOut.model_validate(user)
    )


@router.get("/me", response_model=schemas.UserOut)
def get_me(current_user: models.User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return schemas.UserOut.model_validate(current_user)


@router.put("/me/wallet", response_model=schemas.UserOut)
def update_wallet(
    wallet_address: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update the current user's Ethereum wallet address."""
    current_user.wallet_address = wallet_address
    db.commit()
    db.refresh(current_user)
    return schemas.UserOut.model_validate(current_user)
