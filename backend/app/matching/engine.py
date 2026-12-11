import math
from typing import List, Dict, Tuple
from sqlalchemy.orm import Session
from backend.app.models.entities import Organization, ReceiverDemand, FoodBatch
from backend.app.schemas.schemas import ReceiverMatchInfo, MatchSearchResponse


def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance between two points in km."""
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)


class SmartMatchingEngine:
    """
    Intelligent Matching Engine for Aapka Aahar.
    Scores receivers using 7 operational criteria:
    - Demand (30%)
    - Distance (20%)
    - Capacity (15%)
    - Compatibility (15%)
    - Urgency (10%)
    - Vehicle Availability (5%)
    - Response Reliability (5%)
    """

    WEIGHTS = {
        "demand": 0.30,
        "distance": 0.20,
        "capacity": 0.15,
        "compatibility": 0.15,
        "urgency": 0.10,
        "vehicle": 0.05,
        "reliability": 0.05,
    }

    @classmethod
    def calculate_scores(
        cls,
        batch_meals: int,
        batch_is_veg: bool,
        batch_urgency: str,
        donor_lat: float,
        donor_lng: float,
        receiver_org: Organization,
        demand: ReceiverDemand
    ) -> Tuple[float, Dict[str, float], float]:
        dist_km = haversine_distance(donor_lat, donor_lng, receiver_org.latitude, receiver_org.longitude)

        # 1. Demand Score (30 pts max): Proximity to requested demand
        # If receiver demands 50 and batch offers >= 50, demand score is 100%
        if demand.demand_meals > 0:
            ratio = min(1.0, batch_meals / demand.demand_meals)
            demand_score = ratio * 100.0
        else:
            demand_score = 40.0

        # 2. Distance Score (20 pts max): Decay over service radius (up to 15km)
        # Closer gives higher score (e.g. 2km => ~90, 10km => ~40)
        dist_score = max(0.0, 100.0 - (dist_km / 12.0) * 80.0)

        # 3. Capacity Score (15 pts max): Receiver can accommodate without overflow
        if receiver_org.capacity_meals >= batch_meals:
            cap_score = 100.0
        else:
            cap_score = (receiver_org.capacity_meals / max(1, batch_meals)) * 100.0

        # 4. Compatibility Score (15 pts max): Veg/Non-veg match
        # If receiver is veg-only and batch is non-veg => 0. Otherwise 100.
        if demand.vegetarian_only and not batch_is_veg:
            compat_score = 0.0
        else:
            compat_score = 100.0

        # 5. Urgency Fit (10 pts max): Ready now vs critical batch
        urgency_score = 95.0 if batch_urgency == "CRITICAL" else 85.0

        # 6. Vehicle Availability (5 pts max)
        vehicle_score = 100.0 if (demand.has_vehicle or demand.pickup_available) else 50.0

        # 7. Reliability Score (5 pts max)
        reliability_score = receiver_org.reliability_score * 100.0

        total_score = (
            cls.WEIGHTS["demand"] * demand_score +
            cls.WEIGHTS["distance"] * dist_score +
            cls.WEIGHTS["capacity"] * cap_score +
            cls.WEIGHTS["compatibility"] * compat_score +
            cls.WEIGHTS["urgency"] * urgency_score +
            cls.WEIGHTS["vehicle"] * vehicle_score +
            cls.WEIGHTS["reliability"] * reliability_score
        )

        breakdown = {
            "Demand (30%)": round(demand_score, 1),
            "Distance (20%)": round(dist_score, 1),
            "Capacity (15%)": round(cap_score, 1),
            "Compatibility (15%)": round(compat_score, 1),
            "Urgency (10%)": round(urgency_score, 1),
            "Vehicle (5%)": round(vehicle_score, 1),
            "Reliability (5%)": round(reliability_score, 1),
        }

        return round(total_score, 1), breakdown, dist_km

    @classmethod
    def match_batch(cls, db: Session, batch: FoodBatch) -> MatchSearchResponse:
        donor_org = db.query(Organization).filter(Organization.id == batch.donor_id).first()
        donor_lat = donor_org.latitude if donor_org else 28.5684
        donor_lng = donor_org.longitude if donor_org else 77.2215

        demands = db.query(ReceiverDemand).filter(ReceiverDemand.is_active == True).all()

        scored_candidates = []
        for dem in demands:
            rec_org = db.query(Organization).filter(Organization.id == dem.receiver_id).first()
            if not rec_org:
                continue

            score, breakdown, dist_km = cls.calculate_scores(
                batch_meals=batch.estimated_meals,
                batch_is_veg=batch.vegetarian,
                batch_urgency=batch.urgency,
                donor_lat=donor_lat,
                donor_lng=donor_lng,
                receiver_org=rec_org,
                demand=dem
            )

            # Filter out non-viable matches (e.g. non-veg to veg-only shelter)
            if breakdown["Compatibility (15%)"] == 0:
                continue

            scored_candidates.append({
                "receiver": rec_org,
                "demand": dem,
                "score": score,
                "breakdown": breakdown,
                "dist_km": dist_km
            })

        # Sort by total match score descending
        scored_candidates.sort(key=lambda x: x["score"], reverse=True)

        # Calculate multi-receiver suggested allocation (Knapsack fitting)
        remaining_meals = batch.estimated_meals
        match_infos: List[ReceiverMatchInfo] = []
        total_allocated = 0

        for cand in scored_candidates:
            rec = cand["receiver"]
            dem = cand["demand"]
            # Allocate up to the receiver's demand or capacity, not exceeding batch remaining
            allocatable = min(remaining_meals, dem.demand_meals, rec.capacity_meals)
            if allocatable < 0:
                allocatable = 0

            match_infos.append(
                ReceiverMatchInfo(
                    receiver_id=rec.id,
                    receiver_name=rec.name,
                    organization_type=rec.type,
                    distance_km=cand["dist_km"],
                    demand_meals=dem.demand_meals,
                    capacity_meals=rec.capacity_meals,
                    vegetarian_only=dem.vegetarian_only,
                    has_vehicle=dem.has_vehicle,
                    reliability_score=rec.reliability_score,
                    match_score=cand["score"],
                    score_breakdown=cand["breakdown"],
                    suggested_allocation_meals=allocatable
                )
            )
            remaining_meals -= allocatable
            total_allocated += allocatable

        return MatchSearchResponse(
            batch_id=batch.id,
            available_meals=batch.estimated_meals,
            matches=match_infos,
            suggested_total_allocated=total_allocated,
            unallocated_meals=max(0, batch.estimated_meals - total_allocated)
        )
