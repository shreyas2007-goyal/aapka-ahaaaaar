import datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel


class BatchYieldRecord(BaseModel):
    batch_id: str
    product_name: str
    raw_material_input_kg: float
    finished_output_kg: float
    yield_percentage: float
    material_loss_kg: float
    material_loss_percentage: float
    status: str  # OPTIMAL, ACCEPTABLE, HIGH_LOSS, CRITICAL_TRIM
    timestamp: str


class EquipmentStatus(BaseModel):
    machine_id: str
    machine_name: str
    line_name: str
    status: str  # OPERATIONAL, WARNING, DOWNTIME, MAINTENANCE
    uptime_percentage: float
    current_temp_c: Optional[float] = None
    power_draw_kwh: float
    last_service: str
    spoilage_risk_alert: Optional[str] = None


class EnergyAnomaly(BaseModel):
    sensor_id: str
    location: str
    expected_kwh: float
    actual_kwh: float
    variance_percentage: float
    anomaly_severity: str  # NORMAL, MODERATE, CRITICAL
    cause_inference: str


class FPUDashboardData(BaseModel):
    overall_yield_efficiency: float
    total_raw_processed_today_kg: float
    total_finished_yield_today_kg: float
    total_waste_loss_today_kg: float
    active_lines_count: int
    active_downtime_alerts: int
    overproduction_alert_count: int
    equipment_statuses: List[EquipmentStatus]
    recent_batch_yields: List[BatchYieldRecord]
    energy_anomalies: List[EnergyAnomaly]


