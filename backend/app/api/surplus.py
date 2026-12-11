import datetime
import secrets
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from backend.app.database import get_db
from backend.app.models.entities import FoodBatch, FoodItem, Organization, AuditLog, IndianState, IndianCity
from backend.app.schemas.schemas import (
    FoodBatchResponse,
    SurplusConfirmRequest,
    QuickSurplusReportRequest
)
from backend.app.safety.passport import FoodPassportEngine
from backend.app.iot.simulator import IoTTemperatureEngine

router = APIRouter(prefix="/api/surplus", tags=["Surplus & Food Batches"])


def format_batch_response(batch: FoodBatch) -> FoodBatchResponse:
    now = datetime.datetime.utcnow()
    seconds_rem = int((batch.rescue_deadline - now).total_seconds()) if batch.rescue_deadline else 0
    donor_name = batch.donor.name if batch.donor else "Banquet Donor"

    return FoodBatchResponse(
        id=batch.id,
        donor_id=batch.donor_id,
        donor_name=donor_name,
        food_name=batch.food_name,
        food_category=batch.food_category,
        vegetarian=batch.vegetarian,
        estimated_meals=batch.estimated_meals,
        actual_meals=batch.actual_meals,
        reported_at=batch.reported_at,
        ready_at=batch.ready_at,
        rescue_deadline=batch.rescue_deadline,
        seconds_remaining=max(0, seconds_rem),
        status=batch.status,
        urgency=batch.urgency,
        qr_token=batch.qr_token,
        confidence_score=batch.confidence_score,
        safety_status=batch.safety_status,
        source_channel=batch.source_channel,
        created_at=batch.created_at
    )


@router.get("", response_model=List[FoodBatchResponse])
def list_batches(
    status: Optional[str] = None,
    city: Optional[str] = None,
    geo_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """List all food batches with live status, countdown seconds, and geographic filtering."""
    query = db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id)
    if status:
        query = query.filter(FoodBatch.status == status)

    if geo_id and geo_id != "all":
        if geo_id.startswith("state-"):
            state_code = geo_id.replace("state-", "").strip().upper()
            state_obj = db.query(IndianState).filter(
                or_(
                    IndianState.id == f"IN-{state_code}",
                    IndianState.code == state_code,
                    IndianState.name.ilike(state_code)
                )
            ).first()
            if state_obj:
                query = query.filter(or_(Organization.state.ilike(f"%{state_obj.name}%"), Organization.state.ilike(f"%{state_obj.code}%")))
            else:
                query = query.filter(Organization.state == "__NONE__")
        elif geo_id.startswith("city-"):
            c_slug = geo_id.replace("city-", "").strip().lower()
            c_obj = db.query(IndianCity).filter(or_(IndianCity.id == geo_id, IndianCity.name.ilike(f"%{c_slug}%"))).first()
            target = c_obj.name if c_obj else c_slug
            query = query.filter(Organization.city.ilike(f"%{target}%"))
        elif geo_id.startswith("loc-hdw-") or geo_id == "haldwani":
            query = query.filter(Organization.city.ilike("%haldwani%"))
        elif geo_id.startswith("loc-nnt-") or geo_id == "nainital":
            query = query.filter(Organization.city.ilike("%nainital%"))
        elif geo_id in ("delhi", "delhi-ncr") or "delhi" in geo_id:
            cities = ["New Delhi", "Delhi", "Gurugram", "Noida", "Ghaziabad", "Sonipat"]
            query = query.filter(Organization.city.in_(cities))
        elif city:
            query = query.filter(Organization.city.ilike(f"%{city}%"))
        else:
            query = query.filter(Organization.city == "__NONE__")
    elif city and city.lower() not in ("all", "all india"):
        query = query.filter(Organization.city.ilike(f"%{city}%"))

    batches = query.order_by(FoodBatch.created_at.desc()).all()
    return [format_batch_response(b) for b in batches]


