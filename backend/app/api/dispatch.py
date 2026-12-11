import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.entities import (
    FoodBatch,
    Dispatch,
    Volunteer,
    Vehicle,
    Allocation,
    Route,
    AuditLog
)
from backend.app.routing.engine import RouteOptimizationEngine
from backend.app.schemas.schemas import (
    DispatchCreateRequest,
    DispatchResponse,
    DispatchActionRequest,
    Waypoint
)

router = APIRouter(prefix="/api/dispatch", tags=["Dispatch & Logistics"])


def format_dispatch_response(disp: Dispatch) -> DispatchResponse:
    waypoints_data = []
    tot_dist = 5.8
    if disp.route and disp.route.waypoints:
        tot_dist = disp.route.total_distance_km
        for wp in disp.route.waypoints:
            waypoints_data.append(Waypoint(
                stop_order=wp.get("stop_order", 1),
                stop_name=wp.get("stop_name", "Stop"),
                stop_type=wp.get("stop_type", "WAYPOINT"),
                address=wp.get("address", "Delhi"),
                latitude=wp.get("latitude", 28.5),
                longitude=wp.get("longitude", 77.2),
                eta_minutes=wp.get("eta_minutes", 15),
                meals_action=wp.get("meals_action", "")
            ))

    vol_name = disp.volunteer.name if disp.volunteer else "Rahul Sharma"
    vol_phone = disp.volunteer.phone if disp.volunteer else "+91 98110 44821"
    vol_veh = disp.volunteer.vehicle_type if disp.volunteer else "TWO_WHEELER"

    return DispatchResponse(
        id=disp.id,
        batch_id=disp.batch_id,
        food_name=disp.batch.food_name if disp.batch else "Surplus Meal",
        total_meals=disp.batch.estimated_meals if disp.batch else 80,
        volunteer_id=disp.volunteer_id,
        volunteer_name=vol_name,
        volunteer_phone=vol_phone,
        volunteer_vehicle=vol_veh,
        status=disp.status,
        pickup_eta_minutes=disp.pickup_eta_minutes,
        delivery_eta_minutes=disp.delivery_eta_minutes,
        waypoints=waypoints_data,
        total_distance_km=tot_dist,
        delivery_mode="PLATFORM_DELIVERY",
        estimated_charges=0.0,
        created_at=disp.created_at
    )


@router.get("", response_model=List[DispatchResponse])
def list_dispatches(db: Session = Depends(get_db)):
    """List all dispatches."""
    dispatches = db.query(Dispatch).order_by(Dispatch.created_at.desc()).all()
    return [format_dispatch_response(d) for d in dispatches]


@router.get("/fleet")
def list_fleet(db: Session = Depends(get_db)):
    """List all volunteer couriers and cold-chain fleet vehicles."""
    volunteers = db.query(Volunteer).all()
    fleet = []
    for v in volunteers:
        veh = db.query(Vehicle).filter(Vehicle.volunteer_id == v.id).first()
        fleet.append({
            "id": v.id,
            "name": v.name,
            "phone": v.phone,
            "vehicle_type": v.vehicle_type,
            "vehicle_capacity_meals": v.vehicle_capacity_meals,
            "license_plate": veh.license_plate if veh else "N/A",
            "has_insulated_box": veh.has_insulated_box if veh else True,
            "current_latitude": v.current_latitude,
            "current_longitude": v.current_longitude,
            "reliability_score": v.reliability_score,
            "rating": v.rating,
            "is_available": v.is_available
        })
    return {"total_fleet_units": len(fleet), "fleet": fleet}


@router.get("/{dispatch_id}", response_model=DispatchResponse)
def get_dispatch(dispatch_id: str, db: Session = Depends(get_db)):
    disp = db.query(Dispatch).filter(Dispatch.id == dispatch_id).first()
    if not disp:
        raise HTTPException(status_code=404, detail="Dispatch not found")
    return format_dispatch_response(disp)


