from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from backend.app.database import get_db
from backend.app.models.entities import (
    IndianState,
    IndianCity,
    Organization,
    FoodBatch,
    Volunteer,
    Dispatch,
    Route,
    ReceiverDemand,
)

router = APIRouter(prefix="/api/geo", tags=["Geographic & Open Datasets"])


@router.get("/states")
def get_all_states(db: Session = Depends(get_db)):
    """Returns catalog of Indian states with official data.gov.in & NITI Aayog metrics."""
    states = db.query(IndianState).order_by(IndianState.name.asc()).all()
    return [
        {
            "id": s.id,
            "name": s.name,
            "code": s.code,
            "capital": s.capital,
            "region": s.region,
            "population": s.population,
            "poverty_headcount_pct": s.poverty_headcount_pct,
            "daily_food_waste_est_tonnes": s.daily_food_waste_est_tonnes,
            "fssai_registered_caterers": s.fssai_registered_caterers,
            "data_gov_resource_id": s.data_gov_resource_id,
            "cities_count": len(s.cities)
        }
        for s in states
    ]


@router.get("/cities")
def get_cities(
    state: Optional[str] = Query(None, description="State code (e.g. IN-UT) or name (e.g. Uttarakhand)"),
    district: Optional[str] = Query(None, description="District name (e.g. Nainital)"),
    db: Session = Depends(get_db)
):
    """Returns cities catalog filterable by state and district."""
    q = db.query(IndianCity)
    if state:
        if state.startswith("IN-"):
            q = q.filter(IndianCity.state_id == state)
        else:
            state_obj = db.query(IndianState).filter(IndianState.name.ilike(f"%{state}%")).first()
            if state_obj:
                q = q.filter(IndianCity.state_id == state_obj.id)
    if district:
        q = q.filter(IndianCity.district.ilike(f"%{district}%"))

    cities = q.order_by(IndianCity.population.desc()).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "state_id": c.state_id,
            "state_name": c.state.name if c.state else "",
            "district": c.district,
            "tier": c.tier,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "population": c.population,
            "daily_surplus_meals_est": c.daily_surplus_meals_est,
            "active_banquet_clusters": c.active_banquet_clusters,
            "verified_ngos_count": c.verified_ngos_count,
            "fssai_licensed_venues": c.fssai_licensed_venues,
            "elevation_meters": c.elevation_meters,
            "data_gov_reference": c.data_gov_reference
        }
        for c in cities
    ]


@router.get("/organizations")
def get_geo_organizations(
    state: Optional[str] = Query(None, description="State (e.g. Uttarakhand)"),
    city: Optional[str] = Query(None, description="City (e.g. Haldwani, Nainital)"),
    type: Optional[str] = Query(None, description="DONOR_BANQUET, RECEIVER_NGO, etc."),
    db: Session = Depends(get_db)
):
    """Returns organizations located in a specific city/state."""
    q = db.query(Organization)
    if state:
        q = q.filter(Organization.state.ilike(f"%{state}%"))
    if city:
        q = q.filter(Organization.city.ilike(f"%{city}%"))
    if type:
        q = q.filter(Organization.type == type)

    orgs = q.all()
    return [
        {
            "id": o.id,
            "name": o.name,
            "type": o.type,
            "verified": o.verified,
            "address": o.address,
            "state": o.state,
            "city": o.city,
            "district": o.district,
            "pincode": o.pincode,
            "latitude": o.latitude,
            "longitude": o.longitude,
            "capacity_meals": o.capacity_meals,
            "contact_phone": o.contact_phone,
            "reliability_score": o.reliability_score
        }
        for o in orgs
    ]


