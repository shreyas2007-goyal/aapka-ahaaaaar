from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.entities import Organization, ReceiverDemand, Match, Allocation, FoodBatch

router = APIRouter(prefix="/api/receivers", tags=["Receiver / NGO Network"])


class UpdateDemandRequest(BaseModel):
    demand_meals: int
    capacity_meals: int
    vegetarian_only: bool = True
    has_vehicle: bool = False
    is_active: bool = True


class ReceiverDetailResponse(BaseModel):
    id: str
    name: str
    type: str
    verified: bool
    address: str
    latitude: float
    longitude: float
    capacity_meals: int
    demand_meals: int
    vegetarian_only: bool
    has_vehicle: bool
    reliability_score: float
    is_active: bool


@router.get("", response_model=List[ReceiverDetailResponse])
def list_receivers(db: Session = Depends(get_db)):
    """List all registered receivers and charitable shelters."""
    receivers = db.query(Organization).filter(
        Organization.type.in_(["RECEIVER_NGO", "RECEIVER_SHELTER", "RECEIVER_KITCHEN"])
    ).all()

    results = []
    for r in receivers:
        demand = db.query(ReceiverDemand).filter(ReceiverDemand.receiver_id == r.id).first()
        results.append(
            ReceiverDetailResponse(
                id=r.id,
                name=r.name,
                type=r.type,
                verified=r.verified,
                address=r.address,
                latitude=r.latitude,
                longitude=r.longitude,
                capacity_meals=demand.capacity_meals if demand else r.capacity_meals,
                demand_meals=demand.demand_meals if demand else 0,
                vegetarian_only=demand.vegetarian_only if demand else True,
                has_vehicle=demand.has_vehicle if demand else False,
                reliability_score=r.reliability_score,
                is_active=demand.is_active if demand else True
            )
        )
    return results


@router.get("/{receiver_id}", response_model=ReceiverDetailResponse)
def get_receiver(receiver_id: str, db: Session = Depends(get_db)):
    """Get single receiver details and active demand."""
    r = db.query(Organization).filter(Organization.id == receiver_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Receiver organization not found")

    demand = db.query(ReceiverDemand).filter(ReceiverDemand.receiver_id == r.id).first()
    return ReceiverDetailResponse(
        id=r.id,
        name=r.name,
        type=r.type,
        verified=r.verified,
        address=r.address,
        latitude=r.latitude,
        longitude=r.longitude,
        capacity_meals=demand.capacity_meals if demand else r.capacity_meals,
        demand_meals=demand.demand_meals if demand else 0,
        vegetarian_only=demand.vegetarian_only if demand else True,
        has_vehicle=demand.has_vehicle if demand else False,
        reliability_score=r.reliability_score,
        is_active=demand.is_active if demand else True
    )


@router.put("/{receiver_id}/demand")
def update_demand(receiver_id: str, req: UpdateDemandRequest, db: Session = Depends(get_db)):
    """Update live meal demand, capacity, and dietary preferences for a receiver."""
    r = db.query(Organization).filter(Organization.id == receiver_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Receiver not found")

    demand = db.query(ReceiverDemand).filter(ReceiverDemand.receiver_id == receiver_id).first()
    if not demand:
        demand = ReceiverDemand(
            id=f"dem-{receiver_id[-4:]}",
            receiver_id=receiver_id,
            demand_meals=req.demand_meals,
            capacity_meals=req.capacity_meals,
            vegetarian_only=req.vegetarian_only,
            has_vehicle=req.has_vehicle,
            is_active=req.is_active
        )
        db.add(demand)
    else:
        demand.demand_meals = req.demand_meals
        demand.capacity_meals = req.capacity_meals
        demand.vegetarian_only = req.vegetarian_only
        demand.has_vehicle = req.has_vehicle
        demand.is_active = req.is_active

    r.capacity_meals = req.capacity_meals
    db.commit()
    return {
        "success": True,
        "receiver_id": receiver_id,
        "demand_meals": demand.demand_meals,
        "capacity_meals": demand.capacity_meals,
        "vegetarian_only": demand.vegetarian_only,
        "message": "Receiver demand profile updated successfully."
    }


@router.get("/{receiver_id}/inbound")
def get_inbound_rescues(receiver_id: str, db: Session = Depends(get_db)):
    """List inbound rescues allocated to this receiver."""
    allocs = db.query(Allocation).filter(Allocation.receiver_id == receiver_id).all()
    inbound_items = []
    for a in allocs:
        batch = db.query(FoodBatch).filter(FoodBatch.id == a.batch_id).first()
        if batch:
            inbound_items.append({
                "allocation_id": a.id,
                "batch_id": batch.id,
                "food_name": batch.food_name,
                "allocated_meals": a.allocated_meals,
                "batch_status": batch.status,
                "urgency": batch.urgency,
                "reported_at": batch.reported_at.isoformat()
            })
    return inbound_items
