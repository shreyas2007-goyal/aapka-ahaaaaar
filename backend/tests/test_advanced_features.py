from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_vision_qc_preset_sample():
    res = client.post("/api/vision/inspect", json={"sample_id": "sample-fresh-paneer"})
    assert res.status_code == 200
    data = res.json()
    assert data["freshness_score"] >= 80
    assert data["quality_grade"] == "GRADE_A"
    assert data["recommended_channel"] == "NGO_HUMAN"
    assert data["safe_window_hours"] > 0


def test_vision_qc_samples_list():
    res = client.get("/api/vision/samples")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 4


def test_fpu_dashboard_telemetry():
    res = client.get("/api/fpu/dashboard")
    assert res.status_code == 200
    data = res.json()
    assert "overall_yield_efficiency" in data
    assert len(data["equipment_statuses"]) >= 4
    assert len(data["energy_anomalies"]) >= 1


def test_fpu_batch_logging():
    res = client.post("/api/fpu/batch-log", json={
        "product_name": "Test Gravy Concentrate",
        "raw_material_input_kg": 200.0,
        "finished_output_kg": 185.0
    })
    assert res.status_code == 200
    data = res.json()
    assert data["yield_percentage"] > 90
    assert data["material_loss_kg"] == 15.0


def test_circular_marketplace():
    res = client.get("/api/circular/marketplace")
    assert res.status_code == 200
    data = res.json()
    assert data["total_active_listings"] >= 3
    assert len(data["listings"]) >= 3


def test_circular_claim():
    res = client.post("/api/circular/claim", json={
        "listing_id": "CIRC-B-101",
        "buyer_name": "Delhi Cloud Kitchens Co",
        "buyer_type": "COMMERCIAL_BUYER"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "RESERVED"


def test_recipe_planner_calculation():
    res = client.post("/api/planner/calculate-procurement", json={
        "menu_key": "north-indian-banquet",
        "headcount": 600,
        "buffer_percentage": 5.0
    })
    assert res.status_code == 200
    data = res.json()
    assert data["expected_headcount"] == 600
    assert data["total_meals_yielded"] > 500
    assert len(data["ingredients"]) >= 5


def test_cvrp_route_optimization():
    res = client.post("/api/routing/optimize-multidrop", json={
        "vehicle_id": "VAN-NCR-04",
        "capacity_meals": 600,
        "include_secondary": True
    })
    assert res.status_code == 200
    data = res.json()
    assert data["total_stops"] == 5
    assert data["golden_hour_compliance"] is True
    assert data["cold_chain_safe"] is True


def test_esg_compliance_report():
    res = client.get("/api/esg/report")
    assert res.status_code == 200
    data = res.json()
    assert data["ghg_scope3_avoided_tco2e"] > 0
    assert data["sebi_brsr_p6_compliance_status"] == "CERTIFIED_COMPLIANT"
    assert len(data["sdg_alignments"]) >= 3


def test_esg_export_html():
    res = client.get("/api/esg/export-html")
    assert res.status_code == 200
    assert "SEBI BRSR" in res.text
    assert "text/html" in res.headers["content-type"]
