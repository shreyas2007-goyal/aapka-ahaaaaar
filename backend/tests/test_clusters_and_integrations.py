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


def test_wedding_clusters_5km():
    res = client.get("/api/clusters/weddings")
    assert res.status_code == 200
    data = res.json()
    assert data["protocol"] == "CONCENTRIC_RING_WATERFALL_20KM_MAX"
    assert data["max_radius_ceiling_km"] == 20.0
    assert data["active_clusters_count"] >= 1
    zone = data["zones"][0]
    assert zone["radius_km"] == 5.0
    assert zone["nearby_ngos_count"] >= 1
    # Check that nearby NGOs are within 5 km
    for ngo in zone["nearby_ngos"]:
        assert ngo["distance_km"] <= 5.0


def test_5km_broadcast_simulation():
    req = {
        "event_id": "evt-2026-wedding",
        "surplus_meals": 120
    }
    res = client.post("/api/clusters/broadcast-5km", json=req)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["total_notified"] >= 1
    assert "dispatches" in data


def test_chained_percentage_allocation():
    req = {
        "event_id": "evt-2026-wedding",
        "total_surplus_meals": 100,
        "claims": [
            {"receiver_id": "rec-ngo-01", "receiver_name": "Aahar Mitra", "percentage": 20.0},
            {"receiver_id": "rec-shelter-02", "receiver_name": "Saket Shelter", "percentage": 25.0},
            {"receiver_id": "rec-ngo-03", "receiver_name": "Seva Rasoi", "percentage": 15.0},
        ]
    }
    res = client.post("/api/clusters/chained-allocation", json=req)
    assert res.status_code == 200
    data = res.json()
    assert data["total_surplus_meals"] == 100
    assert data["total_percentage_claimed"] == 60.0
    assert data["total_meals_allocated"] == 60
    assert data["meals_unclaimed_surplus"] == 40  # 40% remains in chain
    assert len(data["chain_steps"]) == 3
    assert data["chain_steps"][0]["meals_allocated"] == 20
    assert data["chain_steps"][1]["meals_allocated"] == 25
    assert data["chain_steps"][2]["meals_allocated"] == 15


def test_integrations_status():
    res = client.get("/api/integrations/status")
    assert res.status_code == 200
    data = res.json()
    assert data["whatsapp"]["status"] == "CONNECTED"
    assert data["telegram"]["status"] == "ONLINE"
    assert data["instagram"]["status"] == "SYNCED"