class FPUEngine:
    """
    Industrial Kitchen & Food Processing Unit (FPU) Operational Engine.
    Monitors line efficiency, batch yields, machine downtime, and cold-room power anomalies.
    """

    _MOCK_EQUIPMENT: List[Dict[str, Any]] = [
        {
            "machine_id": "EQ-CHILL-01",
            "machine_name": "Commercial Blast Chiller #1",
            "line_name": "Ready-To-Eat (RTE) Line A",
            "status": "OPERATIONAL",
            "uptime_percentage": 98.4,
            "current_temp_c": 3.2,
            "power_draw_kwh": 4.8,
            "last_service": "2026-08-20",
            "spoilage_risk_alert": None
        },
        {
            "machine_id": "EQ-CHILL-02",
            "machine_name": "Cold Storage Walk-In Unit B",
            "line_name": "Raw Dairy & Gravy Buffer",
            "status": "WARNING",
            "uptime_percentage": 91.2,
            "current_temp_c": 7.8,  # Near danger threshold (>8°C)
            "power_draw_kwh": 6.9,  # High power consumption
            "last_service": "2026-07-15",
            "spoilage_risk_alert": "Door gasket seal leak detected. Internal temp rising (+2.1°C/hr). Risk to 240kg dairy base."
        },
        {
            "machine_id": "EQ-OVEN-01",
            "machine_name": "Continuous Rotary Convection Oven",
            "line_name": "Bakery & Flatbread Unit",
            "status": "OPERATIONAL",
            "uptime_percentage": 99.1,
            "current_temp_c": 195.0,
            "power_draw_kwh": 14.2,
            "last_service": "2026-08-05",
            "spoilage_risk_alert": None
        },
        {
            "machine_id": "EQ-PKG-01",
            "machine_name": "Modified Atmosphere Packaging (MAP) Station",
            "line_name": "Institutional Meal Trays",
            "status": "DOWNTIME",
            "uptime_percentage": 82.0,
            "current_temp_c": None,
            "power_draw_kwh": 0.4,
            "last_service": "2026-08-12",
            "spoilage_risk_alert": "Vacuum pump jam: 35 minutes offline. 180 hot trays buffering without sealing."
        }
    ]

    _MOCK_BATCHES: List[Dict[str, Any]] = [
        {
            "batch_id": "BATCH-FPU-801",
            "product_name": "Institutional Dal Fry Concentrate",
            "raw_material_input_kg": 450.0,
            "finished_output_kg": 418.0,
            "yield_percentage": 92.89,
            "material_loss_kg": 32.0,
            "material_loss_percentage": 7.11,
            "status": "OPTIMAL",
            "timestamp": "2026-09-08 14:30"
        },
        {
            "batch_id": "BATCH-FPU-802",
            "product_name": "Cooked Paneer Makhani Base",
            "raw_material_input_kg": 320.0,
            "finished_output_kg": 272.0,
            "yield_percentage": 85.00,
            "material_loss_kg": 48.0,
            "material_loss_percentage": 15.00,
            "status": "HIGH_LOSS",
            "timestamp": "2026-09-08 16:15"
        },
        {
            "batch_id": "BATCH-FPU-803",
            "product_name": "Steamed Sona Masoori Rice (Institutional)",
            "raw_material_input_kg": 500.0,
            "finished_output_kg": 485.0,
            "yield_percentage": 97.00,
            "material_loss_kg": 15.0,
            "material_loss_percentage": 3.00,
            "status": "OPTIMAL",
            "timestamp": "2026-09-08 18:45"
        }
    ]

    @classmethod
    def get_dashboard(cls) -> FPUDashboardData:
        total_raw = sum(b["raw_material_input_kg"] for b in cls._MOCK_BATCHES)
        total_finished = sum(b["finished_output_kg"] for b in cls._MOCK_BATCHES)
        total_loss = sum(b["material_loss_kg"] for b in cls._MOCK_BATCHES)
        overall_yield = round((total_finished / total_raw * 100.0), 2) if total_raw > 0 else 91.5

        downtimes = len([eq for eq in cls._MOCK_EQUIPMENT if eq["status"] in ["DOWNTIME", "WARNING"]])

        equipments = [EquipmentStatus(**eq) for eq in cls._MOCK_EQUIPMENT]
        batches = [BatchYieldRecord(**b) for b in cls._MOCK_BATCHES]

        anomalies = [
            EnergyAnomaly(
                sensor_id="PWR-COLD-B",
                location="Cold Storage Unit B Compressor",
                expected_kwh=4.2,
                actual_kwh=6.9,
                variance_percentage=64.29,
                anomaly_severity="CRITICAL",
                cause_inference="Compressor continuous duty cycle exceeding thermal set-point. Door gasket leaking or icing on evaporator coils."
            ),
            EnergyAnomaly(
                sensor_id="PWR-OVEN-01",
                location="Convection Oven Zone 2",
                expected_kwh=14.0,
                actual_kwh=14.2,
                variance_percentage=1.43,
                anomaly_severity="NORMAL",
                cause_inference="Operating within calibrated thermal envelope."
            )
        ]

        return FPUDashboardData(
            overall_yield_efficiency=overall_yield,
            total_raw_processed_today_kg=round(total_raw, 1),
            total_finished_yield_today_kg=round(total_finished, 1),
            total_waste_loss_today_kg=round(total_loss, 1),
            active_lines_count=4,
            active_downtime_alerts=downtimes,
            overproduction_alert_count=1,
            equipment_statuses=equipments,
            recent_batch_yields=batches,
            energy_anomalies=anomalies
        )

    @classmethod
    def log_batch(
        cls,
        product_name: str,
        raw_material_input_kg: float,
        finished_output_kg: float
    ) -> BatchYieldRecord:
        loss_kg = max(0.0, raw_material_input_kg - finished_output_kg)
        loss_pct = round((loss_kg / raw_material_input_kg * 100.0), 2) if raw_material_input_kg > 0 else 0.0
        yield_pct = round((finished_output_kg / raw_material_input_kg * 100.0), 2) if raw_material_input_kg > 0 else 0.0

        if loss_pct <= 5.0:
            status = "OPTIMAL"
        elif loss_pct <= 10.0:
            status = "ACCEPTABLE"
        elif loss_pct <= 18.0:
            status = "HIGH_LOSS"
        else:
            status = "CRITICAL_TRIM"

        new_record = {
            "batch_id": f"BATCH-FPU-{len(cls._MOCK_BATCHES) + 801}",
            "product_name": product_name,
            "raw_material_input_kg": raw_material_input_kg,
            "finished_output_kg": finished_output_kg,
            "yield_percentage": yield_pct,
            "material_loss_kg": round(loss_kg, 2),
            "material_loss_percentage": loss_pct,
            "status": status,
            "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
        }
        cls._MOCK_BATCHES.insert(0, new_record)
        return BatchYieldRecord(**new_record)
