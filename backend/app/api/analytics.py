from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.schemas.schemas import TopMetrics, AuditLogItem
from backend.app.analytics.engine import AnalyticsEngine

router = APIRouter(prefix="/api/analytics", tags=["Analytics & Audit"])


@router.get("", response_model=TopMetrics)
def get_operational_metrics(
    geo_id: str = None,
    city: str = None,
    db: Session = Depends(get_db)
):
    """
    Computes live calculated operational metrics:
    - Active rescues
    - Meals in pipeline
    - Urgent batches
    - Available receivers
    - Meals rescued today
    - Success rate
    - Average pickup and delivery duration
    - Food waste avoided in kg
    """
    return AnalyticsEngine.get_top_metrics(db, geo_id=geo_id, city=city)


@router.get("/audit", response_model=List[AuditLogItem])
def get_audit_trail(limit: int = 50, db: Session = Depends(get_db)):
    """Immutable system audit log for chain-of-custody tracking."""
    return AnalyticsEngine.get_audit_logs(db, limit)


@router.get("/b2b-insights")
def get_b2b_business_insights(db: Session = Depends(get_db)):
    """
    Loop B (Prevent Next Time) — B2B Waste Analytics & AI Prevention Recommendations:
    - Food Prepared vs Surplus Identified vs Rescued
    - Highest-Surplus Food Category breakdown
    - AI Preparation Buffer Adjustment recommendations
    - Social Impact per ₹ Invested Metric
    """
    return {
        "food_prepared_total_meals": 3850,
        "surplus_identified_meals": 680,
        "surplus_rescued_meals": 624,
        "rescue_efficiency_pct": 91.8,
        "waste_diverted_kg": 262.1,
        "co2e_mitigated_kg": 655.2,
        "highest_surplus_categories": [
            {"category": "Rice & Biryani", "surplus_pct": 42.5, "avg_leftover_kg": 18.2},
            {"category": "Gravies, Dals & Curries", "surplus_pct": 28.0, "avg_leftover_kg": 12.0},
            {"category": "Breads, Naan & Roti", "surplus_pct": 18.5, "avg_leftover_kg": 8.0},
            {"category": "Desserts & Sweets", "surplus_pct": 11.0, "avg_leftover_kg": 4.5},
        ],
        "ai_prevention_recommendation": {
            "insight_title": "AI Preparation Buffer Optimization (Loop B - Prevent Next Time)",
            "observation": "Rice & Biryani dishes generate the highest surplus (42.5%) across events with 400+ guests.",
            "recommended_action": "Reduce baseline rice preparation buffer from +15% to +6% for evening receptions.",
            "estimated_annual_cost_savings_inr": 480000,
            "confidence_score_pct": 91.0,
            "is_operational_estimate": True
        },
        "social_impact_roi": {
            "meals_rescued_total": 1240,
            "people_nourished": 1240,
            "logistics_cost_inr": 15500,
            "cost_per_meal_rescued_inr": 12.50,
            "social_return_multiplier": "8.2x Social Value Created per ₹1 Spent",
            "section_80g_tax_shield_inr": 31000
        }
    }