@router.get("/{batch_id}", response_model=FoodBatchResponse)
def get_batch(batch_id: str, db: Session = Depends(get_db)):
    """Get single food batch detail including RescueClock seconds remaining."""
    batch = db.query(FoodBatch).filter(FoodBatch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return format_batch_response(batch)


@router.post("/confirm", response_model=FoodBatchResponse)
def confirm_ai_surplus(req: SurplusConfirmRequest, db: Session = Depends(get_db)):
    """
    Step 3 in Flagship workflow:
    Donor reviews AI extraction and clicks [CONFIRM].
    Creates FoodBatch, starts RescueClock, generates QR Passport, seeds IoT temperature monitor.
    """
    batch_num = db.query(FoodBatch).count() + 82
    batch_id = f"AA-2026-{batch_num:05d}"
    now = datetime.datetime.utcnow()
    deadline = now + datetime.timedelta(hours=2, minutes=30)

    donor_org = db.query(Organization).filter(Organization.id == req.donor_id).first()
    donor_id = donor_org.id if donor_org else "org-banquet-01"

    batch = FoodBatch(
        id=batch_id,
        donor_id=donor_id,
        event_id=req.event_id,
        food_name=req.food_name,
        food_category="COOKED_MEAL",
        vegetarian=req.vegetarian,
        estimated_meals=req.estimated_meals,
        reported_at=now,
        ready_at=now,
        rescue_deadline=deadline,
        status="REPORTED",
        urgency=req.urgency,
        source_channel=req.source_channel,
        input_text=req.input_text,
        confidence_score=0.94,
        safety_status="ELIGIBLE_FOR_RESCUE",
        safety_notes=req.safety_notes or "Freshly prepared banquet food."
    )
    db.add(batch)
    db.commit()

    # Add Food Items
    if req.food_items:
        for it in req.food_items:
            db.add(FoodItem(
                batch_id=batch.id,
                name=it.name,
                estimated_meals=it.estimated_meals,
                fullness_percentage=it.fullness_percentage or 100.0,
                is_veg=it.is_veg,
                confidence=it.confidence
            ))
    else:
        db.add(FoodItem(
            batch_id=batch.id,
            name=req.food_name,
            estimated_meals=req.estimated_meals,
            fullness_percentage=100.0,
            is_veg=req.vegetarian,
            confidence=0.94
        ))
    db.commit()

    # Generate QR Food Passport
    FoodPassportEngine.generate_passport(db, batch)

    # Seed Initial IoT Temperature Curve
    IoTTemperatureEngine.seed_simulated_readings(db, batch.id)

    # Audit Log
    db.add(AuditLog(
        event_type="SURPLUS_REPORTED",
        actor_name="DONOR_PORTAL",
        entity_type="FOOD_BATCH",
        entity_id=batch.id,
        new_state="REPORTED",
        metadata_json={
            "meals": req.estimated_meals,
            "channel": req.source_channel,
            "vegetarian": req.vegetarian
        }
    ))
    db.commit()

    return format_batch_response(batch)


@router.post("/quick", response_model=FoodBatchResponse)
def quick_report(req: QuickSurplusReportRequest, db: Session = Depends(get_db)):
    """Direct manual surplus report from donor."""
    batch_num = db.query(FoodBatch).count() + 82
    batch_id = f"AA-2026-{batch_num:05d}"
    now = datetime.datetime.utcnow()
    deadline = now + datetime.timedelta(hours=req.pickup_deadline_hours)

    batch = FoodBatch(
        id=batch_id,
        donor_id=req.donor_id,
        food_name=req.food_name,
        food_category="COOKED_MEAL",
        vegetarian=req.vegetarian,
        estimated_meals=req.quantity_meals,
        reported_at=now,
        ready_at=now,
        rescue_deadline=deadline,
        status="REPORTED",
        urgency="HIGH" if req.quantity_meals >= 75 else "NORMAL",
        source_channel="WEB_QUICK",
        confidence_score=1.0,  # Human entered
        safety_status="ELIGIBLE_FOR_RESCUE",
        safety_notes=req.safety_notes
    )
    db.add(batch)
    db.commit()

    db.add(FoodItem(
        batch_id=batch.id,
        name=req.food_name,
        estimated_meals=req.quantity_meals,
        fullness_percentage=100.0,
        is_veg=req.vegetarian,
        confidence=1.0
    ))
    db.commit()

    FoodPassportEngine.generate_passport(db, batch)
    IoTTemperatureEngine.seed_simulated_readings(db, batch.id)

    db.add(AuditLog(
        event_type="SURPLUS_REPORTED",
        actor_name="DONOR_DIRECT",
        entity_type="FOOD_BATCH",
        entity_id=batch.id,
        new_state="REPORTED",
        metadata_json={"meals": req.quantity_meals, "quick_report": True}
    ))
    db.commit()

    return format_batch_response(batch)


@router.patch("/{batch_id}/status", response_model=FoodBatchResponse)
def update_batch_status(batch_id: str, new_status: str, notes: Optional[str] = None, db: Session = Depends(get_db)):
    """Updates food batch state in the finite state machine."""
    batch = db.query(FoodBatch).filter(FoodBatch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    old_status = batch.status
    batch.status = new_status
    if notes:
        batch.safety_notes = notes

    db.add(AuditLog(
        event_type="STATUS_CHANGED",
        actor_name="OPERATIONS_CONTROLLER",
        entity_type="FOOD_BATCH",
        entity_id=batch.id,
        previous_state=old_status,
        new_state=new_status,
        metadata_json={"notes": notes}
    ))
    db.commit()
    return format_batch_response(batch)
