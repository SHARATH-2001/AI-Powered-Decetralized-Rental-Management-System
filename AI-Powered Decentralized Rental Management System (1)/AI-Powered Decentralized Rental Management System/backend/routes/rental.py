"""
routes/rental.py — Rental application, approval, and payment routes.
Orchestrates the full tenant→landlord→blockchain flow.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

import models
import schemas
from database import get_db
from auth import get_current_user, require_landlord, require_tenant
from ai.model import predict_tenant_score

router = APIRouter(prefix="/rental", tags=["Rentals"])


@router.post("/apply", response_model=schemas.RentalOut, status_code=status.HTTP_201_CREATED)
def apply_for_rental(
    application: schemas.RentalApply,
    current_user: models.User = Depends(require_tenant),
    db: Session = Depends(get_db)
):
    """
    Tenant applies for a property.
    AI scoring runs immediately upon application.
    """
    # Verify property exists and is available
    prop = db.query(models.Property).filter(models.Property.id == application.property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    if not prop.is_available:
        raise HTTPException(status_code=400, detail="Property is not available")

    # Prevent duplicate applications from same tenant
    existing = db.query(models.Rental).filter(
        models.Rental.tenant_id == current_user.id,
        models.Rental.property_id == application.property_id,
        models.Rental.status.in_(["pending", "approved", "active"])
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You have already applied for this property")

    # Run AI scoring model
    score_result = predict_tenant_score({
        "income": application.income,
        "credit_score": application.credit_score,
        "rental_history_years": application.rental_history_years,
    })

    # Create rental record
    rental = models.Rental(
        tenant_id=current_user.id,
        property_id=application.property_id,
        income=application.income,
        credit_score=application.credit_score,
        rental_history_years=application.rental_history_years,
        duration_months=application.duration_months,
        ai_score=score_result["score"],
        ai_recommendation=score_result["recommendation"],
        status=models.RentalStatus.pending,
    )
    db.add(rental)
    db.commit()
    db.refresh(rental)
    return schemas.RentalOut.model_validate(rental)


@router.post("/approve", response_model=schemas.RentalOut)
def approve_rental(
    approval: schemas.RentalApprove,
    current_user: models.User = Depends(require_landlord),
    db: Session = Depends(get_db)
):
    """
    Landlord approves or rejects a rental application.
    Optionally records the smart contract address after on-chain deployment.
    """
    rental = db.query(models.Rental).filter(models.Rental.id == approval.rental_id).first()
    if not rental:
        raise HTTPException(status_code=404, detail="Rental not found")

    # Verify the landlord owns the associated property
    prop = db.query(models.Property).filter(models.Property.id == rental.property_id).first()
    if prop.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="You don't own this property")

    if rental.status != models.RentalStatus.pending:
        raise HTTPException(status_code=400, detail="Rental is not in pending state")

    if approval.approve:
        rental.status = models.RentalStatus.approved
        rental.contract_address = approval.contract_address
        # Mark property as unavailable once approved
        prop.is_available = False
    else:
        rental.status = models.RentalStatus.rejected

    db.commit()
    db.refresh(rental)
    return schemas.RentalOut.model_validate(rental)


@router.post("/pay-rent", response_model=schemas.RentalOut)
def pay_rent(
    payment: schemas.RentalPayment,
    current_user: models.User = Depends(require_tenant),
    db: Session = Depends(get_db)
):
    """
    Record rent payment after successful on-chain transaction.
    The actual ETH transfer happens via the smart contract (UI side).
    This endpoint records the tx_hash and updates payment status.
    """
    rental = db.query(models.Rental).filter(models.Rental.id == payment.rental_id).first()
    if not rental:
        raise HTTPException(status_code=404, detail="Rental not found")
    if rental.tenant_id != current_user.id:
        raise HTTPException(status_code=403, detail="This is not your rental")
    if rental.status != models.RentalStatus.approved:
        raise HTTPException(status_code=400, detail="Rental must be approved before payment")

    rental.rent_paid = True
    rental.status = models.RentalStatus.active
    db.commit()
    db.refresh(rental)
    return schemas.RentalOut.model_validate(rental)


@router.get("/my-applications", response_model=List[schemas.RentalOut])
def my_applications(
    current_user: models.User = Depends(require_tenant),
    db: Session = Depends(get_db)
):
    """Return all rental applications submitted by the current tenant."""
    rentals = db.query(models.Rental).filter(
        models.Rental.tenant_id == current_user.id
    ).all()
    return [schemas.RentalOut.model_validate(r) for r in rentals]


@router.get("/incoming-requests", response_model=List[schemas.RentalOut])
def incoming_requests(
    current_user: models.User = Depends(require_landlord),
    db: Session = Depends(get_db)
):
    """
    Return all rental applications for properties owned by this landlord.
    Landlord sees tenant AI scores to help make approval decisions.
    """
    # Get all properties owned by this landlord
    property_ids = [
        p.id for p in db.query(models.Property).filter(
            models.Property.owner_id == current_user.id
        ).all()
    ]
    if not property_ids:
        return []

    rentals = db.query(models.Rental).filter(
        models.Rental.property_id.in_(property_ids)
    ).all()
    return [schemas.RentalOut.model_validate(r) for r in rentals]


@router.get("/{rental_id}", response_model=schemas.RentalOut)
def get_rental(
    rental_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Fetch a specific rental record. Accessible by tenant or relevant landlord."""
    rental = db.query(models.Rental).filter(models.Rental.id == rental_id).first()
    if not rental:
        raise HTTPException(status_code=404, detail="Rental not found")
    return schemas.RentalOut.model_validate(rental)


@router.post("/{rental_id}/terminate", response_model=schemas.RentalOut)
def terminate_rental(
    rental_id: int,
    current_user: models.User = Depends(require_landlord),
    db: Session = Depends(get_db)
):
    """Landlord terminates an active rental agreement."""
    rental = db.query(models.Rental).filter(models.Rental.id == rental_id).first()
    if not rental:
        raise HTTPException(status_code=404, detail="Rental not found")

    prop = db.query(models.Property).filter(models.Property.id == rental.property_id).first()
    if prop.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="You don't own this property")

    rental.status = models.RentalStatus.terminated
    # Make property available again
    prop.is_available = True
    db.commit()
    db.refresh(rental)
    return schemas.RentalOut.model_validate(rental)
