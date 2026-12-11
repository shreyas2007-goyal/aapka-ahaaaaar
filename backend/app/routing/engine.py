import datetime
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from backend.app.models.entities import Organization, FoodBatch, Volunteer, Dispatch, Route, Allocation
from backend.app.matching.engine import haversine_distance
from backend.app.schemas.schemas import Waypoint


class RouteOptimizationEngine:
    """
    Route Optimization Engine for Aapka Aahar.
    Solves Multi-Stop Waypoint sequencing:
    Volunteer Current Location -> Donor Pickup Location -> Receiver 1 Delivery -> Receiver 2 Delivery
    Calculates distance, traffic-adjusted travel times (25 km/h urban Delhi average), and stop ETAs.
    """

    AVERAGE_URBAN_SPEED_KMH = 24.0  # Urban Delhi traffic speed
    PICKUP_SERVICE_TIME_MINS = 10   # Time to verify and load insulated boxes
    DELIVERY_SERVICE_TIME_MINS = 8  # Time to scan QR and hand over food

    @classmethod
    def calculate_dispatch_route(
        cls,
        db: Session,
        batch: FoodBatch,
        volunteer: Volunteer,
        allocations: List[Allocation]
    ) -> Route:
        donor = db.query(Organization).filter(Organization.id == batch.donor_id).first()
        donor_lat = donor.latitude if donor else 28.5684
        donor_lng = donor.longitude if donor else 77.2215
        donor_name = donor.name if donor else "Grand Banquet Hall"
        donor_address = donor.address if donor else "South Extension II, New Delhi"

        # Start with Volunteer location
        current_lat = volunteer.current_latitude
        current_lng = volunteer.current_longitude

        # 1. Segment 1: Volunteer to Donor
        dist_to_donor = haversine_distance(current_lat, current_lng, donor_lat, donor_lng)
        time_to_donor = max(6, int((dist_to_donor / cls.AVERAGE_URBAN_SPEED_KMH) * 60))

        waypoints: List[Dict[str, Any]] = [
            {
                "stop_order": 1,
                "stop_name": f"PICKUP: {donor_name}",
                "stop_type": "ORIGIN_DONOR",
                "address": donor_address,
                "latitude": donor_lat,
                "longitude": donor_lng,
                "eta_minutes": time_to_donor,
                "meals_action": f"Pick up {batch.estimated_meals} meals",
            }
        ]

        total_distance = dist_to_donor
        running_time = time_to_donor + cls.PICKUP_SERVICE_TIME_MINS

        # 2. Segments: Donor to Receivers (Sequenced by nearest neighbor TSP)
        current_stop_lat = donor_lat
        current_stop_lng = donor_lng

        pending_allocs = list(allocations)
        order_idx = 2

        while pending_allocs:
            # Find closest unvisited receiver
            best_idx = 0
            best_dist = 9999.0
            for idx, alloc in enumerate(pending_allocs):
                rec = db.query(Organization).filter(Organization.id == alloc.receiver_id).first()
                if rec:
                    d = haversine_distance(current_stop_lat, current_stop_lng, rec.latitude, rec.longitude)
                    if d < best_dist:
                        best_dist = d
                        best_idx = idx

            chosen_alloc = pending_allocs.pop(best_idx)
            chosen_rec = db.query(Organization).filter(Organization.id == chosen_alloc.receiver_id).first()

            rec_lat = chosen_rec.latitude if chosen_rec else 28.5520
            rec_lng = chosen_rec.longitude if chosen_rec else 77.2500
            rec_name = chosen_rec.name if chosen_rec else "Receiver Center"
            rec_address = chosen_rec.address if chosen_rec else "New Delhi"

            leg_time = max(5, int((best_dist / cls.AVERAGE_URBAN_SPEED_KMH) * 60))
            running_time += leg_time
            total_distance += best_dist

            waypoints.append({
                "stop_order": order_idx,
                "stop_name": f"DELIVER: {rec_name}",
                "stop_type": "RECEIVER_STOP",
                "address": rec_address,
                "latitude": rec_lat,
                "longitude": rec_lng,
                "eta_minutes": running_time,
                "meals_action": f"Deliver {chosen_alloc.allocated_meals} meals",
            })

            running_time += cls.DELIVERY_SERVICE_TIME_MINS
            current_stop_lat = rec_lat
            current_stop_lng = rec_lng
            order_idx += 1

        route_id = f"RTE-{batch.id[-5:]}"
        final_dest = waypoints[-1]["stop_name"] if len(waypoints) > 1 else donor_name

        route = Route(
            id=route_id,
            dispatch_id=f"DSP-{batch.id[-5:]}",
            origin_name=donor_name,
            origin_lat=donor_lat,
            origin_lng=donor_lng,
            destination_name=final_dest,
            destination_lat=current_stop_lat,
            destination_lng=current_stop_lng,
            total_distance_km=round(total_distance, 1),
            total_duration_minutes=running_time,
            waypoints=waypoints,
            status="OPTIMIZED"
        )
        return route
