from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.routing.cvrp_solver import CVRPSolver, MultiDropRoutePlan

router = APIRouter(prefix="/api/routing", tags=["AI Logistics & Multi-Drop Routing"])


class OptimizeRouteRequest(BaseModel):
    vehicle_id: str = "VAN-NCR-04"
    capacity_meals: int = 600
    include_secondary: bool = True
    region: Optional[str] = "Delhi NCR"


@router.post("/optimize-multidrop", response_model=MultiDropRoutePlan)
def optimize_multidrop_route(req: OptimizeRouteRequest, db: Session = Depends(get_db)):
    """
    Computes an optimal multi-donor pickup and multi-recipient drop route sequence,
    solving CVRPTW (Capacitated Vehicle Routing Problem with Time Windows) with temperature prioritization
    using real organizations and surplus batches from the database.
    """
    return CVRPSolver.solve_route(
        vehicle_id=req.vehicle_id,
        capacity_meals=req.capacity_meals,
        include_secondary=req.include_secondary,
        region=req.region,
        db=db
    )
