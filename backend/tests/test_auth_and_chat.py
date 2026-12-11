import pytest
from fastapi.testclient import TestClient
from backend.app.database import Base, engine, SessionLocal
from backend.app.seed import seed_database
from backend.main import app


@pytest.fixture(scope="module", autouse=True)
def setup_test_env():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db, reset=True)
    db.close()
    yield


client = TestClient(app)


def test_auth_login_accounts():
    # 1. Admin Login
    res_admin = client.post("/api/auth/login", json={"email": "ops@aapkaaahar.in"})
    assert res_admin.status_code == 200
    data_admin = res_admin.json()
    assert data_admin["role"] == "ADMIN"
    assert data_admin["token"].startswith("tk-aahar-")

    # 2. Donor Login
    res_donor = client.post("/api/auth/login", json={"email": "banquet@crystalgrand.in"})
    assert res_donor.status_code == 200
    data_donor = res_donor.json()
    assert data_donor["role"] == "DONOR"
    assert "Grand Crystal Banquet" in data_donor["organization_name"]

    # 3. Receiver Login
    res_rec = client.post("/api/auth/login", json={"email": "sunita@aaharmitra.org"})
    assert res_rec.status_code == 200
    assert res_rec.json()["role"] == "RECEIVER"

    # 4. Volunteer Login
    res_vol = client.post("/api/auth/login", json={"email": "rahul.rescue@aahar.org"})
    assert res_vol.status_code == 200
    assert res_vol.json()["role"] == "VOLUNTEER"


def test_auth_demo_users_endpoint():
    res = client.get("/api/auth/demo-users")
    assert res.status_code == 200
    users = res.json()
    assert len(users) == 4
    roles = [u["role"] for u in users]
    assert "ADMIN" in roles
    assert "DONOR" in roles


def test_chat_surplus_intake_hindi():
    msg = {"message": "लगभग 70 लोगों का शाकाहारी खाना (Veg Biryani) बचा है, pickup तुरंत हो सकता है"}
    res = client.post("/api/chat", json=msg)
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "REPORT_SURPLUS"
    assert data["detected_language"] == "Hindi"
    assert data["action"] is not None
    assert data["action"]["action_type"] == "CONFIRM_SURPLUS"
    assert data["structured_data"]["meals"] == 70
    assert data["structured_data"]["vegetarian"] is True


def test_chat_status_query():
    msg = {"message": "What is the status of batch AA-2026-00081?"}
    res = client.post("/api/chat", json=msg)
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "STATUS_QUERY"
    assert "AA-2026-00081" in data["reply"]
    assert data["action"]["action_type"] == "VIEW_BATCH"


def test_chat_models_list():
    res = client.get("/api/chat/models")
    assert res.status_code == 200
    data = res.json()
    models = data["models"]
    assert len(models) >= 3
    ids = [m["id"] for m in models]
    assert "llama-3.1-8b-instant" in ids
    assert "llama3.1:8b" in ids
    assert "local-10b-neural" in ids


def test_chat_test_connection():
    # Test local provider ping
    res = client.post("/api/chat/test-connection", json={
        "provider": "local",
        "model_name": "local-10b-neural"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert "active" in data["message"].lower()

    # Test groq without key returns false
    res_no_key = client.post("/api/chat/test-connection", json={
        "provider": "groq",
        "model_name": "llama-3.1-8b-instant"
    })
    assert res_no_key.status_code == 200
    assert res_no_key.json()["success"] is False


def test_chat_metrics_query():
    msg = {"message": "How many meals did we rescue today?"}
    res = client.post("/api/chat", json=msg)
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "METRICS_QUERY"
    assert "Meals Rescued" in data["reply"]


def test_events_endpoint():
    # 1. List events
    res = client.get("/api/events")
    assert res.status_code == 200
    events = res.json()
    assert len(events) >= 1

    # 2. Create new event
    new_evt = {
        "donor_id": "org-banquet-01",
        "event_name": "Test Wedding Reception",
        "event_type": "WEDDING",
        "expected_guests": 500,
        "actual_guests": 420,
        "food_prepared_meals": 550,
        "menu_description": "Paneer, Dal, Pulao"
    }
    create_res = client.post("/api/events", json=new_evt)
    assert create_res.status_code == 200
    assert create_res.json()["event_name"] == "Test Wedding Reception"


def test_receivers_endpoint():
    # 1. List receivers
    res = client.get("/api/receivers")
    assert res.status_code == 200
    receivers = res.json()
    assert len(receivers) >= 2

    # 2. Update demand
    ngo_id = "rec-ngo-01"
    update_res = client.put(f"/api/receivers/{ngo_id}/demand", json={
        "demand_meals": 65,
        "capacity_meals": 90,
        "vegetarian_only": True,
        "has_vehicle": True,
        "is_active": True
    })
    assert update_res.status_code == 200
    assert update_res.json()["demand_meals"] == 65

