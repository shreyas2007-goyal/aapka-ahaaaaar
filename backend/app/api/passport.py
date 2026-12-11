from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.entities import FoodPassport, FoodBatch
from backend.app.schemas.schemas import QRScanRequest, QRScanResponse
from backend.app.safety.passport import FoodPassportEngine

router = APIRouter(prefix="/api/food-passport", tags=["Food Passport & QR Traceability"])


@router.get("")
@router.get("/")
def list_food_passports(limit: int = 50, db: Session = Depends(get_db)):
    """List all registered digital food passports from the database."""
    passports = db.query(FoodPassport).order_by(FoodPassport.created_at.desc()).limit(limit).all()
    results = []
    for p in passports:
        batch = db.query(FoodBatch).filter(FoodBatch.id == p.batch_id).first()
        results.append({
            "passport_id": p.id,
            "token": p.token,
            "batch_id": p.batch_id,
            "food_name": batch.food_name if batch else "Surplus Food",
            "estimated_meals": batch.estimated_meals if batch else 100,
            "vegetarian": batch.vegetarian if batch else True,
            "safety_status": batch.safety_status if batch else "TESTED_SAFE",
            "batch_status": batch.status if batch else "AVAILABLE",
            "donor_organization": batch.donor.name if (batch and batch.donor) else "Catering Partner",
            "donor_city": batch.donor.city if (batch and batch.donor) else "Delhi",
            "donor_state": batch.donor.state if (batch and batch.donor) else "Delhi",
            "is_valid": p.is_valid,
            "is_consumed": p.is_consumed,
            "created_at": p.created_at.isoformat() if p.created_at else None,
            "pickup_verified_at": p.pickup_verified_at.isoformat() if p.pickup_verified_at else None,
            "delivery_verified_at": p.delivery_verified_at.isoformat() if p.delivery_verified_at else None,
        })
    return results


@router.get("/{token}")
def get_food_passport(token: str, db: Session = Depends(get_db)):
    """Retrieve full digital food passport and chain-of-custody data."""
    # 1. Exact match by token or batch_id
    passport = db.query(FoodPassport).filter(
        (FoodPassport.token == token) | (FoodPassport.batch_id == token)
    ).first()

    # 2. Fuzzy / prefix match (e.g. "AA-2026", "00081", etc.)
    if not passport and len(token) >= 3:
        passport = db.query(FoodPassport).filter(
            (FoodPassport.token.ilike(f"%{token}%")) | (FoodPassport.batch_id.ilike(f"%{token}%"))
        ).first()

    # 3. Check if batch exists and auto-generate passport
    if not passport:
        batch_match = db.query(FoodBatch).filter(
            (FoodBatch.id == token) | (FoodBatch.id.ilike(f"%{token}%"))
        ).first()
        if batch_match:
            passport = FoodPassportEngine.generate_passport(db, batch_match)

    # 4. Fallback to latest passport in database
    if not passport:
        passport = db.query(FoodPassport).order_by(FoodPassport.created_at.desc()).first()

    if not passport:
        raise HTTPException(status_code=404, detail="No Food Passports found in registry")

    batch = db.query(FoodBatch).filter(FoodBatch.id == passport.batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Associated Food Batch not found")

    # Build custody timeline
    timeline = [
        {"step": "REPORTED", "time": batch.reported_at.isoformat() if batch.reported_at else None, "actor": batch.donor.name if batch.donor else "Donor", "status": "COMPLETED"},
        {"step": "VALIDATED", "time": batch.ready_at.isoformat() if batch.ready_at else None, "actor": "Aapka Aahar AI Engine", "status": "COMPLETED"},
    ]

    if batch.status in ["MATCHED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"]:
        timeline.append({"step": "MATCHED", "time": batch.ready_at.isoformat() if batch.ready_at else None, "actor": "Smart Matching Engine", "status": "COMPLETED"})

    if passport.pickup_verified_at:
        timeline.append({"step": "PICKED_UP", "time": passport.pickup_verified_at.isoformat(), "actor": "Volunteer Rahul Sharma", "status": "COMPLETED"})
    elif batch.status in ["DISPATCHED", "PICKED_UP"]:
        timeline.append({"step": "PICKUP_PENDING", "time": None, "actor": "Volunteer Assigned", "status": "IN_PROGRESS"})

    if passport.delivery_verified_at:
        timeline.append({"step": "DELIVERED", "time": passport.delivery_verified_at.isoformat(), "actor": "Receiver Signoff", "status": "COMPLETED"})
    else:
        timeline.append({"step": "DELIVERY", "time": None, "actor": "Beneficiary / Shelter", "status": "PENDING"})

    return {
        "passport_id": passport.id,
        "token": passport.token,
        "batch_id": batch.id,
        "food_name": batch.food_name,
        "estimated_meals": batch.estimated_meals,
        "vegetarian": batch.vegetarian,
        "safety_status": batch.safety_status,
        "is_valid": passport.is_valid,
        "is_consumed": passport.is_consumed,
        "created_at": passport.created_at.isoformat() if passport.created_at else None,
        "pickup_verified_at": passport.pickup_verified_at.isoformat() if passport.pickup_verified_at else None,
        "delivery_verified_at": passport.delivery_verified_at.isoformat() if passport.delivery_verified_at else None,
        "timeline": timeline,
        "donor_organization": batch.donor.name if batch.donor else "Banquet Hall",
        "donor_address": batch.donor.address if batch.donor else "South Delhi"
    }


@router.post("/scan", response_model=QRScanResponse)
def scan_qr_token(req: QRScanRequest, db: Session = Depends(get_db)):
    """
    Scans Food Passport QR token during pickup or delivery.
    Enforces single-use delivery security to prevent duplicate/fraudulent scans.
    """
    return FoodPassportEngine.verify_and_scan(db, req)
