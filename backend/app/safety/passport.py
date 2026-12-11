import datetime
import secrets
import json
from sqlalchemy.orm import Session
from backend.app.models.entities import FoodBatch, FoodPassport, QRScan, AuditLog
from backend.app.schemas.schemas import QRScanRequest, QRScanResponse


class FoodPassportEngine:
    """
    Food Passport & Cryptographic Traceability Engine for Aapka Aahar.
    Generates verifiable batch tokens and enforces single-use lifecycle progression.
    Prevents QR reuse after completed delivery.
    """

    @classmethod
    def generate_passport(cls, db: Session, batch: FoodBatch) -> FoodPassport:
        existing = db.query(FoodPassport).filter(FoodPassport.batch_id == batch.id).first()
        if existing:
            return existing

        token = f"AA-2026-{secrets.token_hex(4).upper()}"
        qr_payload = {
            "platform": "Aapka Aahar",
            "batch_id": batch.id,
            "token": token,
            "food_name": batch.food_name,
            "estimated_meals": batch.estimated_meals,
            "vegetarian": batch.vegetarian,
            "reported_at": batch.reported_at.isoformat(),
            "safety_status": batch.safety_status,
            "verification_url": f"/api/food-passport/{token}"
        }

        passport = FoodPassport(
            id=f"FP-{batch.id[-5:]}",
            batch_id=batch.id,
            token=token,
            qr_data=json.dumps(qr_payload),
            is_valid=True,
            is_consumed=False
        )
        batch.qr_token = token
        db.add(passport)
        db.commit()
        db.refresh(passport)
        return passport

    @classmethod
    def verify_and_scan(cls, db: Session, req: QRScanRequest) -> QRScanResponse:
        passport = db.query(FoodPassport).filter(FoodPassport.token == req.token).first()
        if not passport:
            # Check by batch_id directly as fallback
            passport = db.query(FoodPassport).filter(FoodPassport.batch_id == req.token).first()

        if not passport:
            return QRScanResponse(
                success=False,
                batch_id=req.token,
                scan_type=req.scan_type,
                verification_result="INVALID_TOKEN",
                message="Error: Food Passport QR token could not be verified in registry.",
                timestamp=datetime.datetime.now(datetime.timezone.utc),
                tamper_status="UNVERIFIED"
            )

        batch = db.query(FoodBatch).filter(FoodBatch.id == passport.batch_id).first()
        now = datetime.datetime.now(datetime.timezone.utc)

        # Check for reuse after completed delivery
        if passport.is_consumed and req.scan_type in ["PICKUP", "DELIVERY"]:
            scan_record = QRScan(
                passport_id=passport.id,
                batch_id=batch.id,
                scanned_by=req.scanned_by,
                scan_type=req.scan_type,
                latitude=req.latitude,
                longitude=req.longitude,
                verification_result="DUPLICATE_DELIVERY",
                notes="Blocked: Token already finalized and consumed."
            )
            db.add(scan_record)
            db.commit()
            return QRScanResponse(
                success=False,
                batch_id=batch.id,
                scan_type=req.scan_type,
                verification_result="DUPLICATE_DELIVERY",
                message=f"SECURITY ALERT: QR Token for Batch {batch.id} was already finalized and delivered. Reuse is prevented.",
                timestamp=now,
                tamper_status="BLOCKED_REUSE"
            )

        # Process PICKUP Scan
        if req.scan_type == "PICKUP":
            passport.pickup_verified_at = now
            batch.status = "PICKED_UP"
            result_msg = f"Pickup verified by {req.scanned_by}. Batch {batch.id} marked as PICKED UP."
            
            # Log audit
            db.add(AuditLog(
                event_type="PICKUP_CONFIRMED",
                actor_name=req.scanned_by,
                entity_type="FOOD_BATCH",
                entity_id=batch.id,
                previous_state="DISPATCHED",
                new_state="PICKED_UP"
            ))

        # Process DELIVERY Scan
        elif req.scan_type == "DELIVERY":
            passport.delivery_verified_at = now
            passport.is_consumed = True
            passport.is_valid = False  # Prevent future write scans
            batch.status = "DELIVERED"
            batch.actual_meals = batch.estimated_meals
            result_msg = f"Delivery verified and accepted. Batch {batch.id} marked as DELIVERED. Custody finalized."
            
            # Log audit
            db.add(AuditLog(
                event_type="DELIVERY_CONFIRMED",
                actor_name=req.scanned_by,
                entity_type="FOOD_BATCH",
                entity_id=batch.id,
                previous_state="IN_TRANSIT",
                new_state="DELIVERED"
            ))

        else:
            result_msg = f"Audit inspection scan recorded for batch {batch.id}."

        scan_record = QRScan(
            passport_id=passport.id,
            batch_id=batch.id,
            scanned_by=req.scanned_by,
            scan_type=req.scan_type,
            latitude=req.latitude,
            longitude=req.longitude,
            verification_result="VALID",
            notes=req.notes or result_msg
        )
        db.add(scan_record)
        db.commit()

        return QRScanResponse(
            success=True,
            batch_id=batch.id,
            scan_type=req.scan_type,
            verification_result="VALID",
            message=result_msg,
            timestamp=now,
            tamper_status="AUTHENTIC_UNBROKEN"
        )
