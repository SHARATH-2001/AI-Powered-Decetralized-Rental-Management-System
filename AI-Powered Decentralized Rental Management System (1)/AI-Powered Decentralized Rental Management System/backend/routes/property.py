"""
routes/property.py — Property management routes for ResiRent.
Landlords create/manage listings; tenants browse available properties.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

import models
import schemas
from database import get_db
from auth import get_current_user, require_landlord

router = APIRouter(prefix="/property", tags=["Properties"])


@router.post("", response_model=schemas.PropertyOut, status_code=status.HTTP_201_CREATED)
def create_property(
    prop_data: schemas.PropertyCreate,
    current_user: models.User = Depends(require_landlord),
    db: Session = Depends(get_db)
):
    """
    Landlord creates a new property listing.
    Requires landlord role.
    """
    new_prop = models.Property(
        title=prop_data.title,
        description=prop_data.description,
        location=prop_data.location,
        rent=prop_data.rent,
        bedrooms=prop_data.bedrooms,
        owner_id=current_user.id,
    )
    db.add(new_prop)
    db.commit()
    db.refresh(new_prop)
    return schemas.PropertyOut.model_validate(new_prop)


@router.get("", response_model=List[schemas.PropertyOut])
def list_properties(
    skip: int = 0,
    limit: int = 50,
    available_only: bool = True,
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user)
):
    """
    List all properties. Tenants see only available ones by default.
    Supports pagination via skip/limit.
    """
    query = db.query(models.Property)
    if available_only:
        query = query.filter(models.Property.is_available == True)
    properties = query.offset(skip).limit(limit).all()
    return [schemas.PropertyOut.model_validate(p) for p in properties]


@router.get("/mine", response_model=List[schemas.PropertyOut])
def my_properties(
    current_user: models.User = Depends(require_landlord),
    db: Session = Depends(get_db)
):
    """Return all properties owned by the authenticated landlord."""
    props = db.query(models.Property).filter(
        models.Property.owner_id == current_user.id
    ).all()
    return [schemas.PropertyOut.model_validate(p) for p in props]


@router.get("/{property_id}", response_model=schemas.PropertyOut)
def get_property(
    property_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user)
):
    """Fetch a single property by ID."""
    prop = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return schemas.PropertyOut.model_validate(prop)


@router.put("/{property_id}/toggle", response_model=schemas.PropertyOut)
def toggle_availability(
    property_id: int,
    current_user: models.User = Depends(require_landlord),
    db: Session = Depends(get_db)
):
    """Toggle a property's availability status. Only the owner can do this."""
    prop = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    if prop.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="You don't own this property")

    prop.is_available = not prop.is_available
    db.commit()
    db.refresh(prop)
    return schemas.PropertyOut.model_validate(prop)


@router.delete("/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_property(
    property_id: int,
    current_user: models.User = Depends(require_landlord),
    db: Session = Depends(get_db)
):
    """Delete a property listing. Only the owner can delete."""
    prop = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    if prop.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="You don't own this property")

    db.delete(prop)
    db.commit()