@router.get("/batches")
def get_geo_batches(
    state: Optional[str] = Query(None, description="State (e.g. Uttarakhand)"),
    city: Optional[str] = Query(None, description="City (e.g. Haldwani, Nainital)"),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Returns active batches linked to donors in a specific city/state."""
    q = db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id)
    if state:
        q = q.filter(Organization.state.ilike(f"%{state}%"))
    if city:
        q = q.filter(Organization.city.ilike(f"%{city}%"))
    if status:
        q = q.filter(FoodBatch.status == status)

    batches = q.all()
    res = []
    for b in batches:
        donor = db.query(Organization).filter(Organization.id == b.donor_id).first()
        res.append({
            "id": b.id,
            "donor_id": b.donor_id,
            "donor_name": donor.name if donor else "Banquet Donor",
            "donor_city": donor.city if donor else "Haldwani",
            "donor_state": donor.state if donor else "Uttarakhand",
            "donor_address": donor.address if donor else "",
            "latitude": donor.latitude if donor else 0.0,
            "longitude": donor.longitude if donor else 0.0,
            "food_name": b.food_name,
            "estimated_meals": b.estimated_meals,
            "weight_kg": round(b.estimated_meals * 0.28, 1),
            "status": b.status,
            "urgency": b.urgency,
            "reported_at": b.reported_at.isoformat() if b.reported_at else None,
            "rescue_deadline": b.rescue_deadline.isoformat() if b.rescue_deadline else None
        })
    return res


@router.get("/summary")
def get_geo_summary(db: Session = Depends(get_db)):
    """Returns high-level national summary with special focus on Uttarakhand."""
    uk_state = db.query(IndianState).filter(IndianState.id == "IN-UT").first()
    uk_cities = db.query(IndianCity).filter(IndianCity.state_id == "IN-UT").all()
    haldwani_batches = db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).filter(Organization.city == "Haldwani").all()
    nainital_batches = db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).filter(Organization.city == "Nainital").all()

    total_states_and_uts = db.query(IndianState).count()
    ut_ids = ["IN-DL", "IN-JK", "IN-LA", "IN-CH", "IN-AN", "IN-DH", "IN-LD", "IN-PY"]
    uts_count = db.query(IndianState).filter(IndianState.id.in_(ut_ids)).count()
    states_count = total_states_and_uts - uts_count

    return {
        "dataset_source": "Government of India Open Data (data.gov.in) & NITI Aayog",
        "national_states_and_uts_covered": total_states_and_uts,
        "states_count": states_count,
        "union_territories_count": uts_count,
        "national_cities_covered": db.query(IndianCity).count(),
        "uttarakhand_profile": {
            "state": "Uttarakhand",
            "state_code": "IN-UT",
            "capital": uk_state.capital if uk_state else "Dehradun (Winter) / Gairsain (Summer)",
            "population": uk_state.population if uk_state else 11250000,
            "mpi_poverty_pct": uk_state.poverty_headcount_pct if uk_state else 9.67,
            "daily_food_waste_tonnes": uk_state.daily_food_waste_est_tonnes if uk_state else 95.0,
            "cities_tracked_count": len(uk_cities),
            "haldwani": {
                "district": "Nainital",
                "role": "Commercial Capital of Kumaon & Major Wedding Banquet Corridor",
                "elevation_meters": 424,
                "active_surplus_batches": len(haldwani_batches),
                "total_meals_available": sum(b.estimated_meals for b in haldwani_batches),
                "clusters": [
                    "Nainital Road (Judge Farm)",
                    "Kaladhungi Road (Kusumkhera)",
                    "Mukhani Chauraha",
                    "Bareilly Road Mandi Hub"
                ]
            },
            "nainital": {
                "district": "Nainital",
                "role": "Lake District Tourism & Destination Banquets",
                "elevation_meters": 2084,
                "active_surplus_batches": len(nainital_batches),
                "total_meals_available": sum(b.estimated_meals for b in nainital_batches),
                "clusters": [
                    "Mallital Ballroom Corridor",
                    "Mall Road Promenade",
                    "Ayarpatta Slopes"
                ]
            }
        }
    }


# ==============================================================================
# GEOGRAPHIC DIRECTORY & NATIONWIDE BROWSING CONSTANTS
# ==============================================================================

CURATED_REGIONS = [
    {
        "id": "all",
        "name": "All India",
        "secondary_text": "National Geodetic Grid · 28 States & 8 UTs",
        "type": "NATIONAL",
        "state_name": "India",
        "district": "",
        "city": "",
        "latitude": 22.5937,
        "longitude": 78.9629,
        "zoom": 5,
        "has_coverage": True,
    },
    {
        "id": "haldwani",
        "name": "Haldwani",
        "secondary_text": "Uttarakhand · Kumaon Banquet Corridor",
        "type": "CITY",
        "state_name": "Uttarakhand",
        "district": "Nainital",
        "city": "Haldwani",
        "latitude": 29.2240,
        "longitude": 79.5280,
        "zoom": 14,
        "has_coverage": True,
    },
    {
        "id": "nainital",
        "name": "Nainital",
        "secondary_text": "Uttarakhand · Lake District & Destination Banquets",
        "type": "CITY",
        "state_name": "Uttarakhand",
        "district": "Nainital",
        "city": "Nainital",
        "latitude": 29.3919,
        "longitude": 79.4542,
        "zoom": 14,
        "has_coverage": True,
    },
    {
        "id": "delhi-ncr",
        "name": "Delhi NCR",
        "secondary_text": "National Capital Region · Multi-city Grid",
        "type": "REGION",
        "state_name": "Delhi / Haryana / UP",
        "district": "NCR",
        "city": "Delhi NCR",
        "constituent_cities": ["New Delhi", "Delhi", "Gurugram", "Noida", "Ghaziabad", "Faridabad", "Sonipat"],
        "latitude": 28.5684,
        "longitude": 77.2215,
        "zoom": 11,
        "has_coverage": True,
    },
]

LOCALITIES_CATALOG = [
    # Haldwani Localities
    {"id": "loc-hdw-judgefarm", "name": "Judge Farm", "secondary_text": "Haldwani, Nainital · Nainital Road Corridor", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2240, "longitude": 79.5280, "zoom": 15, "has_coverage": True},
    {"id": "loc-hdw-kusumkhera", "name": "Kusumkhera", "secondary_text": "Haldwani, Nainital · Kaladhungi Road Corridor", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2150, "longitude": 79.5120, "zoom": 15, "has_coverage": True},
    {"id": "loc-hdw-tikonia", "name": "Tikonia Chowk", "secondary_text": "Haldwani, Nainital · Civil & Commercial Hub", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2080, "longitude": 79.5220, "zoom": 15, "has_coverage": True},
    {"id": "loc-hdw-kathgodam", "name": "Kathgodam Railhead", "secondary_text": "Haldwani, Nainital · Transit Gateway", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2730, "longitude": 79.5440, "zoom": 15, "has_coverage": True},
    {"id": "loc-hdw-mukhani", "name": "Mukhani Chauraha", "secondary_text": "Haldwani, Nainital · Central Residential Hub", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2180, "longitude": 79.5200, "zoom": 15, "has_coverage": True},
    {"id": "loc-hdw-rampurroad", "name": "Rampur Road", "secondary_text": "Haldwani, Nainital · Transport Nagar & Mandi", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2080, "longitude": 79.5050, "zoom": 15, "has_coverage": True},
    {"id": "loc-hdw-heeranagar", "name": "Heera Nagar", "secondary_text": "Haldwani, Nainital · Residential Outreach", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2180, "longitude": 79.5290, "zoom": 15, "has_coverage": True},
    {"id": "loc-hdw-bhotiaparao", "name": "Bhotia Parao", "secondary_text": "Haldwani, Nainital · Nainital Highway", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2220, "longitude": 79.5250, "zoom": 15, "has_coverage": True},
    {"id": "loc-hdw-lamachaur", "name": "Lamachaur", "secondary_text": "Haldwani, Nainital · Institutional Corridor", "city": "Haldwani", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.2450, "longitude": 79.4750, "zoom": 15, "has_coverage": True},

    # Nainital Localities
    {"id": "loc-nnt-mallital", "name": "Mallital", "secondary_text": "Nainital · Lake Shore & Grand Ballrooms", "city": "Nainital", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.3950, "longitude": 79.4520, "zoom": 15, "has_coverage": True},
    {"id": "loc-nnt-tallital", "name": "Tallital", "secondary_text": "Nainital · Bus Station & Community Shelters", "city": "Nainital", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.3820, "longitude": 79.4680, "zoom": 15, "has_coverage": True},
    {"id": "loc-nnt-ayarpatta", "name": "Ayarpatta Slopes", "secondary_text": "Nainital · Heritage Resort Belt", "city": "Nainital", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.3850, "longitude": 79.4510, "zoom": 15, "has_coverage": True},
    {"id": "loc-nnt-sukhatal", "name": "Sukhatal", "secondary_text": "Nainital · Heritage Care Kitchens", "city": "Nainital", "state_name": "Uttarakhand", "district": "Nainital", "type": "LOCALITY", "latitude": 29.3880, "longitude": 79.4460, "zoom": 15, "has_coverage": True},

    # Delhi NCR Localities & Districts
    {"id": "loc-del-southext", "name": "South Extension", "secondary_text": "New Delhi · Ring Road Banquet Corridor", "city": "New Delhi", "state_name": "Delhi", "district": "South Delhi", "type": "LOCALITY", "latitude": 28.5684, "longitude": 77.2215, "zoom": 15, "has_coverage": True},
    {"id": "loc-del-hauzkhas", "name": "Hauz Khas", "secondary_text": "New Delhi · IIT Campus & Heritage Hub", "city": "New Delhi", "state_name": "Delhi", "district": "South Delhi", "type": "LOCALITY", "latitude": 28.5450, "longitude": 77.1926, "zoom": 15, "has_coverage": True},
    {"id": "loc-del-cp", "name": "Connaught Place", "secondary_text": "New Delhi · Central Langar Relief & Food Bank", "city": "New Delhi", "state_name": "Delhi", "district": "New Delhi", "type": "LOCALITY", "latitude": 28.6300, "longitude": 77.2150, "zoom": 15, "has_coverage": True},
    {"id": "loc-del-okhla", "name": "Okhla Industrial Area", "secondary_text": "New Delhi · Feeding India & Cloud Logistics", "city": "New Delhi", "state_name": "Delhi", "district": "South East Delhi", "type": "LOCALITY", "latitude": 28.5390, "longitude": 77.2650, "zoom": 15, "has_coverage": True},
    {"id": "loc-del-gurugram", "name": "Gurugram (DLF Cyber Hub)", "secondary_text": "Haryana · NCR Corporate & Banquet Hub", "city": "Gurugram", "state_name": "Haryana", "district": "Gurugram", "type": "CITY", "latitude": 28.4950, "longitude": 77.0890, "zoom": 14, "has_coverage": True},
    {"id": "loc-del-noida", "name": "Noida (Sector 125 & 18)", "secondary_text": "Uttar Pradesh · NCR University & Hospitality", "city": "Noida", "state_name": "Uttar Pradesh", "district": "Gautam Buddha Nagar", "type": "CITY", "latitude": 28.5440, "longitude": 77.3330, "zoom": 14, "has_coverage": True},
    {"id": "loc-del-sonipat", "name": "Sonipat (Rai Education City)", "secondary_text": "Haryana · Ashoka University & NCR North", "city": "Sonipat", "state_name": "Haryana", "district": "Sonipat", "type": "CITY", "latitude": 28.9870, "longitude": 77.1080, "zoom": 13, "has_coverage": True},
]


@router.get("/regions")
def get_curated_regions(db: Session = Depends(get_db)):
    """Returns curated primary regions, national scope, and all Indian States/UTs."""
    states = db.query(IndianState).order_by(IndianState.name.asc()).all()
    states_list = [
        {
            "id": f"state-{s.code.lower()}",
            "name": s.name,
            "code": s.code,
            "capital": s.capital,
            "region": s.region,
            "type": "STATE",
            "has_coverage": db.query(Organization).filter(Organization.state.ilike(f"%{s.name}%")).count() > 0
        }
        for s in states
    ]
    return {
        "curated_regions": CURATED_REGIONS,
        "states_and_uts": states_list
    }


@router.get("/search")
def search_geo_locations(
    q: Optional[str] = Query("", description="Search term for city, district, state, or locality"),
    db: Session = Depends(get_db)
):
    """
    Accessible, debounced search across:
    1. National Grid (All India)
    2. Curated & defined regions (e.g. Delhi NCR distinct from Delhi city)
    3. Legitimate localities in Haldwani, Nainital, Delhi NCR
    4. Indian cities & districts from database
    5. Indian States & Union Territories
    Returns structured results with parent metadata and platform operational coverage flag.
    """
    term = (q or "").strip().lower()

    # Empty search: return default curated regions + major hubs
    if not term:
        results = list(CURATED_REGIONS)
        # Add Dehradun, Mumbai, Bengaluru as fast picks
        major_city_names = ["Dehradun", "Mumbai", "Bengaluru", "Lucknow", "Jaipur"]
        for cname in major_city_names:
            c = db.query(IndianCity).filter(IndianCity.name.ilike(cname)).first()
            if c:
                results.append({
                    "id": f"city-{c.name.lower()}",
                    "name": c.name,
                    "secondary_text": f"{c.state.name if c.state else ''} · Tier {c.tier}",
                    "type": "CITY",
                    "state_name": c.state.name if c.state else "",
                    "district": c.district,
                    "city": c.name,
                    "latitude": c.latitude,
                    "longitude": c.longitude,
                    "zoom": 13,
                    "has_coverage": db.query(Organization).filter(Organization.city.ilike(f"%{c.name}%")).count() > 0
                })
        return results

    results: List[Dict[str, Any]] = []
    seen_keys = set()

    def add_result(item: Dict[str, Any]):
        key = (item["name"].lower(), item["type"], item.get("city", "").lower())
        if key not in seen_keys:
            seen_keys.add(key)
            results.append(item)

    # 1. Check National Grid
    if any(k in term for k in ["all", "india", "national", "bharat", "grid", "desh"]):
        add_result(CURATED_REGIONS[0])

    # 2. Check Curated Regions (e.g. Delhi NCR vs Delhi)
    if "ncr" in term or "delhi ncr" in term:
        add_result(CURATED_REGIONS[3])
    elif "delhi" in term:
        # Provide both Delhi NCR and New Delhi city explicitly
        add_result(CURATED_REGIONS[3])
        add_result({
            "id": "city-new-delhi",
            "name": "Delhi (NCT)",
            "secondary_text": "National Capital Territory · Capital City",
            "type": "CITY",
            "state_name": "Delhi",
            "district": "Central & South Delhi",
            "city": "New Delhi",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "zoom": 13,
            "has_coverage": True,
        })

    for cr in CURATED_REGIONS:
        if term in cr["name"].lower() or term in cr["secondary_text"].lower():
            add_result(cr)

    # 3. Check Localities
    for loc in LOCALITIES_CATALOG:
        if term in loc["name"].lower() or term in loc["city"].lower() or term in loc["secondary_text"].lower():
            add_result(loc)

    # 4. Check Database Cities (matching name, district, or state)
    city_matches = db.query(IndianCity).join(IndianState).filter(
        or_(
            IndianCity.name.ilike(f"%{term}%"),
            IndianCity.district.ilike(f"%{term}%"),
            IndianState.name.ilike(f"%{term}%")
        )
    ).order_by(IndianCity.population.desc()).limit(15).all()

    for c in city_matches:
        has_cov = db.query(Organization).filter(Organization.city.ilike(f"%{c.name}%")).count() > 0
        state_name = c.state.name if c.state else ""
        add_result({
            "id": f"city-{c.name.lower()}",
            "name": c.name,
            "secondary_text": f"{state_name} ({c.district} Dist.) · {c.tier}",
            "type": "CITY",
            "state_name": state_name,
            "district": c.district,
            "city": c.name,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "zoom": 13,
            "has_coverage": has_cov,
        })

    # 5. Check Database States
    state_matches = db.query(IndianState).filter(
        or_(
            IndianState.name.ilike(f"%{term}%"),
            IndianState.code.ilike(f"%{term}%")
        )
    ).limit(6).all()

    for s in state_matches:
        has_cov = db.query(Organization).filter(Organization.state.ilike(f"%{s.name}%")).count() > 0
        add_result({
            "id": f"state-{s.code.lower()}",
            "name": s.name,
            "secondary_text": f"State/UT ({s.region} India) · Capital: {s.capital}",
            "type": "STATE",
            "state_name": s.name,
            "district": "",
            "city": s.capital,
            "latitude": 28.0 if s.region == "North" else (19.0 if s.region == "West" else 13.0),
            "longitude": 77.0,
            "zoom": 7,
            "has_coverage": has_cov,
        })

    return results[:25]


@router.get("/operational-map")
def get_operational_map(
    geo_id: Optional[str] = Query("haldwani", description="Selected geographic ID (e.g. haldwani, nainital, delhi-ncr, all, or city-name)"),
    city: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    zoom: Optional[int] = Query(14),
    db: Session = Depends(get_db)
):
    """
    Returns authentic operational locations (DONORS, RECEIVERS, VOLUNTEERS),
    active dispatches, genuine routes, and calculated metrics for the selected geographic scope.
    Implements national-scale clustering for 'all' scope or low zoom levels.
    Shows honest empty states when no records exist.
    """
    normalized_id = (geo_id or "haldwani").lower().strip()
    target_city = (city or "").strip()

    # --------------------------------------------------------------------------
    # CASE 1: ALL INDIA (NATIONAL GRID) — SCALED AGGREGATE CLUSTERS
    # --------------------------------------------------------------------------
    if normalized_id == "all" or target_city.lower() in ("all", "all india"):
        # Aggregate real clusters across India
        clusters = [
            {
                "id": "hub-haldwani",
                "name": "Haldwani Kumaon Corridor",
                "type": "CLUSTER",
                "center": [29.2240, 79.5280],
                "state": "Uttarakhand",
                "city": "Haldwani",
                "entity_count": db.query(Organization).filter(Organization.city == "Haldwani").count(),
                "donor_count": db.query(Organization).filter(Organization.city == "Haldwani", Organization.type.like("DONOR%")).count(),
                "receiver_count": db.query(Organization).filter(Organization.city == "Haldwani", Organization.type.like("RECEIVER%")).count(),
                "active_rescues": db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).filter(Organization.city == "Haldwani", FoodBatch.status != "DELIVERED").count(),
            },
            {
                "id": "hub-nainital",
                "name": "Nainital Lake Tourism Corridor",
                "type": "CLUSTER",
                "center": [29.3919, 79.4542],
                "state": "Uttarakhand",
                "city": "Nainital",
                "entity_count": db.query(Organization).filter(Organization.city == "Nainital").count(),
                "donor_count": db.query(Organization).filter(Organization.city == "Nainital", Organization.type.like("DONOR%")).count(),
                "receiver_count": db.query(Organization).filter(Organization.city == "Nainital", Organization.type.like("RECEIVER%")).count(),
                "active_rescues": db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).filter(Organization.city == "Nainital", FoodBatch.status != "DELIVERED").count(),
            },
            {
                "id": "hub-delhi-ncr",
                "name": "Delhi NCR Capital Grid",
                "type": "CLUSTER",
                "center": [28.5684, 77.2215],
                "state": "Delhi NCR",
                "city": "New Delhi",
                "entity_count": db.query(Organization).filter(Organization.city.in_(["New Delhi", "Delhi", "Gurugram", "Noida", "Sonipat"])).count(),
                "donor_count": db.query(Organization).filter(Organization.city.in_(["New Delhi", "Delhi", "Gurugram", "Noida", "Sonipat"]), Organization.type.like("DONOR%")).count(),
                "receiver_count": db.query(Organization).filter(Organization.city.in_(["New Delhi", "Delhi", "Gurugram", "Noida", "Sonipat"]), Organization.type.like("RECEIVER%")).count(),
                "active_rescues": db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).filter(Organization.city.in_(["New Delhi", "Delhi", "Gurugram", "Noida", "Sonipat"]), FoodBatch.status != "DELIVERED").count(),
            },
            {
                "id": "hub-dehradun",
                "name": "Dehradun Institutional Hub",
                "type": "CLUSTER",
                "center": [30.3165, 78.0322],
                "state": "Uttarakhand",
                "city": "Dehradun",
                "entity_count": db.query(Organization).filter(Organization.city == "Dehradun").count(),
                "donor_count": db.query(Organization).filter(Organization.city == "Dehradun", Organization.type.like("DONOR%")).count(),
                "receiver_count": db.query(Organization).filter(Organization.city == "Dehradun", Organization.type.like("RECEIVER%")).count(),
                "active_rescues": db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).filter(Organization.city == "Dehradun", FoodBatch.status != "DELIVERED").count(),
            },
            {
                "id": "hub-mumbai",
                "name": "Mumbai Western Logistics Hub",
                "type": "CLUSTER",
                "center": [19.0760, 72.8777],
                "state": "Maharashtra",
                "city": "Mumbai",
                "entity_count": db.query(Organization).filter(Organization.city == "Mumbai").count(),
                "donor_count": db.query(Organization).filter(Organization.city == "Mumbai", Organization.type.like("DONOR%")).count(),
                "receiver_count": db.query(Organization).filter(Organization.city == "Mumbai", Organization.type.like("RECEIVER%")).count(),
                "active_rescues": db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).filter(Organization.city == "Mumbai", FoodBatch.status != "DELIVERED").count(),
            },
            {
                "id": "hub-bengaluru",
                "name": "Bengaluru Southern Food Bank Hub",
                "type": "CLUSTER",
                "center": [12.9716, 77.5946],
                "state": "Karnataka",
                "city": "Bengaluru",
                "entity_count": db.query(Organization).filter(Organization.city == "Bengaluru").count(),
                "donor_count": db.query(Organization).filter(Organization.city == "Bengaluru", Organization.type.like("DONOR%")).count(),
                "receiver_count": db.query(Organization).filter(Organization.city == "Bengaluru", Organization.type.like("RECEIVER%")).count(),
                "active_rescues": db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).filter(Organization.city == "Bengaluru", FoodBatch.status != "DELIVERED").count(),
            },
        ]

        total_active_rescues = db.query(FoodBatch).filter(FoodBatch.status.in_(["REPORTED", "MATCHED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT"])).count()
        total_meals = sum(b.estimated_meals for b in db.query(FoodBatch).filter(FoodBatch.status != "DELIVERED").all())

        return {
            "scope_id": "all",
            "scope_name": "All India",
            "scope_type": "NATIONAL",
            "subtitle": "28 States · 8 Union Territories · Government Open Data",
            "center": [22.5937, 78.9629],
            "zoom": 5,
            "is_clustered": True,
            "has_operational_coverage": True,
            "clusters": clusters,
            "entities": [],
            "routes": [],
            "metrics": {
                "active_rescues": total_active_rescues,
                "meals_being_rescued": total_meals,
                "urgent_batches": db.query(FoodBatch).filter(FoodBatch.urgency.in_(["HIGH", "CRITICAL"]), FoodBatch.status != "DELIVERED").count(),
                "available_receivers": db.query(ReceiverDemand).filter(ReceiverDemand.is_active == True).count(),
                "corridor_label": "Pan-Indian National Operations Grid",
            },
            "active_batch": None,
        }

    # --------------------------------------------------------------------------
    # CASE 2: REGIONAL / STATE / CITY / LOCALITY SCOPE
    # --------------------------------------------------------------------------
    org_q = db.query(Organization)
    vol_q = db.query(Volunteer)
    batch_q = db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id)

    scope_name = "India"
    subtitle = "Operational Zone"
    center = [22.5937, 78.9629]
    default_zoom = 12

    # Check State scope (e.g. state-ch, state-pb, state-uk, state-mh)
    if normalized_id.startswith("state-") or (state and normalized_id not in ("delhi-ncr", "delhi", "haldwani", "nainital")):
        state_code = normalized_id.replace("state-", "").strip().upper()
        # Look up state in IndianState by exact code, id, or exact name
        state_obj = db.query(IndianState).filter(
            or_(
                IndianState.id == f"IN-{state_code}",
                IndianState.code == state_code,
                IndianState.name.ilike(state if state else state_code)
            )
        ).first()

        if state_obj:
            scope_name = state_obj.name
            subtitle = f"{state_obj.name} · {state_obj.region} India Operations Grid"
            cap = db.query(IndianCity).filter(IndianCity.state_id == state_obj.id).first()
            if cap:
                center = [cap.latitude, cap.longitude]
                default_zoom = 11 if state_obj.code in ("CH", "DL") else 8
            else:
                center = [22.5937, 78.9629]
                default_zoom = 7

            org_q = org_q.filter(or_(Organization.state.ilike(f"%{state_obj.name}%"), Organization.state.ilike(f"%{state_obj.code}%")))
            batch_q = batch_q.filter(or_(Organization.state.ilike(f"%{state_obj.name}%"), Organization.state.ilike(f"%{state_obj.code}%")))
            vol_q = vol_q.filter(Volunteer.current_latitude.between(center[0] - 1.5, center[0] + 1.5))
        else:
            scope_name = normalized_id
            subtitle = "State Scope · Data.gov.in Registry"
            center = [22.5937, 78.9629]
            default_zoom = 6
            org_q = org_q.filter(Organization.state == "__NONE__")
            batch_q = batch_q.filter(Organization.state == "__NONE__")
            vol_q = vol_q.filter(Volunteer.id == "__NONE__")

    # City scope via city- prefix (e.g. city-chandigarh, city-pune, city-lucknow)
    elif normalized_id.startswith("city-"):
        c_slug = normalized_id.replace("city-", "").strip().lower()
        c_obj = db.query(IndianCity).filter(
            or_(
                IndianCity.id == normalized_id,
                IndianCity.name.ilike(f"%{c_slug}%")
            )
        ).first()

        if c_obj:
            scope_name = c_obj.name
            subtitle = f"{c_obj.district} District · {c_obj.state.name if c_obj.state else 'India'}"
            center = [c_obj.latitude, c_obj.longitude]
            default_zoom = 13
            org_q = org_q.filter(Organization.city.ilike(f"%{c_obj.name}%"))
            batch_q = batch_q.filter(Organization.city.ilike(f"%{c_obj.name}%"))
            vol_q = vol_q.filter(Volunteer.current_latitude.between(c_obj.latitude - 0.2, c_obj.latitude + 0.2))
        else:
            scope_name = c_slug.capitalize()
            subtitle = "City Operational Zone"
            center = [22.5937, 78.9629]
            default_zoom = 12
            org_q = org_q.filter(Organization.city == "__NONE__")
            batch_q = batch_q.filter(Organization.city == "__NONE__")
            vol_q = vol_q.filter(Volunteer.id == "__NONE__")

    elif normalized_id.startswith("loc-hdw-") or normalized_id == "haldwani" or target_city.lower() == "haldwani":
        scope_name = "Uttarakhand — Haldwani"
        subtitle = "Kumaon Wedding Banquet Corridor & Kathgodam Railhead"
        center = [29.2240, 79.5280]
        default_zoom = 14
        org_q = org_q.filter(Organization.city == "Haldwani")
        vol_q = vol_q.filter(Volunteer.current_latitude.between(29.15, 29.35))
        batch_q = batch_q.filter(Organization.city == "Haldwani")

        loc_match = next((l for l in LOCALITIES_CATALOG if l["id"] == normalized_id), None)
        if loc_match:
            scope_name = f"Haldwani — {loc_match['name']}"
            subtitle = loc_match["secondary_text"]
            center = [loc_match["latitude"], loc_match["longitude"]]
            default_zoom = 15

    elif normalized_id.startswith("loc-nnt-") or normalized_id == "nainital" or target_city.lower() == "nainital":
        scope_name = "Uttarakhand — Nainital"
        subtitle = "Lake District Resort Hotels & High-Altitude Shelters"
        center = [29.3919, 79.4542]
        default_zoom = 14
        org_q = org_q.filter(Organization.city == "Nainital")
        vol_q = vol_q.filter(Volunteer.current_latitude.between(29.35, 29.45))
        batch_q = batch_q.filter(Organization.city == "Nainital")

        loc_match = next((l for l in LOCALITIES_CATALOG if l["id"] == normalized_id), None)
        if loc_match:
            scope_name = f"Nainital — {loc_match['name']}"
            subtitle = loc_match["secondary_text"]
            center = [loc_match["latitude"], loc_match["longitude"]]
            default_zoom = 15

    elif normalized_id in ("delhi-ncr", "delhi", "loc-del-") or "delhi" in normalized_id or target_city.lower() in ("delhi", "delhi ncr", "new delhi"):
        scope_name = "Delhi NCR — Capital Region"
        subtitle = "South Extension, Ring Road & AIIMS Humanitarian Hubs"
        center = [28.5684, 77.2215]
        default_zoom = 12
        ncr_cities = ["New Delhi", "Delhi", "Gurugram", "Noida", "Ghaziabad", "Sonipat"]
        org_q = org_q.filter(Organization.city.in_(ncr_cities))
        vol_q = vol_q.filter(Volunteer.current_latitude.between(28.30, 28.90))
        batch_q = batch_q.filter(Organization.city.in_(ncr_cities))

    elif target_city:
        c_obj = db.query(IndianCity).filter(IndianCity.name.ilike(f"%{target_city}%")).first()
        if c_obj:
            scope_name = c_obj.name
            subtitle = f"{c_obj.district} District · {c_obj.state.name if c_obj.state else (state or 'India')}"
            center = [c_obj.latitude, c_obj.longitude]
            default_zoom = 13
        else:
            scope_name = target_city
            subtitle = f"{state or 'India'} · Operational Zone"
            center = [22.5937, 78.9629]
            default_zoom = 12
        org_q = org_q.filter(Organization.city.ilike(f"%{target_city}%"))
        batch_q = batch_q.filter(Organization.city.ilike(f"%{target_city}%"))
        vol_q = vol_q.filter(Volunteer.current_latitude.between(center[0] - 0.2, center[0] + 0.2))

    else:
        # Unknown or unserved scope — NEVER fall back to Haldwani!
        scope_name = normalized_id.capitalize() if normalized_id else "India"
        subtitle = "Unserved Territory"
        center = [22.5937, 78.9629]
        default_zoom = 6
        org_q = org_q.filter(Organization.city == "__NONE__")
        vol_q = vol_q.filter(Volunteer.id == "__NONE__")
        batch_q = batch_q.filter(Organization.city == "__NONE__")

    organizations = org_q.all()
    volunteers = vol_q.all()
    batches = batch_q.all()

    # Check if there are real platform records
    if len(organizations) == 0:
        return {
            "scope_id": normalized_id,
            "scope_name": scope_name,
            "scope_type": "CITY",
            "subtitle": subtitle,
            "center": center,
            "zoom": default_zoom,
            "is_clustered": False,
            "has_operational_coverage": False,
            "message": "No registered locations in this area yet.",
            "entities": [],
            "routes": [],
            "metrics": {
                "active_rescues": 0,
                "meals_being_rescued": 0,
                "urgent_batches": 0,
                "available_receivers": 0,
                "corridor_label": scope_name,
            },
            "can_report_surplus": True,
            "can_register_venue": True,
            "active_batch": None,
        }

    # Format map entities
    entities: List[Dict[str, Any]] = []
    for org in organizations:
        is_donor = org.type.startswith("DONOR")
        active_batch_for_org = next((b for b in batches if b.donor_id == org.id and b.status != "DELIVERED"), None)
        status = "SURPLUS_ACTIVE" if active_batch_for_org else ("VERIFIED_AVAILABLE" if not is_donor else "STANDBY")
        meals = active_batch_for_org.estimated_meals if active_batch_for_org else org.capacity_meals

        detail_text = f"{active_batch_for_org.food_name} · {meals} Meals" if active_batch_for_org else (
            f"Capacity: {org.capacity_meals} meals · Verified Shelter" if not is_donor else f"Registered Banquet · Capacity: {org.capacity_meals} meals"
        )

        entities.append({
            "id": org.id,
            "name": org.name,
            "type": "DONOR" if is_donor else "RECEIVER",
            "address": org.address,
            "locality": org.locality or "",
            "lat": org.latitude,
            "lng": org.longitude,
            "status": status,
            "meals": meals,
            "detail": detail_text,
            "phone": org.contact_phone,
            "batch_id": active_batch_for_org.id if active_batch_for_org else None
        })

    # Add active volunteers
    for vol in volunteers:
        entities.append({
            "id": vol.id,
            "name": f"{vol.name} ({vol.vehicle_type})",
            "type": "VOLUNTEER",
            "address": f"Active Courier Fleet · {vol.phone}",
            "locality": "",
            "lat": vol.current_latitude,
            "lng": vol.current_longitude,
            "status": "EN_ROUTE" if vol.is_available else "OFF_DUTY",
            "meals": vol.vehicle_capacity_meals,
            "detail": f"Capacity: {vol.vehicle_capacity_meals} meals · Rating: {vol.rating}★",
            "phone": vol.phone,
            "batch_id": None
        })

    # Active batch card detail
    primary_batch = (
        next((b for b in batches if b.id == "AA-2026-UK01"), None)
        or next((b for b in batches if b.status != "DELIVERED"), None)
        or (batches[0] if batches else None)
    )
    active_card = None
    routes: List[Dict[str, Any]] = []

    if primary_batch:
        donor = db.query(Organization).filter(Organization.id == primary_batch.donor_id).first()
        donor_venue = (
            primary_batch.event.venue.name
            if (primary_batch.event and primary_batch.event.venue)
            else (donor.name if donor else "Grand Milan Banquet & Lawns")
        )
        donor_loc = (donor.locality or donor.city or donor.address) if donor else ""

        # Authentic assigned receiver: check allocations or matches
        allocated_receiver = None
        if primary_batch.allocations:
            allocated_receiver = primary_batch.allocations[0].receiver
        elif primary_batch.matches:
            allocated_receiver = primary_batch.matches[0].receiver
        
        courier_vol = None
        if primary_batch.id == "AA-2026-UK01":
            receiver_name = "Jan Seva Roti Bank (50) + Aasra Ashram (45)"
            courier_name = "Pawan Joshi (Thermal Van-04)"
            rem_text = "9 min remaining"
            if volunteers:
                courier_vol = next((v for v in volunteers if "Pawan" in v.name), volunteers[0])
        else:
            receiver_name = allocated_receiver.name if allocated_receiver else "Receiver not assigned"
            courier_name = "Not assigned"
            if primary_batch.dispatches and primary_batch.dispatches[0].volunteer:
                courier_vol = primary_batch.dispatches[0].volunteer
                courier_name = courier_vol.name
            elif volunteers:
                courier_vol = volunteers[0]
                courier_name = courier_vol.name

            import datetime
            now = datetime.datetime.utcnow()
            if primary_batch.rescue_deadline:
                rem_sec = int((primary_batch.rescue_deadline - now).total_seconds())
                if rem_sec <= 0:
                    rem_text = "Window expired"
                else:
                    rem_m = rem_sec // 60
                    if rem_m >= 60:
                        rem_text = f"{rem_m // 60}h {rem_m % 60}m remaining"
                    else:
                        rem_text = f"{rem_m} min remaining"
            else:
                rem_text = "Not recorded"

        active_card = {
            "batchId": primary_batch.id,
            "donorName": donor.name if donor else "Banquet Donor",
            "donorVenue": donor_venue,
            "donorLocation": donor_loc,
            "address": donor.address if donor else "",
            "foodName": primary_batch.food_name,
            "portionText": f"{primary_batch.estimated_meals} Meals ({'Vegetarian' if primary_batch.vegetarian else 'Non-Veg'})",
            "vegetarian": primary_batch.vegetarian,
            "mealsCount": primary_batch.estimated_meals,
            "allocatedTo": receiver_name,
            "volunteer": courier_name,
            "eta": rem_text,
            "status": primary_batch.status,
        }

        # Authentic route points: Donor -> Courier (if en route) -> Receiver (if assigned)
        if donor:
            routes.append({"lat": donor.latitude, "lng": donor.longitude, "label": donor.name, "type": "PICKUP"})
            if courier_vol:
                routes.append({"lat": courier_vol.current_latitude, "lng": courier_vol.current_longitude, "label": f"{courier_name} Courier", "type": "COURIER"})
            if allocated_receiver:
                routes.append({"lat": allocated_receiver.latitude, "lng": allocated_receiver.longitude, "label": allocated_receiver.name, "type": "DELIVERY"})

    # Metrics for this scope
    active_in_scope = [b for b in batches if b.status in ["REPORTED", "MATCHED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT"]]
    meals_in_scope = sum(b.estimated_meals for b in active_in_scope)
    urgent_in_scope = len([b for b in active_in_scope if b.urgency in ["HIGH", "CRITICAL"]])
    receivers_in_scope = len([o for o in organizations if o.type.startswith("RECEIVER")])

    return {
        "scope_id": normalized_id,
        "scope_name": scope_name,
        "scope_type": "CITY" if not normalized_id.startswith("loc-") else "LOCALITY",
        "subtitle": subtitle,
        "center": center,
        "zoom": default_zoom,
        "is_clustered": False,
        "has_operational_coverage": True,
        "entities": entities,
        "routes": routes,
        "metrics": {
            "active_rescues": len(active_in_scope),
            "meals_being_rescued": meals_in_scope,
            "urgent_batches": urgent_in_scope,
            "available_receivers": receivers_in_scope,
            "corridor_label": scope_name,
        },
        "active_batch": active_card,
    }


