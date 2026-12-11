import math
import datetime
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from backend.app.models.entities import Organization, Venue, Event, ReceiverDemand

# Earth radius in kilometers for Haversine
R_EARTH_KM = 6371.0

# Urban Delhi transit calibration (average urban dispatch speed in km/h)
URBAN_SPEED_KMH = 22.0

# Strict maximum delivery radius ceiling (to ensure delivery within safe cooked-food thermal transit window)
MAX_DELIVERY_RADIUS_CEILING_KM = 20.0


def calculate_haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Haversine formula to compute great-circle distance between coordinates in km."""
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R_EARTH_KM * c, 2)


def get_ring_tier(distance_km: float) -> Dict[str, Any]:
    """Classifies distance into concentric 5 km expansion rings."""
    if distance_km <= 5.0:
        return {
            "tier": 1,
            "label": "Ring 1 (0 – 5 km)",
            "priority": "IMMEDIATE_RAPID_DISPATCH",
            "thermal_risk": "MINIMAL",
            "color": "#10B981"  # Emerald
        }
    elif distance_km <= 10.0:
        return {
            "tier": 2,
            "label": "Ring 2 (5 – 10 km)",
            "priority": "SECONDARY_CASCADE",
            "thermal_risk": "LOW",
            "color": "#3B82F6"  # Blue
        }
    elif distance_km <= 15.0:
        return {
            "tier": 3,
            "label": "Ring 3 (10 – 15 km)",
            "priority": "EXTENDED_CASCADE",
            "thermal_risk": "MODERATE_INSULATED",
            "color": "#F59E0B"  # Amber
        }
    elif distance_km <= MAX_DELIVERY_RADIUS_CEILING_KM:
        return {
            "tier": 4,
            "label": "Ring 4 (15 – 20 km Maximum)",
            "priority": "MAX_SAFETY_PERIMETER",
            "thermal_risk": "HIGH_INSULATED_ONLY",
            "color": "#EA580C"  # Saffron Deep
        }
    else:
        return {
            "tier": 5,
            "label": "Exceeds 20 km Limit",
            "priority": "DISQUALIFIED_TRANSIT_TIMEOUT",
            "thermal_risk": "CRITICAL_SPOILAGE_RISK",
            "color": "#EF4444"  # Red
        }


class WeddingClusterEngine:
    """
    Tiered Concentric Ring Expansion Protocol (5km -> 10km -> 15km -> 20km Max)
    & Percentage-Based Chained NGO Waterfall Allocation.
    """

    @staticmethod
    def get_active_wedding_zones(db: Session, max_radius_km: float = 5.0) -> List[Dict[str, Any]]:
        """
        Creates concentric geofenced rescue zones around all active wedding banquet grounds.
        Strictly enforces the 20.0 km maximum hard ceiling.
        """
        # Enforce maximum safety ceiling
        effective_radius = min(float(max_radius_km), MAX_DELIVERY_RADIUS_CEILING_KM)

        events = db.query(Event).filter(Event.status == "ACTIVE").all()
        receivers = db.query(Organization).filter(
            Organization.type.in_(["RECEIVER_NGO", "RECEIVER_SHELTER", "RECEIVER_KITCHEN"])
        ).all()

        zones = []
        for evt in events:
            donor_org = db.query(Organization).filter(Organization.id == evt.donor_id).first()
            if not donor_org:
                continue

            center_lat = donor_org.latitude
            center_lon = donor_org.longitude

            # Find all NGOs within the requested expansion radius (capped at 20km)
            ngos_in_zone = []
            ring_breakdown = {1: 0, 2: 0, 3: 0, 4: 0}

            for r in receivers:
                dist = calculate_haversine_km(center_lat, center_lon, r.latitude, r.longitude)
                
                # Exclude any destination that exceeds the 20km safe thermal boundary
                if dist > MAX_DELIVERY_RADIUS_CEILING_KM:
                    continue

                if dist <= effective_radius:
                    demand = db.query(ReceiverDemand).filter(ReceiverDemand.receiver_id == r.id).first()
                    ring_info = get_ring_tier(dist)
                    ring_breakdown[ring_info["tier"]] = ring_breakdown.get(ring_info["tier"], 0) + 1

                    # Thermal Transit Viability calculation
                    est_transit_minutes = int(round((dist / URBAN_SPEED_KMH) * 60))
                    is_thermal_safe = est_transit_minutes <= 60  # Safe within 1-hour transit

                    ngos_in_zone.append({
                        "id": r.id,
                        "name": r.name,
                        "type": r.type,
                        "distance_km": dist,
                        "latitude": r.latitude,
                        "longitude": r.longitude,
                        "contact_phone": r.contact_phone or "+91 98110 00000",
                        "demand_meals": demand.demand_meals if demand else 30,
                        "capacity_meals": demand.capacity_meals if demand else 50,
                        "vegetarian_only": demand.vegetarian_only if demand else True,
                        "ring_tier": ring_info["tier"],
                        "ring_label": ring_info["label"],
                        "priority": ring_info["priority"],
                        "thermal_risk": ring_info["thermal_risk"],
                        "ring_color": ring_info["color"],
                        "est_transit_minutes": est_transit_minutes,
                        "is_thermal_safe": is_thermal_safe,
                        "requires_thermal_bag": dist > 10.0,
                    })

            # Sort nearest first
            ngos_in_zone.sort(key=lambda x: x["distance_km"])

            zones.append({
                "event_id": evt.id,
                "event_name": evt.event_name,
                "event_type": evt.event_type,
                "venue_name": donor_org.name,
                "latitude": center_lat,
                "longitude": center_lon,
                "radius_km": effective_radius,
                "max_allowed_radius_km": MAX_DELIVERY_RADIUS_CEILING_KM,
                "is_at_max_ceiling": effective_radius >= MAX_DELIVERY_RADIUS_CEILING_KM,
                "expected_guests": evt.expected_guests,
                "actual_guests": evt.actual_guests,
                "food_prepared_meals": evt.food_prepared_meals,
                "estimated_surplus_meals": max(0, evt.food_prepared_meals - evt.actual_guests),
                "nearby_ngos_count": len(ngos_in_zone),
                "ring_breakdown": ring_breakdown,
                "nearby_ngos": ngos_in_zone,
            })

        return zones

    @staticmethod
    def simulate_ring_broadcast(
        db: Session,
        event_id: str,
        surplus_meals: int,
        radius_km: float = 5.0
    ) -> Dict[str, Any]:
        """
        Executes cascade broadcast via WhatsApp, SMS, and IVR Call to every NGO
        within the active concentric ring (up to 20 km hard cap).
        """
        effective_radius = min(float(radius_km), MAX_DELIVERY_RADIUS_CEILING_KM)
        zones = WeddingClusterEngine.get_active_wedding_zones(db, max_radius_km=effective_radius)
        matched_zone = next((z for z in zones if z["event_id"] == event_id), None)
        if not matched_zone:
            matched_zone = zones[0] if zones else None

        if not matched_zone:
            return {"success": False, "message": "No active wedding cluster found"}

        dispatches = []
        now = datetime.datetime.now(datetime.timezone.utc).strftime("%H:%M:%S")

        for ngo in matched_zone["nearby_ngos"]:
            dispatches.append({
                "ngo_name": ngo["name"],
                "distance_km": ngo["distance_km"],
                "ring_label": ngo["ring_label"],
                "est_transit_minutes": ngo["est_transit_minutes"],
                "thermal_safe": ngo["is_thermal_safe"],
                "channels": {
                    "whatsapp": {
                        "status": "DELIVERED",
                        "recipient": ngo["contact_phone"],
                        "message": (
                            f"🚨 APNA AAHAR [{ngo['ring_label']}]: {surplus_meals} fresh meals at "
                            f"{matched_zone['venue_name']} ({ngo['distance_km']}km away). Reply % to claim."
                        ),
                    },
                    "sms": {
                        "status": "SENT",
                        "message": f"APNA AAHAR: Food rescue available at {ngo['distance_km']}km. ETA {ngo['est_transit_minutes']}m. Call 1800-AAHAR-24.",
                    },
                    "automated_call": {
                        "status": "QUEUED",
                        "duration_sec": 24,
                    }
                },
                "timestamp": now,
            })

        return {
            "success": True,
            "event_name": matched_zone["event_name"],
            "venue_name": matched_zone["venue_name"],
            "cluster_radius_km": effective_radius,
            "is_at_max_ceiling": effective_radius >= MAX_DELIVERY_RADIUS_CEILING_KM,
            "total_notified": len(dispatches),
            "dispatches": dispatches,
            "message": f"Concentric cascade broadcast dispatched to {len(dispatches)} NGOs across {effective_radius} km radius."
        }

    @staticmethod
    def calculate_chained_allocation(
        total_surplus_meals: int,
        allocations_percentages: List[Dict[str, Any]],
        auto_balance: bool = True
    ) -> Dict[str, Any]:
        """
        Implements the percentage-based chained waterfall protocol with loophole protection:
        - Auto-clamps claims to 100% so mathematical overflow is impossible.
        - Calculates step-by-step remaining pool and sequential handovers.
        """
        chain_steps = []
        remaining_meals = max(0, total_surplus_meals)
        total_percentage_claimed = 0.0

        for idx, item in enumerate(allocations_percentages):
            raw_pct = float(item.get("percentage", 0))
            
            # Loophole hardening: Ensure claim percentage never causes total to exceed 100%
            if auto_balance:
                available_pct = max(0.0, 100.0 - total_percentage_claimed)
                pct = min(raw_pct, available_pct)
            else:
                pct = raw_pct

            meals_claimed = int(round(total_surplus_meals * (pct / 100.0)))
            meals_claimed = min(meals_claimed, remaining_meals)

            total_percentage_claimed += pct
            remaining_meals -= meals_claimed

            dist = float(item.get("distance_km", 2.0))
            ring_info = get_ring_tier(dist)
            next_ring_tier = min(4, ring_info["tier"] + 1)
            est_transit = int(round((dist / URBAN_SPEED_KMH) * 60))
            transfer_note = (
                f"Packed {meals_claimed} meals for {item.get('receiver_name')}. "
                f"Residual {remaining_meals} meals ({max(0.0, round(100.0 - total_percentage_claimed, 1))}%) "
                f"automatically cascaded to Ring {next_ring_tier}."
                if remaining_meals > 0
                else "100% of food surplus fully claimed across concentric route!"
            )

            chain_steps.append({
                "step_order": idx + 1,
                "receiver_id": item.get("receiver_id"),
                "receiver_name": item.get("receiver_name", f"NGO Stop {idx+1}"),
                "ring_tier": ring_info["tier"],
                "ring_label": ring_info["label"],
                "distance_km": dist,
                "percentage_claimed": round(pct, 1),
                "meals_allocated": meals_claimed,
                "residual_meals_passed_to_next_ring": remaining_meals,
                "residual_percentage_passed": max(0.0, round(100.0 - total_percentage_claimed, 1)),
                "next_target_ring": f"Ring {next_ring_tier}" if remaining_meals > 0 else "NONE_COMPLETED",
                "cascade_transfer_note": transfer_note,
                "est_transit_minutes": est_transit,
                "thermal_compliance": "PASS" if est_transit <= 60 else "WARN_LONG_TRANSIT",
                "handover_status": "CONFIRMED" if idx == 0 else "PENDING_CHAIN_RELAY"
            })

        return {
            "total_surplus_meals": total_surplus_meals,
            "total_percentage_claimed": round(min(100.0, total_percentage_claimed), 1),
            "total_meals_allocated": total_surplus_meals - remaining_meals,
            "meals_unclaimed_surplus": max(0, remaining_meals),
            "is_fully_claimed": remaining_meals == 0,
            "max_distance_km": max([s["distance_km"] for s in chain_steps]) if chain_steps else 0.0,
            "is_within_20km_ceiling": all(s["distance_km"] <= MAX_DELIVERY_RADIUS_CEILING_KM for s in chain_steps),
            "chain_steps": chain_steps
        }


class TimeGatedConcentricProtocol:
    """
    10-Minute Time-Gated Concentric Notification Protocol:
    - 0–10 min: Ring 1 (0–5 km) only. If accepted -> packed and transferred.
    - 10–20 min: Ring 2 (5–10 km) unlocked if unaccepted.
    - 20–30 min: Ring 3 (10–15 km) unlocked if unaccepted.
    - 30–40 min: Ring 4 (15–20 km Maximum) unlocked.
    - >40 min: Biogas diversion.
    """

    WINDOW_MINUTES_PER_RING = 10.0
    MAX_RINGS = 4

    @classmethod
    def get_escalation_status(cls, elapsed_minutes: float) -> Dict[str, Any]:
        """Calculates active ring tier and remaining window countdown."""
        elapsed = max(0.0, float(elapsed_minutes))

        if elapsed < 10.0:
            active_tier = 1
            ring_label = "Ring 1 (0 – 5 km)"
            window_start = 0
            window_end = 10
        elif elapsed < 20.0:
            active_tier = 2
            ring_label = "Ring 2 (5 – 10 km)"
            window_start = 10
            window_end = 20
        elif elapsed < 30.0:
            active_tier = 3
            ring_label = "Ring 3 (10 – 15 km)"
            window_start = 20
            window_end = 30
        elif elapsed < 40.0:
            active_tier = 4
            ring_label = "Ring 4 (15 – 20 km Maximum Ceiling)"
            window_start = 30
            window_end = 40
        else:
            return {
                "active_tier": 5,
                "ring_label": "Safe Cooked Window Expired",
                "elapsed_minutes": elapsed,
                "is_expired": True,
                "action": "DIVERT_TO_BIOGAS_COMPOST",
                "message": "Over 40 minutes elapsed. To protect food safety, food is routed to anaerobic biogas conversion.",
                "countdown_seconds": 0
            }

        remaining_mins = max(0.0, window_end - elapsed)
        countdown_sec = int(round(remaining_mins * 60))

        return {
            "active_tier": active_tier,
            "ring_label": ring_label,
            "elapsed_minutes": round(elapsed, 1),
            "window_start_min": window_start,
            "window_end_min": window_end,
            "remaining_window_minutes": round(remaining_mins, 1),
            "countdown_seconds": countdown_sec,
            "is_expired": False,
            "all_tiers_schedule": [
                {"tier": 1, "label": "Ring 1 (0–5 km)", "window": "0 – 10 min", "status": "ACTIVE" if active_tier == 1 else "EXPIRED" if active_tier > 1 else "LOCKED"},
                {"tier": 2, "label": "Ring 2 (5–10 km)", "window": "10 – 20 min", "status": "ACTIVE" if active_tier == 2 else "EXPIRED" if active_tier > 2 else "LOCKED"},
                {"tier": 3, "label": "Ring 3 (10–15 km)", "window": "20 – 30 min", "status": "ACTIVE" if active_tier == 3 else "EXPIRED" if active_tier > 3 else "LOCKED"},
                {"tier": 4, "label": "Ring 4 (15–20 km Max)", "window": "30 – 40 min", "status": "ACTIVE" if active_tier == 4 else "LOCKED"},
            ]
        }

    @classmethod
    def filter_notified_receivers(
        cls,
        db: Session,
        elapsed_minutes: float,
        event_id: str = "evt-2026-wedding"
    ) -> Dict[str, Any]:
        """Returns ONLY the receivers authorized to be notified in the current 10-minute window."""
        status = cls.get_escalation_status(elapsed_minutes)
        if status.get("is_expired"):
            return {
                "status": status,
                "authorized_receivers": [],
                "notification_status": "BLOCKED_EXPIRED"
            }

        active_tier = status["active_tier"]
        # Max radius corresponding to current tier
        tier_radius_map = {1: 5.0, 2: 10.0, 3: 15.0, 4: 20.0}
        radius = tier_radius_map.get(active_tier, 5.0)

        zones = WeddingClusterEngine.get_active_wedding_zones(db, max_radius_km=radius)
        matched = zones[0] if zones else None

        # Filter strictly for the active ring tier
        tier_ngos = [
            ngo for ngo in (matched["nearby_ngos"] if matched else [])
            if ngo["ring_tier"] == active_tier
        ]

        return {
            "status": status,
            "venue_name": matched["venue_name"] if matched else "Wedding Banquet",
            "active_radius_km": radius,
            "notified_receivers_count": len(tier_ngos),
            "notified_receivers": tier_ngos,
            "escalation_policy": f"Notifications sent exclusively to {status['ring_label']} for 10 minutes."
        }

