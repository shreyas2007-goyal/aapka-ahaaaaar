import datetime
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from backend.app.models.entities import TemperatureRecord, FoodBatch, Organization
from backend.app.schemas.schemas import IoTRecordResponse, IoTTemperatureInput


class IoTTemperatureEngine:
    """
    IoT Temperature Monitor Engine for Aapka Aahar.
    Clearly labeled: SIMULATED IOT DEVICE
    Simulates telemetry from Smart IoT Node + DS18B20 digital temperature probe.
    Monitors hot-holding threshold (>60°C) and cold-chain compliance.
    """

    HOT_HOLDING_THRESHOLD_C = 60.0  # FSSAI / WHO hot-holding minimum
    COLD_HOLDING_THRESHOLD_C = 5.0  # Cold chain maximum

    @classmethod
    def evaluate_safety_zone(cls, temp_c: float) -> bool:
        # Safe if hot-held >= 60°C OR refrigerated <= 5°C
        return temp_c >= cls.HOT_HOLDING_THRESHOLD_C or temp_c <= cls.COLD_HOLDING_THRESHOLD_C

    @classmethod
    def get_status_label(cls, temp_c: float) -> str:
        if temp_c >= cls.HOT_HOLDING_THRESHOLD_C:
            return "HOT_HOLDING_SAFE (>60°C)"
        elif temp_c <= cls.COLD_HOLDING_THRESHOLD_C:
            return "COLD_CHAIN_SAFE (<5°C)"
        else:
            return "TEMPERATURE_DANGER_ZONE (5°C - 60°C) — URGENCY INCREASED"

    @classmethod
    def record_reading(cls, db: Session, input_data: IoTTemperatureInput) -> TemperatureRecord:
        is_safe = cls.evaluate_safety_zone(input_data.temperature_celsius)
        rec = TemperatureRecord(
            batch_id=input_data.batch_id,
            device_id=input_data.device_id,
            sensor_type="DS18B20_PROBE",
            temperature_celsius=input_data.temperature_celsius,
            is_safe_zone=is_safe,
            timestamp=datetime.datetime.utcnow(),
            is_simulated=True
        )
        db.add(rec)

        # If temperature drops below 55°C, escalate batch urgency
        batch = db.query(FoodBatch).filter(FoodBatch.id == input_data.batch_id).first()
        if batch and input_data.temperature_celsius < 58.0:
            batch.urgency = "CRITICAL"
            batch.safety_status = "REQUIRES_REVIEW"
            batch.safety_notes = f"Notice: Temperature dropped to {input_data.temperature_celsius}°C. Prioritize dispatch immediately."

        db.commit()
        db.refresh(rec)
        return rec

    @classmethod
    def get_batch_telemetry(cls, db: Session, batch_id: str) -> List[IoTRecordResponse]:
        # Ensure simulated telemetry readings exist for this batch
        existing_count = db.query(TemperatureRecord).filter(TemperatureRecord.batch_id == batch_id).count()
        if existing_count == 0:
            cls.seed_simulated_readings(db, batch_id)

        records = db.query(TemperatureRecord).filter(
            TemperatureRecord.batch_id == batch_id
        ).order_by(TemperatureRecord.timestamp.asc()).all()

        results = []
        for r in records:
            results.append(
                IoTRecordResponse(
                    id=r.id,
                    batch_id=r.batch_id,
                    device_id=r.device_id,
                    temperature_celsius=r.temperature_celsius,
                    is_safe_zone=r.is_safe_zone,
                    timestamp=r.timestamp,
                    status_label=cls.get_status_label(r.temperature_celsius),
                    is_simulated=True
                )
            )
        return results

    @classmethod
    def get_all_devices(cls, db: Session) -> List[Dict[str, Any]]:
        """
        Returns list of active IoT hardware stations dynamically anchored to all live database batches
        across Uttarakhand (Haldwani & Nainital) and Delhi NCR venues.
        """
        batches = db.query(FoodBatch).all()
        if not batches:
            return cls._get_fallback_devices()

        devices = []
        for idx, b in enumerate(batches, 1):
            cls.seed_simulated_readings(db, b.id)
            latest_rec = db.query(TemperatureRecord).filter(
                TemperatureRecord.batch_id == b.id
            ).order_by(TemperatureRecord.timestamp.desc()).first()

            temp = latest_rec.temperature_celsius if latest_rec else 62.4
            donor = db.query(Organization).filter(Organization.id == b.donor_id).first()

            is_uttarakhand = bool(donor and donor.state and "Uttarakhand" in donor.state) or ("UK" in b.id)
            prefix = "IOT-UK" if is_uttarakhand else "IOT-DL"
            device_id = f"{prefix}-{b.id.replace('AA-2026-', '')[:6]}"

            weight_kg = round(b.estimated_meals * 0.28, 1)
            alerts = []
            if temp < cls.HOT_HOLDING_THRESHOLD_C:
                alerts.append(f"TEMPERATURE_DROPPING_WARNING: {temp}°C is below FSSAI 60°C hot-holding limit")

            devices.append({
                "device_id": device_id,
                "hardware_model": "Smart IoT Node + DS18B20 Waterproof Probe + HX711 Load Cell",
                "venue_name": donor.name if donor else "Banquet Partner Venue",
                "venue_id": donor.id if donor else f"ven-{idx:02d}",
                "organization_name": donor.name if donor else "Banquet & Hospitality Partner",
                "city": donor.city if donor else ("Haldwani" if is_uttarakhand else "New Delhi"),
                "state": donor.state if donor else ("Uttarakhand" if is_uttarakhand else "Delhi"),
                "address": donor.address if donor else "",
                "status": "ONLINE",
                "temperature_celsius": temp,
                "measured_weight_kg": weight_kg,
                "equivalent_meals": b.estimated_meals,
                "food_name": b.food_name,
                "battery_level_pct": 94 + (idx % 6),
                "power_source": "LiFePO4 Solar / Battery (Mountain Station)" if is_uttarakhand else "AC Mains (UPS Backup)",
                "wifi_rssi_dbm": -52 - (idx % 12),
                "sensor_health": "OPTIMAL",
                "monitored_batch_id": b.id,
                "batch_status": b.status,
                "last_sync": "1 min ago",
                "telemetry_source": "Demo Sensor (Simulated)",
                "is_simulated": True,
                "active_alerts": alerts,
            })

        return devices

    @classmethod
    def seed_simulated_readings(cls, db: Session, batch_id: str):
        """Generates realistic 5-point temperature cooling curve for any batch in the database."""
        existing = db.query(TemperatureRecord).filter(TemperatureRecord.batch_id == batch_id).count()
        if existing > 0:
            return

        now = datetime.datetime.utcnow()
        # Realistic cooling curve from freshly prepared 68°C down towards ~57°C
        sample_curve = [
            (now - datetime.timedelta(minutes=60), 68.4),
            (now - datetime.timedelta(minutes=45), 65.1),
            (now - datetime.timedelta(minutes=30), 62.3),
            (now - datetime.timedelta(minutes=15), 59.6),
            (now - datetime.timedelta(minutes=2), 57.2),
        ]

        for ts, temp in sample_curve:
            is_safe = temp >= cls.HOT_HOLDING_THRESHOLD_C
            db.add(TemperatureRecord(
                batch_id=batch_id,
                device_id=f"IOT-SENS-{batch_id[-4:]}",
                sensor_type="DS18B20_DIGITAL",
                temperature_celsius=temp,
                is_safe_zone=is_safe,
                timestamp=ts,
                is_simulated=True
            ))
        db.commit()

    @classmethod
    def _get_fallback_devices(cls) -> List[Dict[str, Any]]:
        return [
            {
                "device_id": "IOT-AA-001",
                "hardware_model": "Smart IoT Node + DS18B20 + HX711 Load Cell",
                "venue_name": "Grand Crystal Banquet (South Delhi)",
                "venue_id": "ven-01",
                "organization_name": "Grand Crystal Banquet & Convention",
                "city": "New Delhi",
                "state": "Delhi",
                "status": "ONLINE",
                "temperature_celsius": 58.4,
                "measured_weight_kg": 8.4,
                "equivalent_meals": 52,
                "battery_level_pct": 98,
                "power_source": "AC Mains (UPS Backup)",
                "wifi_rssi_dbm": -58,
                "sensor_health": "OPTIMAL",
                "monitored_batch_id": "AA-2026-00081",
                "last_sync": "1 min ago",
                "telemetry_source": "Demo Sensor (Simulated)",
                "is_simulated": True,
                "active_alerts": ["TEMPERATURE_DROPPING_WARNING: 58.4°C is below 60°C hot-holding limit"],
            }
        ]
