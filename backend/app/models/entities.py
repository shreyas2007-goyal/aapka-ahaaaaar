import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    Text,
    JSON,
)
from sqlalchemy.orm import relationship
from backend.app.database import Base


class IndianState(Base):
    __tablename__ = "indian_states"

    id = Column(String(50), primary_key=True)  # e.g. "IN-UT", "IN-DL", "IN-MH"
    name = Column(String(100), nullable=False, unique=True)
    code = Column(String(10), nullable=False, unique=True)  # "UK", "DL", "MH"
    capital = Column(String(100), nullable=False)
    region = Column(String(50), nullable=False)  # "North", "West", "South", "Central"
    population = Column(Integer, nullable=False)
    poverty_headcount_pct = Column(Float, default=9.67)  # NITI Aayog Multidimensional Poverty Index
    daily_food_waste_est_tonnes = Column(Float, default=120.0)
    fssai_registered_caterers = Column(Integer, default=450)
    data_gov_resource_id = Column(String(150), default="data.gov.in/resource/9f33-state-food-waste-2024")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    cities = relationship("IndianCity", back_populates="state")


class IndianCity(Base):
    __tablename__ = "indian_cities"

    id = Column(String(50), primary_key=True)  # e.g. "city-haldwani", "city-nainital"
    state_id = Column(String(50), ForeignKey("indian_states.id"), nullable=False)
    name = Column(String(100), nullable=False)  # "Haldwani", "Nainital", "Dehradun"
    district = Column(String(100), nullable=False)  # "Nainital", "Dehradun", "South Delhi"
    tier = Column(String(20), default="Tier-2")  # "Tier-1", "Tier-2", "Tier-3"
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    population = Column(Integer, nullable=False)
    daily_surplus_meals_est = Column(Integer, default=2500)
    active_banquet_clusters = Column(Integer, default=8)
    verified_ngos_count = Column(Integer, default=5)
    fssai_licensed_venues = Column(Integer, default=45)
    elevation_meters = Column(Integer, nullable=True)  # e.g. 424m for Haldwani, 2084m for Nainital
    data_gov_reference = Column(String(200), default="Census of India / Ministry of Food & Consumer Affairs (data.gov.in)")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    state = relationship("IndianState", back_populates="cities")


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(String(50), primary_key=True)
    name = Column(String(150), nullable=False)
    type = Column(String(50), nullable=False)  # DONOR_BANQUET, DONOR_RESTAURANT, RECEIVER_NGO, RECEIVER_SHELTER, RECEIVER_KITCHEN
    verified = Column(Boolean, default=True)
    address = Column(String(255), nullable=False)
    locality = Column(String(100), nullable=True)
    city = Column(String(100), default="New Delhi")
    district = Column(String(100), default="South Delhi")
    state = Column(String(100), default="Delhi")
    pincode = Column(String(20), nullable=True)
    geo_id = Column(String(100), nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    service_radius_km = Column(Float, default=15.0)
    capacity_meals = Column(Integer, default=100)
    contact_phone = Column(String(30), nullable=True)
    reliability_score = Column(Float, default=0.95)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    users = relationship("User", back_populates="organization")
    venues = relationship("Venue", back_populates="organization")
    receiver_demands = relationship("ReceiverDemand", back_populates="organization")


class User(Base):
    __tablename__ = "users"

    id = Column(String(50), primary_key=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=True)
    phone = Column(String(30), nullable=True)
    role = Column(String(30), nullable=False)  # DONOR, RECEIVER, VOLUNTEER, ADMIN
    organization_id = Column(String(50), ForeignKey("organizations.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    organization = relationship("Organization", back_populates="users")
    volunteer = relationship("Volunteer", back_populates="user", uselist=False)


class Venue(Base):
    __tablename__ = "venues"

    id = Column(String(50), primary_key=True)
    organization_id = Column(String(50), ForeignKey("organizations.id"), nullable=False)
    name = Column(String(150), nullable=False)
    address = Column(String(255), nullable=False)
    locality = Column(String(100), nullable=True)
    city = Column(String(100), default="New Delhi")
    district = Column(String(100), default="South Delhi")
    state = Column(String(100), default="Delhi")
    pincode = Column(String(20), nullable=True)
    geo_id = Column(String(100), nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    contact_person = Column(String(100), nullable=True)
    phone = Column(String(30), nullable=True)

    organization = relationship("Organization", back_populates="venues")
    events = relationship("Event", back_populates="venue")


class Event(Base):
    __tablename__ = "events"

    id = Column(String(50), primary_key=True)
    donor_id = Column(String(50), ForeignKey("organizations.id"), nullable=False)
    venue_id = Column(String(50), ForeignKey("venues.id"), nullable=True)
    event_name = Column(String(150), nullable=False)
    event_type = Column(String(50), default="WEDDING")  # WEDDING, CORPORATE, BANQUET, CANTEEN
    expected_guests = Column(Integer, default=500)
    actual_guests = Column(Integer, default=400)
    start_time = Column(DateTime, default=datetime.datetime.utcnow)
    expected_end_time = Column(DateTime, nullable=True)
    menu_description = Column(Text, nullable=True)
    food_prepared_meals = Column(Integer, default=550)
    status = Column(String(30), default="ACTIVE")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    venue = relationship("Venue", back_populates="events")
    batches = relationship("FoodBatch", back_populates="event")


class FoodBatch(Base):
    __tablename__ = "food_batches"

    id = Column(String(50), primary_key=True)  # e.g. AA-2026-00081
    event_id = Column(String(50), ForeignKey("events.id"), nullable=True)
    donor_id = Column(String(50), ForeignKey("organizations.id"), nullable=False)
    food_name = Column(String(200), nullable=False)
    food_category = Column(String(50), default="COOKED_MEAL")
    vegetarian = Column(Boolean, default=True)
    estimated_meals = Column(Integer, nullable=False)
    actual_meals = Column(Integer, nullable=True)
    prepared_at = Column(DateTime, default=datetime.datetime.utcnow)
    reported_at = Column(DateTime, default=datetime.datetime.utcnow)
    ready_at = Column(DateTime, default=datetime.datetime.utcnow)
    rescue_deadline = Column(DateTime, nullable=False)
    status = Column(
        String(40),
        default="REPORTED"
    )  # REPORTED, UNDER_REVIEW, ELIGIBLE, MATCHING, MATCHED, DISPATCHED, PICKED_UP, IN_TRANSIT, DELIVERED, REJECTED, EXPIRED, UNSAFE, ALTERNATIVE_PATHWAY
    urgency = Column(String(20), default="HIGH")  # NORMAL, HIGH, CRITICAL
    qr_token = Column(String(100), unique=True, nullable=True)
    confidence_score = Column(Float, default=0.90)
    source_channel = Column(String(30), default="WEB_AI")  # WEB_AI, WEB_QUICK, VOICE, WHATSAPP, CV
    input_text = Column(Text, nullable=True)
    extraction_metadata = Column(JSON, nullable=True)
    safety_status = Column(String(40), default="ELIGIBLE_FOR_RESCUE")  # PENDING_REVIEW, ELIGIBILITY_CHECK, ELIGIBLE_FOR_RESCUE, REQUIRES_REVIEW, NOT_ELIGIBLE
    safety_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    event = relationship("Event", back_populates="batches")
    donor = relationship("Organization")
    food_items = relationship("FoodItem", back_populates="batch", cascade="all, delete-orphan")
    matches = relationship("Match", back_populates="batch", cascade="all, delete-orphan")
    allocations = relationship("Allocation", back_populates="batch", cascade="all, delete-orphan")
    dispatches = relationship("Dispatch", back_populates="batch", cascade="all, delete-orphan")
    passport = relationship("FoodPassport", back_populates="batch", uselist=False, cascade="all, delete-orphan")
    temperature_records = relationship("TemperatureRecord", back_populates="batch", cascade="all, delete-orphan")


class FoodItem(Base):
    __tablename__ = "food_items"

    id = Column(Integer, primary_key=True, autoincrement=True)
    batch_id = Column(String(50), ForeignKey("food_batches.id"), nullable=False)
    name = Column(String(150), nullable=False)
    estimated_meals = Column(Integer, default=0)
    tray_count = Column(Integer, default=1)
    fullness_percentage = Column(Float, default=100.0)
    is_veg = Column(Boolean, default=True)
    confidence = Column(Float, default=0.90)

    batch = relationship("FoodBatch", back_populates="food_items")


class ReceiverDemand(Base):
    __tablename__ = "receiver_demands"

    id = Column(String(50), primary_key=True)
    receiver_id = Column(String(50), ForeignKey("organizations.id"), nullable=False)
    demand_meals = Column(Integer, nullable=False)
    vegetarian_only = Column(Boolean, default=False)
    capacity_meals = Column(Integer, default=100)
    pickup_available = Column(Boolean, default=True)
    has_vehicle = Column(Boolean, default=False)
    cold_storage = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    organization = relationship("Organization", back_populates="receiver_demands")


class Match(Base):
    __tablename__ = "matches"

    id = Column(String(50), primary_key=True)
    batch_id = Column(String(50), ForeignKey("food_batches.id"), nullable=False)
    receiver_id = Column(String(50), ForeignKey("organizations.id"), nullable=False)
    match_score = Column(Float, nullable=False)  # 0.0 to 100.0
    distance_km = Column(Float, nullable=False)
    demand_score = Column(Float, default=0.0)
    distance_score = Column(Float, default=0.0)
    capacity_score = Column(Float, default=0.0)
    compatibility_score = Column(Float, default=0.0)
    urgency_score = Column(Float, default=0.0)
    vehicle_score = Column(Float, default=0.0)
    reliability_score = Column(Float, default=0.0)
    status = Column(String(30), default="PENDING")  # PENDING, ACCEPTED, DECLINED, SUPERSEDED
    decline_reason = Column(String(200), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    batch = relationship("FoodBatch", back_populates="matches")
    receiver = relationship("Organization")
    allocation = relationship("Allocation", back_populates="match", uselist=False)


class Allocation(Base):
    __tablename__ = "allocations"

    id = Column(String(50), primary_key=True)
    batch_id = Column(String(50), ForeignKey("food_batches.id"), nullable=False)
    receiver_id = Column(String(50), ForeignKey("organizations.id"), nullable=False)
    match_id = Column(String(50), ForeignKey("matches.id"), nullable=True)
    allocated_meals = Column(Integer, nullable=False)
    status = Column(String(30), default="PROPOSED")  # PROPOSED, CONFIRMED, FULFILLED, CANCELLED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    batch = relationship("FoodBatch", back_populates="allocations")
    receiver = relationship("Organization")
    match = relationship("Match", back_populates="allocation")


class Volunteer(Base):
    __tablename__ = "volunteers"

    id = Column(String(50), primary_key=True)
    user_id = Column(String(50), ForeignKey("users.id"), nullable=True)
    name = Column(String(100), nullable=False)
    phone = Column(String(30), nullable=False)
    vehicle_type = Column(String(50), default="TWO_WHEELER")  # TWO_WHEELER, FOUR_WHEELER, VAN
    vehicle_capacity_meals = Column(Integer, default=100)
    is_available = Column(Boolean, default=True)
    current_latitude = Column(Float, default=28.5355)
    current_longitude = Column(Float, default=77.2650)
    reliability_score = Column(Float, default=0.98)
    rating = Column(Float, default=4.9)

    user = relationship("User", back_populates="volunteer")
    dispatches = relationship("Dispatch", back_populates="volunteer")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(String(50), primary_key=True)
    volunteer_id = Column(String(50), ForeignKey("volunteers.id"), nullable=True)
    vehicle_type = Column(String(50), default="MOTORCYCLE")
    license_plate = Column(String(30), nullable=False)
    max_meals_capacity = Column(Integer, default=100)
    has_insulated_box = Column(Boolean, default=True)


class Dispatch(Base):
    __tablename__ = "dispatches"

    id = Column(String(50), primary_key=True)
    match_id = Column(String(50), ForeignKey("matches.id"), nullable=True)
    batch_id = Column(String(50), ForeignKey("food_batches.id"), nullable=False)
    volunteer_id = Column(String(50), ForeignKey("volunteers.id"), nullable=False)
    vehicle_id = Column(String(50), ForeignKey("vehicles.id"), nullable=True)
    pickup_eta_minutes = Column(Integer, default=18)
    pickup_at = Column(DateTime, nullable=True)
    delivery_eta_minutes = Column(Integer, default=35)
    delivery_at = Column(DateTime, nullable=True)
    status = Column(
        String(40),
        default="ASSIGNED"
    )  # ASSIGNED, ACCEPTED, EN_ROUTE_PICKUP, ARRIVED_PICKUP, PICKED_UP, EN_ROUTE_DELIVERY, DELIVERED, CANCELLED
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    batch = relationship("FoodBatch", back_populates="dispatches")
    volunteer = relationship("Volunteer", back_populates="dispatches")
    route = relationship("Route", back_populates="dispatch", uselist=False)


class Route(Base):
    __tablename__ = "routes"

    id = Column(String(50), primary_key=True)
    dispatch_id = Column(String(50), ForeignKey("dispatches.id"), nullable=False)
    origin_name = Column(String(150), nullable=False)
    origin_lat = Column(Float, nullable=False)
    origin_lng = Column(Float, nullable=False)
    destination_name = Column(String(150), nullable=False)
    destination_lat = Column(Float, nullable=False)
    destination_lng = Column(Float, nullable=False)
    total_distance_km = Column(Float, nullable=False)
    total_duration_minutes = Column(Integer, nullable=False)
    waypoints = Column(JSON, nullable=True)  # List of [{name, lat, lng, type: "PICKUP"|"DELIVERY", stop_order}]
    status = Column(String(30), default="OPTIMIZED")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    dispatch = relationship("Dispatch", back_populates="route")


class FoodPassport(Base):
    __tablename__ = "food_passports"

    id = Column(String(50), primary_key=True)
    batch_id = Column(String(50), ForeignKey("food_batches.id"), nullable=False, unique=True)
    token = Column(String(100), unique=True, nullable=False)
    qr_data = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    pickup_verified_at = Column(DateTime, nullable=True)
    delivery_verified_at = Column(DateTime, nullable=True)
    is_consumed = Column(Boolean, default=False)
    is_valid = Column(Boolean, default=True)

    batch = relationship("FoodBatch", back_populates="passport")
    scans = relationship("QRScan", back_populates="passport", cascade="all, delete-orphan")


class QRScan(Base):
    __tablename__ = "qr_scans"

    id = Column(Integer, primary_key=True, autoincrement=True)
    passport_id = Column(String(50), ForeignKey("food_passports.id"), nullable=False)
    batch_id = Column(String(50), nullable=False)
    scanned_by = Column(String(100), nullable=False)
    scan_type = Column(String(30), nullable=False)  # PICKUP, DELIVERY, AUDIT
    scanned_at = Column(DateTime, default=datetime.datetime.utcnow)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    verification_result = Column(String(30), default="VALID")  # VALID, INVALID, DUPLICATE_DELIVERY, EXPIRED
    notes = Column(String(255), nullable=True)

    passport = relationship("FoodPassport", back_populates="scans")


class TemperatureRecord(Base):
    __tablename__ = "temperature_records"

    id = Column(Integer, primary_key=True, autoincrement=True)
    batch_id = Column(String(50), ForeignKey("food_batches.id"), nullable=False)
    device_id = Column(String(50), default="IOT-AA-01")
    sensor_type = Column(String(50), default="DS18B20")
    temperature_celsius = Column(Float, nullable=False)
    is_safe_zone = Column(Boolean, default=True)  # Hot-holding > 60°C or Cold-chain < 5°C
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    is_simulated = Column(Boolean, default=True)

    batch = relationship("FoodBatch", back_populates="temperature_records")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(50), nullable=True)
    recipient_role = Column(String(30), default="ALL")  # DONOR, RECEIVER, VOLUNTEER, ADMIN, ALL
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    priority = Column(String(20), default="NORMAL")  # LOW, NORMAL, HIGH, URGENT
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    event_type = Column(String(80), nullable=False)  # SURPLUS_REPORTED, MATCH_CREATED, etc.
    actor_id = Column(String(50), nullable=True)
    actor_name = Column(String(100), default="SYSTEM")
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(50), nullable=False)
    previous_state = Column(String(50), nullable=True)
    new_state = Column(String(50), nullable=True)
    metadata_json = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)


class IVRCallLog(Base):
    __tablename__ = "ivr_call_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    call_sid = Column(String(100), nullable=True)
    caller_phone = Column(String(30), nullable=True)
    location_text = Column(String(255), nullable=False)
    food_description = Column(String(255), nullable=True)
    estimated_meals = Column(Integer, default=50)
    batch_id = Column(String(50), ForeignKey("food_batches.id"), nullable=True)
    status = Column(String(30), default="REPORTED")  # REPORTED, BATCH_CREATED, VERIFIED, REJECTED
    language = Column(String(10), default="hi")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    batch = relationship("FoodBatch", foreign_keys=[batch_id])