@router.post("", response_model=DispatchResponse)
def create_dispatch(req: DispatchCreateRequest, db: Session = Depends(get_db)):
    """
    Creates a new dispatch task for a matched food batch.
    Assigns volunteer Rahul, computes optimized route stops, and sets status to DISPATCHED.
    """
    batch = db.query(FoodBatch).filter(FoodBatch.id == req.batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    volunteer = db.query(Volunteer).filter(Volunteer.id == req.volunteer_id).first()
    if not volunteer:
        volunteer = db.query(Volunteer).first()

    # Fetch allocations for this batch
    allocs = db.query(Allocation).filter(Allocation.batch_id == batch.id).all()
    if not allocs:
        # Auto-create allocations if not already done
        from backend.app.matching.engine import SmartMatchingEngine
        from backend.app.matching.allocation import AllocationEngine
        from backend.app.schemas.schemas import ExecuteAllocationRequest, AllocationItem

        matches_res = SmartMatchingEngine.match_batch(db, batch)
        alloc_items = [
            AllocationItem(receiver_id=m.receiver_id, meals=m.suggested_allocation_meals)
            for m in matches_res.matches if m.suggested_allocation_meals > 0
        ]
        allocs = AllocationEngine.execute_allocation(db, ExecuteAllocationRequest(
            batch_id=batch.id,
            allocations=alloc_items
        ))

    # Calculate multi-stop optimized route
    route = RouteOptimizationEngine.calculate_dispatch_route(db, batch, volunteer, allocs)

    disp_id = f"DSP-{batch.id[-5:]}"
    dispatch = Dispatch(
        id=disp_id,
        batch_id=batch.id,
        volunteer_id=volunteer.id,
        vehicle_id="veh-01",
        pickup_eta_minutes=route.waypoints[0]["eta_minutes"] if route.waypoints else 18,
        delivery_eta_minutes=route.total_duration_minutes,
        status="ASSIGNED"
    )
    dispatch = db.merge(dispatch)

    route.dispatch_id = disp_id
    db.merge(route)

    # Transition Batch state
    batch.status = "DISPATCHED"

    db.add(AuditLog(
        event_type="DISPATCH_CREATED",
        actor_name="SYSTEM_DISPATCHER",
        entity_type="DISPATCH",
        entity_id=disp_id,
        new_state="ASSIGNED",
        metadata_json={
            "volunteer": volunteer.name,
            "stops_count": len(route.waypoints),
            "total_distance_km": route.total_distance_km,
            "delivery_mode": req.delivery_mode
        }
    ))
    db.commit()
    db.refresh(dispatch)

    res = format_dispatch_response(dispatch)
    res.delivery_mode = req.delivery_mode or "PLATFORM_DELIVERY"
    res.estimated_charges = 0.0 if res.delivery_mode != "THIRD_PARTY_PICKUP" else 150.0
    return res


@router.patch("/{dispatch_id}", response_model=DispatchResponse)
def update_dispatch_status(dispatch_id: str, req: DispatchActionRequest, db: Session = Depends(get_db)):
    """
    Handles volunteer lifecycle transitions:
    ACCEPT -> ARRIVED_PICKUP -> CONFIRM_PICKUP -> EN_ROUTE_DELIVERY -> ARRIVED_DELIVERY -> CONFIRM_DELIVERY
    """
    disp = db.query(Dispatch).filter(Dispatch.id == dispatch_id).first()
    if not disp:
        raise HTTPException(status_code=404, detail="Dispatch not found")

    old_status = disp.status
    now = datetime.datetime.utcnow()

    if req.action == "ACCEPT":
        disp.status = "ACCEPTED"
    elif req.action == "DECLINE":
        disp.status = "DECLINED"
    elif req.action == "ARRIVED_PICKUP":
        disp.status = "ARRIVED_PICKUP"
    elif req.action == "CONFIRM_PICKUP":
        disp.status = "PICKED_UP"
        disp.pickup_at = now
        if disp.batch:
            disp.batch.status = "PICKED_UP"
    elif req.action == "EN_ROUTE_DELIVERY":
        disp.status = "EN_ROUTE_DELIVERY"
        if disp.batch:
            disp.batch.status = "IN_TRANSIT"
    elif req.action == "ARRIVED_DELIVERY":
        disp.status = "ARRIVED_DELIVERY"
        if disp.batch:
            disp.batch.status = "ARRIVED_DESTINATION"
    elif req.action == "CONFIRM_DELIVERY":
        disp.status = "DELIVERED"
        disp.delivery_at = now
        if disp.batch:
            disp.batch.status = "DELIVERED"
            disp.batch.actual_meals = disp.batch.estimated_meals
            if disp.batch.passport:
                disp.batch.passport.delivery_verified_at = now
                disp.batch.passport.is_consumed = True
                disp.batch.passport.is_valid = False

    db.add(AuditLog(
        event_type=f"DISPATCH_{req.action}",
        actor_name=disp.volunteer.name if disp.volunteer else "VOLUNTEER",
        entity_type="DISPATCH",
        entity_id=disp.id,
        previous_state=old_status,
        new_state=disp.status,
        metadata_json={"notes": req.notes}
    ))
    db.commit()
    return format_dispatch_response(disp)