def test_whatsapp_webhook_simulation():
    payload = {
        "sender_phone": "+919811099887",
        "sender_name": "Grand Crystal Banquet Manager",
        "message_text": "लगभग 80 लोगों का शाकाहारी खाना (Veg Biryani) बचा है"
    }
    res = client.post("/api/integrations/whatsapp/webhook", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["source"] == "WHATSAPP"
    assert data["extracted_data"]["meals"] == 80
    assert data["extracted_data"]["vegetarian"] is True
    assert "Namaste" in data["bot_reply"]


def test_telegram_and_instagram_integrations():
    # Telegram broadcast
    tg_res = client.post("/api/integrations/telegram/broadcast", json={"batch_id": "AA-2026-00081"})
    assert tg_res.status_code == 200
    assert tg_res.json()["status"] == "BROADCAST_SENT"

    # Instagram story
    ig_res = client.post("/api/integrations/instagram/story", json={
        "batch_id": "AA-2026-00081",
        "donor_name": "Grand Crystal Banquet",
        "meals_rescued": 80
    })
    assert ig_res.status_code == 200
    assert ig_res.json()["meals_rescued"] == 80
    assert "80G-CSR-" in ig_res.json()["certificate_id"]


def test_concentric_radius_expansion_up_to_20km():
    # Test expansion to 10 km
    res_10 = client.post("/api/clusters/expand-radius", json={
        "event_id": "evt-2026-wedding",
        "target_radius_km": 10.0
    })
    assert res_10.status_code == 200
    data_10 = res_10.json()
    assert data_10["effective_radius_km"] == 10.0
    assert data_10["is_at_max_ceiling"] is False

    # Test expansion to 20 km (Maximum Ceiling)
    res_20 = client.post("/api/clusters/expand-radius", json={
        "event_id": "evt-2026-wedding",
        "target_radius_km": 20.0
    })
    assert res_20.status_code == 200
    data_20 = res_20.json()
    assert data_20["effective_radius_km"] == 20.0
    assert data_20["is_at_max_ceiling"] is True

    # Test that > 20 km is clamped to 20 km hard ceiling
    res_over = client.post("/api/clusters/expand-radius", json={
        "event_id": "evt-2026-wedding",
        "target_radius_km": 35.0
    })
    assert res_over.status_code == 200
    data_over = res_over.json()
    assert data_over["effective_radius_km"] == 20.0
    assert data_over["is_at_max_ceiling"] is True


def test_automated_ngo_voice_call():
    payload = {
        "phone_number": "+919871111223",
        "ngo_name": "Aahar Mitra Foundation (NGO A)",
        "event_id": "evt-2026-wedding",
        "surplus_meals": 100,
        "claimed_meals_requested": 20
    }
    res = client.post("/api/clusters/trigger-voice-call", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["target_phone"] == "+919871111223"
    assert data["call_status"] == "COMPLETED"
    assert data["claimed_percentage"] == 20.0
    assert data["claimed_meals"] == 20
    assert data["remaining_unclaimed_meals"] == 80
    assert "नमस्ते" in data["hindi_ivr_prompt"]
    assert "आहार" in data["ivr_script"]


def test_time_gated_concentric_protocol():
    # Minute 0: Ring 1 (0-5 km) active
    res_0 = client.post("/api/clusters/time-gated-cascade", json={
        "event_id": "evt-2026-wedding",
        "elapsed_minutes": 0.0,
        "surplus_meals": 100
    })
    assert res_0.status_code == 200
    data_0 = res_0.json()
    assert data_0["status"]["active_tier"] == 1
    assert "0 – 5 km" in data_0["status"]["ring_label"]
    assert data_0["lifecycle_state"] == "WAITING_RING_ACCEPTANCE"

    # Minute 12: Ring 2 (5-10 km) active
    res_12 = client.post("/api/clusters/time-gated-cascade", json={
        "event_id": "evt-2026-wedding",
        "elapsed_minutes": 12.0,
        "surplus_meals": 100
    })
    assert res_12.status_code == 200
    data_12 = res_12.json()
    assert data_12["status"]["active_tier"] == 2
    assert "5 – 10 km" in data_12["status"]["ring_label"]

    # Acceptance in active ring halts escalation
    res_accept = client.post("/api/clusters/time-gated-cascade", json={
        "event_id": "evt-2026-wedding",
        "elapsed_minutes": 5.0,
        "surplus_meals": 100,
        "accepted_in_active_ring": True
    })
    assert res_accept.status_code == 200
    data_accept = res_accept.json()
    assert data_accept["escalation_halted"] is True
    assert data_accept["lifecycle_state"] == "PACKING_AND_TRANSFER_IN_PROGRESS"
    assert "packed into thermal cambros" in data_accept["message"]


def test_cloud_kitchens_network_feed():
    res = client.get("/api/restaurants/cloud-kitchens-network")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "LIVE_FEED_ACTIVE"
    assert data["active_hubs_count"] >= 3
    assert len(data["facilities"]) >= 3
    rebel = [f for f in data["facilities"] if "Rebel" in f["name"]][0]
    assert rebel["available_surplus_meals"] == 35


def test_multi_donor_surplus_pooling():
    payload = {
        "base_donor_name": "Grand Crystal Banquet",
        "base_meals_available": 50,
        "target_demand_meals": 100,
        "top_up_sources": [
            {
                "donor_id": "org-cloud-01",
                "donor_name": "Rebel Foods Cloud Hub",
                "donor_type": "CLOUD_KITCHEN",
                "meals_contributed": 35,
                "food_summary": "15x Veg Biryani, 12x Paneer Wraps",
                "distance_from_route_km": 1.4
            },
            {
                "donor_id": "org-restaurant-01",
                "donor_name": "The Saffron Bistro",
                "donor_type": "PARTNER_RESTAURANT",
                "meals_contributed": 25,
                "food_summary": "10x Paneer Butter Masala, 15x Rotis",
                "distance_from_route_km": 1.9
            }
        ],
        "receiver_id": "rec-ngo-01",
        "receiver_name": "Aahar Mitra Foundation"
    }

    res = client.post("/api/restaurants/pool-donations", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["total_pooled_meals"] == 110
    assert data["deficit_resolved"] is True
    assert data["fulfillment_percentage"] == 100.0
    assert len(data["pickup_itinerary"]) == 3  # Banquet + 2 Top-ups
    assert data["delivery_destination"]["meals_delivered"] == 110



