import pytest
from fastapi.testclient import TestClient
from backend.app.database import Base, engine, SessionLocal
from backend.app.seed import seed_database
from backend.main import app


@pytest.fixture(scope="module", autouse=True)
def setup_test_environment():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db, reset=True)
    db.close()
    yield


client = TestClient(app)


def test_root_endpoint():
    res = client.get("/")
    assert res.status_code == 200
    data = res.json()
    assert data["system"] == "Aapka Aahar"
    assert data["status"] == "OPERATIONAL"


def test_ai_extraction_api():
    payload = {"text": "Around 80 plates of veg biryani and dal are left."}
    res = client.post("/api/ai/extract", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["estimated_meals"] == 80
    assert data["vegetarian"] is True
    assert data["confidence"] >= 0.85


def test_ai_vision_api():
    res = client.post("/api/ai/vision", json={"dish_category_hint": "Banquet Buffet"})
    assert res.status_code == 200
    data = res.json()
    assert len(data["detected_trays"]) >= 2
    assert "NON-CERTIFYING" in data["food_safety_disclaimer"]


def test_prediction_forecast_api():
    payload = {
        "expected_guests": 800,
        "actual_guests": 670,
        "food_prepared_meals": 850,
        "event_type": "WEDDING",
        "elapsed_minutes": 180
    }
    res = client.post("/api/prediction/forecast", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["ml_predicted_surplus"] > 0
    assert data["prediction_range_min"] < data["prediction_range_max"]


def test_surplus_and_matching_flow():
    # 1. Fetch batches
    batches_res = client.get("/api/surplus")
    assert batches_res.status_code == 200
    batches = batches_res.json()
    assert len(batches) > 0

    batch_id = next(b["id"] for b in batches if b["estimated_meals"] == 80)

    # 2. Get Matches
    matches_res = client.get(f"/api/matching/{batch_id}")
    assert matches_res.status_code == 200
    match_data = matches_res.json()
    assert len(match_data["matches"]) >= 2

    # 3. Confirm Allocation
    alloc_payload = {
        "batch_id": batch_id,
        "allocations": [
            {"receiver_id": "rec-ngo-01", "meals": 50},
            {"receiver_id": "rec-shelter-02", "meals": 30}
        ]
    }
    alloc_res = client.post("/api/matching/allocate", json=alloc_payload)
    assert alloc_res.status_code == 200

    # 4. Create Dispatch
    disp_res = client.post("/api/dispatch", json={"batch_id": batch_id, "volunteer_id": "vol-01"})
    assert disp_res.status_code == 200
    disp_data = disp_res.json()
    assert len(disp_data["waypoints"]) >= 3

    # 5. Check Analytics
    analytics_res = client.get("/api/analytics")
    assert analytics_res.status_code == 200
    analytics_data = analytics_res.json()
    assert "total_meals_rescued_today" in analytics_data


def test_full_demo_runner_endpoint():
    res = client.post("/api/demo/run")
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["status"] == "DELIVERED"
    assert data["meals_rescued"] == 80


def test_ivr_phone_intake_and_dashboard_reflection():
    sim_payload = {
        "caller_phone": "+91 98765 43210",
        "location": "Grand Crystal Banquet, Haldwani",
        "food_description": "Veg Biryani & Dal Makhani",
        "estimated_meals": 65,
        "language": "hi"
    }
    res = client.post("/api/ivr/simulate", json=sim_payload)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    batch_id = data["batch_id"]
    assert "AA-" in batch_id
    assert data["call"]["estimated_meals"] == 65
    assert data["call"]["location_text"] == "Grand Crystal Banquet, Haldwani"

    # Verify calls list
    calls_res = client.get("/api/ivr/calls")
    assert calls_res.status_code == 200
    calls = calls_res.json()
    assert len(calls) > 0
    assert calls[0]["location_text"] == "Grand Crystal Banquet, Haldwani"

    # Verify TwiML voice greeting
    twiml_res = client.post("/api/ivr/voice")
    assert twiml_res.status_code == 200
    assert "नमस्ते" in twiml_res.text


def test_delivery_mode_dispatch():
    # Test Platform Delivery (Charges Apply)
    disp1 = client.post("/api/dispatch", json={
        "batch_id": "AA-2026-00081",
        "volunteer_id": "vol-01",
        "delivery_mode": "PLATFORM_DELIVERY"
    })
    assert disp1.status_code == 200
    assert disp1.json()["delivery_mode"] == "PLATFORM_DELIVERY"

    # Test NGO Self Pick-up (Free)
    disp2 = client.post("/api/dispatch", json={
        "batch_id": "AA-2026-00081",
        "volunteer_id": "vol-01",
        "delivery_mode": "NGO_SELF_PICKUP"
    })
    assert disp2.status_code == 200
    assert disp2.json()["delivery_mode"] == "NGO_SELF_PICKUP"

    # Test Third-Party Pick-up
    disp3 = client.post("/api/dispatch", json={
        "batch_id": "AA-2026-00081",
        "volunteer_id": "vol-01",
        "delivery_mode": "THIRD_PARTY_PICKUP"
    })
    assert disp3.status_code == 200
    assert disp3.json()["delivery_mode"] == "THIRD_PARTY_PICKUP"

