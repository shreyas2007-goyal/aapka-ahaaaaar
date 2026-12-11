import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.app.database import Base
from backend.app.models.entities import FoodBatch, Organization, ReceiverDemand, Volunteer
from backend.app.ai.extractor import AIExtractionEngine
from backend.app.matching.engine import SmartMatchingEngine, haversine_distance
from backend.app.matching.allocation import AllocationEngine
from backend.app.schemas.schemas import ExecuteAllocationRequest, AllocationItem, QRScanRequest
from backend.app.routing.engine import RouteOptimizationEngine
from backend.app.safety.passport import FoodPassportEngine
from backend.app.seed import seed_database


def get_test_db():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    seed_database(db, reset=True)
    return db


def test_ai_extraction_hindi():
    """Test Hindi extraction: लगभग 50 लोगों का खाना बचा है, सब vegetarian है."""
    text = "लगभग 50 लोगों का खाना बचा है, सब vegetarian है."
    res = AIExtractionEngine.process_text(text)
    assert res.estimated_meals == 50
    assert res.vegetarian is True
    assert res.detected_language == "Hindi"
    assert res.confidence >= 0.85


def test_ai_extraction_english():
    """Test English extraction: Around 80 plates of veg biryani and dal are left."""
    text = "Around 80 plates of veg biryani and dal are left."
    res = AIExtractionEngine.process_text(text)
    assert res.estimated_meals == 80
    assert res.vegetarian is True
    assert res.detected_language == "English"
    assert any("Biryani" in it.name for it in res.food_items)


def test_ai_extraction_hinglish():
    """Test Hinglish extraction: 60 logon ka khana bacha hai, pickup abhi ho sakta hai."""
    text = "60 logon ka khana bacha hai, pickup abhi ho sakta hai."
    res = AIExtractionEngine.process_text(text)
    assert res.estimated_meals == 60
    assert res.ready_for_pickup is True
    assert res.detected_language == "Hinglish"


def test_smart_matching_and_allocation():
    """Test 7-factor scoring and 80 meals allocation (50 to NGO A + 30 to Shelter B)."""
    db = get_test_db()
    batch = db.query(FoodBatch).filter(FoodBatch.id == "AA-2026-00081").first()
    assert batch is not None

    match_res = SmartMatchingEngine.match_batch(db, batch)
    assert len(match_res.matches) >= 2
    # First match should be highest score (NGO A or Shelter B)
    top_match = match_res.matches[0]
    assert top_match.match_score >= 80.0
    assert "Demand (30%)" in top_match.score_breakdown

    # Execute Allocation
    alloc_req = ExecuteAllocationRequest(
        batch_id=batch.id,
        allocations=[
            AllocationItem(receiver_id="rec-ngo-01", meals=50),
            AllocationItem(receiver_id="rec-shelter-02", meals=30),
        ]
    )
    allocs = AllocationEngine.execute_allocation(db, alloc_req)
    assert len(allocs) == 2
    assert sum(a.allocated_meals for a in allocs) == 80
    assert batch.status == "MATCHED"


def test_qr_food_passport_tamper_and_reuse():
    """Test QR Food Passport single-use verification and prevention of reuse post-delivery."""
    db = get_test_db()
    batch = db.query(FoodBatch).filter(FoodBatch.id == "AA-2026-00081").first()

    passport = FoodPassportEngine.generate_passport(db, batch)
    assert passport.token.startswith("AA-2026-")

    # 1. Pickup scan
    scan_pickup = FoodPassportEngine.verify_and_scan(db, QRScanRequest(
        token=passport.token,
        scanned_by="Volunteer Rahul",
        scan_type="PICKUP"
    ))
    assert scan_pickup.success is True
    assert scan_pickup.verification_result == "VALID"
    assert batch.status == "PICKED_UP"

    # 2. Delivery scan
    scan_delivery = FoodPassportEngine.verify_and_scan(db, QRScanRequest(
        token=passport.token,
        scanned_by="Shelter Admin",
        scan_type="DELIVERY"
    ))
    assert scan_delivery.success is True
    assert scan_delivery.verification_result == "VALID"
    assert batch.status == "DELIVERED"
    assert passport.is_consumed is True

    # 3. Duplicate scan attempt after delivery
    scan_reuse = FoodPassportEngine.verify_and_scan(db, QRScanRequest(
        token=passport.token,
        scanned_by="Intruder",
        scan_type="DELIVERY"
    ))
    assert scan_reuse.success is False
    assert scan_reuse.verification_result == "DUPLICATE_DELIVERY"
    assert scan_reuse.tamper_status == "BLOCKED_REUSE"


def test_route_waypoints_calculation():
    """Test waypoint generation and realistic travel times in Delhi."""
    db = get_test_db()
    batch = db.query(FoodBatch).filter(FoodBatch.id == "AA-2026-00081").first()
    volunteer = db.query(Volunteer).filter(Volunteer.id == "vol-01").first()

    allocs = [
        AllocationItem(receiver_id="rec-ngo-01", meals=50),
        AllocationItem(receiver_id="rec-shelter-02", meals=30),
    ]
    from backend.app.models.entities import Allocation
    al_objects = [
        Allocation(id="A1", batch_id=batch.id, receiver_id="rec-ngo-01", allocated_meals=50),
        Allocation(id="A2", batch_id=batch.id, receiver_id="rec-shelter-02", allocated_meals=30),
    ]

    route = RouteOptimizationEngine.calculate_dispatch_route(db, batch, volunteer, al_objects)
    assert route.total_distance_km > 0
    assert route.total_duration_minutes > 15
    assert len(route.waypoints) >= 3  # Origin pickup + 2 delivery stops
