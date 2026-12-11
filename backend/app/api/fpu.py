from fastapi import APIRouter
from pydantic import BaseModel
from backend.app.fpu.fpu_engine import FPUEngine, FPUDashboardData, BatchYieldRecord

router = APIRouter(prefix="/api/fpu", tags=["Food Processing Unit Operations"])


class BatchLogRequest(BaseModel):
    product_name: str
    raw_material_input_kg: float
    finished_output_kg: float


@router.get("/dashboard", response_model=FPUDashboardData)
def get_fpu_dashboard():
    """
    Returns industrial kitchen and food processing unit telemetry:
    Line yield %, equipment uptime, downtime alerts, and cold-room power anomalies.
    """
    return FPUEngine.get_dashboard()


@router.post("/batch-log", response_model=BatchYieldRecord)
def log_processing_batch(req: BatchLogRequest):
    """
    Logs raw material input mass vs finished product yield, automatically categorizing
    loss percentage and efficiency status.
    """
    return FPUEngine.log_batch(
        product_name=req.product_name,
        raw_material_input_kg=req.raw_material_input_kg,
        finished_output_kg=req.finished_output_kg
    )
