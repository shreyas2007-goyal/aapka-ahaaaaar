from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.entities import Route

router = APIRouter(prefix="/api/routes", tags=["Route Optimization"])


@router.get("/{route_id}")
def get_route(route_id: str, db: Session = Depends(get_db)):
    """Fetch route geometry and sequential waypoints."""
    route = db.query(Route).filter(Route.id == route_id).first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return {
        "id": route.id,
        "dispatch_id": route.dispatch_id,
        "origin_name": route.origin_name,
        "origin_lat": route.origin_lat,
        "origin_lng": route.origin_lng,
        "destination_name": route.destination_name,
        "destination_lat": route.destination_lat,
        "destination_lng": route.destination_lng,
        "total_distance_km": route.total_distance_km,
        "total_duration_minutes": route.total_duration_minutes,
        "waypoints": route.waypoints,
        "status": route.status
    }
