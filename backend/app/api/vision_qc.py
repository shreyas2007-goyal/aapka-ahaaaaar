import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.entities import FoodBatch, FoodItem, Organization
from backend.app.ai.cv_freshness import CVFreshnessEngine, CVFreshnessResult

router = APIRouter(prefix="/api/vision", tags=["Computer Vision Quality Assessment"])


class VisionInspectRequest(BaseModel):
    image_base64: Optional[str] = None
    sample_id: Optional[str] = None
    food_hint: Optional[str] = None


@router.post("/inspect", response_model=CVFreshnessResult)
def inspect_food_image(req: VisionInspectRequest, db: Session = Depends(get_db)):
    """
    Analyzes visual signatures of food trays or raw ingredients.
    Returns freshness score (0-100), 4-tier grade (A/B/C/D), spoilage indicators,
    and safe shelf-life window.
    """
    return CVFreshnessEngine.inspect_image(
        image_base64=req.image_base64,
        sample_id=req.sample_id,
        food_hint=req.food_hint,
        db=db
    )


@router.get("/database-items")
def list_database_inspection_items(db: Session = Depends(get_db)):
    """
    Returns real surplus food batches and dishes from the active database for optical inspection.
    Includes items from Delhi NCR universities, banquets, hotels, and Uttarakhand venues.
    """
    batches = db.query(FoodBatch).order_by(FoodBatch.created_at.desc()).limit(30).all()
    results = []
    now = datetime.datetime.utcnow()

    for b in batches:
        donor = db.query(Organization).filter(Organization.id == b.donor_id).first()
        items = db.query(FoodItem).filter(FoodItem.batch_id == b.id).all()
        item_names = [fi.name for fi in items] if items else [b.food_name]

        hours_since_prepared = (now - b.prepared_at).total_seconds() / 3600.0 if b.prepared_at else 1.5
        total_window = (b.rescue_deadline - b.prepared_at).total_seconds() / 3600.0 if (b.rescue_deadline and b.prepared_at) else 4.0
        remaining_ratio = max(0.0, min(1.0, 1.0 - (hours_since_prepared / max(total_window, 1.0))))
        freshness_score = int(50 + remaining_ratio * 46) if b.status != "DELIVERED" else 94

        if freshness_score >= 80:
            quality_grade = "GRADE_A"
            channel = "NGO_HUMAN"
        elif freshness_score >= 65:
            quality_grade = "GRADE_B"
            channel = "SECONDARY_BUYER"
        else:
            quality_grade = "GRADE_C"
            channel = "ANIMAL_FEED"

        results.append({
            "id": f"batch-{b.id}",
            "batch_id": b.id,
            "title": b.food_name,
            "category": b.food_category,
            "donor_name": donor.name if donor else "Banquet Partner",
            "city": donor.city if donor else "New Delhi",
            "state": donor.state if donor else "Delhi",
            "meals": b.estimated_meals,
            "vegetarian": b.vegetarian,
            "sub_items": item_names,
            "expected_grade": quality_grade,
            "expected_score": freshness_score,
            "channel": channel,
            "safety_notes": b.safety_notes or "Inspected under FSSAI schedule IV standard."
        })
    return results


@router.get("/samples")
def list_preset_samples():
    """
    Returns available deterministic inspection sample presets for testing and demos.
    """
    return [
        {
            "id": k,
            "title": v["food_name"],
            "category": v["category"],
            "expected_grade": v["quality_grade"],
            "expected_score": v["freshness_score"],
            "channel": v["recommended_channel"]
        }
        for k, v in CVFreshnessEngine.PRESET_SAMPLES.items()
    ]
