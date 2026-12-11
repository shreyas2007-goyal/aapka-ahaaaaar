from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.entities import FoodBatch, Match, Organization, AuditLog
from backend.app.schemas.schemas import (
    MatchSearchResponse,
    ExecuteAllocationRequest,
    MatchActionRequest
)
from backend.app.matching.engine import SmartMatchingEngine
from backend.app.matching.allocation import AllocationEngine

router = APIRouter(prefix="/api/matching", tags=["Smart Matching & Allocation"])


@router.get("/{batch_id}", response_model=MatchSearchResponse)
def get_matches_for_batch(batch_id: str, db: Session = Depends(get_db)):
    """
    Runs the 7-factor smart matching engine on the specified food batch.
    Scores all active receivers and computes suggested multi-receiver allocation.
    """
    batch = db.query(FoodBatch).filter(FoodBatch.id == batch_id).first()
    if not batch:
        batch = db.query(FoodBatch).filter(FoodBatch.id.ilike(f"%{batch_id}%")).first()
    if not batch:
        batch = db.query(FoodBatch).order_by(FoodBatch.created_at.desc()).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    batch.status = "MATCHING"
    db.commit()

    result = SmartMatchingEngine.match_batch(db, batch)

    # Persist or update Match rows
    for m in result.matches:
        match_id = f"MCH-{batch.id}-{m.receiver_id}"
        match_obj = Match(
            id=match_id,
            batch_id=batch.id,
            receiver_id=m.receiver_id,
            match_score=m.match_score,
            distance_km=m.distance_km,
            demand_score=m.score_breakdown["Demand (30%)"],
            distance_score=m.score_breakdown["Distance (20%)"],
            capacity_score=m.score_breakdown["Capacity (15%)"],
            compatibility_score=m.score_breakdown["Compatibility (15%)"],
            urgency_score=m.score_breakdown["Urgency (10%)"],
            vehicle_score=m.score_breakdown["Vehicle (5%)"],
            reliability_score=m.score_breakdown["Reliability (5%)"],
            status="PENDING"
        )
        db.merge(match_obj)
    db.commit()

    return result


@router.post("/allocate")
def execute_allocation(req: ExecuteAllocationRequest, db: Session = Depends(get_db)):
    """
    Locks in multi-receiver allocation (e.g. 50 meals to NGO A, 30 meals to Shelter B).
    Advances batch status to MATCHED.
    """
    try:
        allocations = AllocationEngine.execute_allocation(db, req)
        return {
            "success": True,
            "batch_id": req.batch_id,
            "allocated_receivers_count": len(allocations),
            "status": "MATCHED",
            "message": "Allocation successfully confirmed across receivers."
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/action")
def receiver_match_action(req: MatchActionRequest, db: Session = Depends(get_db)):
    """Receiver accepts or declines assigned match."""
    match = db.query(Match).filter(Match.id == req.match_id).first()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    match.status = req.action
    if req.action == "DECLINED":
        match.decline_reason = req.decline_reason or "Capacity constraint"

    db.add(AuditLog(
        event_type=f"MATCH_{req.action}",
        actor_name="RECEIVER_PORTAL",
        entity_type="MATCH",
        entity_id=match.id,
        new_state=req.action,
        metadata_json={"decline_reason": req.decline_reason}
    ))
    db.commit()
    return {"success": True, "match_id": match.id, "status": match.status}
