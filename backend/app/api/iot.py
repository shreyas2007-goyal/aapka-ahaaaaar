from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.schemas.schemas import IoTRecordResponse, IoTTemperatureInput
from backend.app.iot.simulator import IoTTemperatureEngine

router = APIRouter(prefix="/api/iot", tags=["IoT Temperature Telemetry"])


@router.get("/devices/all")
def get_all_iot_devices(db: Session = Depends(get_db)):
    """
    Returns list of all active IoT hardware stations across connected partner venues.
    Includes temperature, load-cell weight, battery, Wi-Fi RSSI, and sensor health.
    """
    return IoTTemperatureEngine.get_all_devices(db)


@router.get("/{batch_id}", response_model=List[IoTRecordResponse])
def get_batch_iot_readings(batch_id: str, db: Session = Depends(get_db)):
    """
    Returns time-series telemetry from the smart IoT temperature sensor.
    Clearly labeled SIMULATED IOT DEVICE.
    """
    return IoTTemperatureEngine.get_batch_telemetry(db, batch_id)


@router.post("/temperature", response_model=IoTRecordResponse)
def ingest_temperature(input_data: IoTTemperatureInput, db: Session = Depends(get_db)):
    """
    Ingests sensor reading from smart IoT hardware probe (DS18B20).
    Evaluates hot-holding (>60°C) or cold-holding (<5°C) threshold.
    """
    rec = IoTTemperatureEngine.record_reading(db, input_data)
    return IoTRecordResponse(
        id=rec.id,
        batch_id=rec.batch_id,
        device_id=rec.device_id,
        temperature_celsius=rec.temperature_celsius,
        is_safe_zone=rec.is_safe_zone,
        timestamp=rec.timestamp,
        status_label=IoTTemperatureEngine.get_status_label(rec.temperature_celsius),
        is_simulated=True
    )
