import datetime
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field, ConfigDict


# --- AI & Extraction Schemas ---
class ExtractedFoodItem(BaseModel):
    name: str
    estimated_meals: int
    fullness_percentage: Optional[float] = 100.0
    is_veg: bool = True
    confidence: float = 0.90

class AIExtractRequest(BaseModel):
    text: str
    language_hint: Optional[str] = "auto"
    source_channel: Optional[str] = "WEB_AI"  # WEB_AI, VOICE, WHATSAPP

class AIExtractionResult(BaseModel):
    intent: str = "report_surplus"
    food_name: str
    food_items: List[ExtractedFoodItem] = []
    estimated_meals: int
    vegetarian: bool
    ready_for_pickup: bool
    urgency: str = "HIGH"  # NORMAL, HIGH, CRITICAL
    detected_language: str = "English"
    confidence: float = 0.94
    raw_text: str
    missing_fields: List[str] = []
    safety_notes: Optional[str] = "Standard cooked food. Requires transport in insulated containers."

class SurplusConfirmRequest(BaseModel):
    donor_id: Optional[str] = "org-banquet-01"
    event_id: Optional[str] = None
    food_name: str
    food_items: List[ExtractedFoodItem] = []
    estimated_meals: int
    vegetarian: bool
    ready_now: bool = True
    urgency: str = "HIGH"
    source_channel: str = "WEB_AI"
    input_text: Optional[str] = None
    safety_notes: Optional[str] = None

class QuickSurplusReportRequest(BaseModel):
    donor_id: str = "org-banquet-01"
    food_name: str
    quantity_meals: int
    vegetarian: bool = True
    ready_now: bool = True
    pickup_deadline_hours: float = 2.5
    venue_name: Optional[str] = "Grand Crystal Banquet, South Extension"
    safety_notes: Optional[str] = "Cooked 2 hours ago. Hot held."


# --- Computer Vision Schemas ---
class TrayDetection(BaseModel):
    tray_id: str
    food_type: str
    estimated_fullness: float  # 0.0 to 1.0 (e.g. 0.42)
    estimated_meals: int
    confidence: float
    bounding_box: Dict[str, float]  # x, y, width, height

class VisionEstimateRequest(BaseModel):
    image_url: Optional[str] = None
    image_base64: Optional[str] = None
    dish_category_hint: Optional[str] = "Indian Banquet Curry / Rice"

class VisionEstimateResponse(BaseModel):
    detected_trays: List[TrayDetection]
    total_estimated_meals: int
    overall_confidence: float
    food_safety_disclaimer: str = (
        "AI ESTIMATE (NON-CERTIFYING): Computer vision estimates tray fullness and portion volume only. "
        "It does NOT certify food safety, microbial freshness, or edibility. Human verification required."
    )


# --- Prediction Schemas ---
class PredictionRequest(BaseModel):
    expected_guests: int = 800
    actual_guests: int = 670
    food_prepared_meals: int = 850
    event_type: str = "WEDDING"
    elapsed_minutes: int = 180
    menu_type: str = "North Indian Full Buffet (Veg Biryani, Dal Makhani, Paneer, Naan)"

class PredictionResponse(BaseModel):
    event_type: str
    expected_guests: int
    actual_guests: int
    food_prepared_meals: int
    persistence_predicted_surplus: int
    ml_predicted_surplus: int
    prediction_range_min: int
    prediction_range_max: int
    probability_confidence: float
    recommended_rescue_time: str
    forecast_method: str = "XGBoost Hybrid + Persistence Baseline"
    validation_mae: float = 6.4
    features_importance: Dict[str, float]
    predicted_surplus_meals: Optional[int] = None
    confidence_score_percent: Optional[int] = None
    recommended_action: Optional[str] = None


# --- Food Batch & Passport Schemas ---
class FoodBatchResponse(BaseModel):
    id: str
    donor_id: str
    donor_name: Optional[str] = None
    food_name: str
    food_category: str
    vegetarian: bool
    estimated_meals: int
    actual_meals: Optional[int]
    reported_at: datetime.datetime
    ready_at: datetime.datetime
    rescue_deadline: datetime.datetime
    seconds_remaining: int
    status: str
    urgency: str
    qr_token: Optional[str]
    confidence_score: float
    safety_status: str
    source_channel: str
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class QRScanRequest(BaseModel):
    token: str
    scanned_by: str = "Volunteer Rahul"
    scan_type: str = "PICKUP"  # PICKUP, DELIVERY, AUDIT
    latitude: Optional[float] = 28.5355
    longitude: Optional[float] = 77.2650
    notes: Optional[str] = None

class QRScanResponse(BaseModel):
    success: bool
    batch_id: str
    scan_type: str
    verification_result: str
    message: str
    timestamp: datetime.datetime
    tamper_status: str = "AUTHENTIC_UNBROKEN"


# --- Matching & Allocation Schemas ---
class ReceiverMatchInfo(BaseModel):
    receiver_id: str
    receiver_name: str
    organization_type: str
    distance_km: float
    demand_meals: int
    capacity_meals: int
    vegetarian_only: bool
    has_vehicle: bool
    reliability_score: float
    match_score: float
    score_breakdown: Dict[str, float]
    suggested_allocation_meals: int

class MatchSearchResponse(BaseModel):
    batch_id: str
    available_meals: int
    matches: List[ReceiverMatchInfo]
    suggested_total_allocated: int
    unallocated_meals: int

class AllocationItem(BaseModel):
    receiver_id: str
    meals: int

class ExecuteAllocationRequest(BaseModel):
    batch_id: str
    allocations: List[AllocationItem]

class MatchActionRequest(BaseModel):
    match_id: str
    action: str  # ACCEPT, DECLINE
    decline_reason: Optional[str] = None


# --- Dispatch & Routing Schemas ---
class Waypoint(BaseModel):
    stop_order: int
    stop_name: str
    stop_type: str  # ORIGIN_DONOR, RECEIVER_STOP, COMPLETED
    address: str
    latitude: float
    longitude: float
    eta_minutes: int
    meals_action: str

class DispatchCreateRequest(BaseModel):
    batch_id: str
    volunteer_id: Optional[str] = "vol-01"
    delivery_mode: Optional[str] = "PLATFORM_DELIVERY"  # PLATFORM_DELIVERY, NGO_SELF_PICKUP, THIRD_PARTY_PICKUP

class DispatchResponse(BaseModel):
    id: str
    batch_id: str
    food_name: str
    total_meals: int
    volunteer_id: str
    volunteer_name: str
    volunteer_phone: str
    volunteer_vehicle: str
    status: str
    pickup_eta_minutes: int
    delivery_eta_minutes: int
    waypoints: List[Waypoint] = []
    total_distance_km: float
    delivery_mode: str = "PLATFORM_DELIVERY"
    estimated_charges: float = 0.0
    created_at: datetime.datetime

class DispatchActionRequest(BaseModel):
    action: str  # ACCEPT, DECLINE, ARRIVED_PICKUP, CONFIRM_PICKUP, ARRIVED_DELIVERY, CONFIRM_DELIVERY
    notes: Optional[str] = None


# --- IoT Schemas ---
class IoTTemperatureInput(BaseModel):
    batch_id: str
    device_id: str = "IOT-AA-01"
    temperature_celsius: float
    is_simulated: bool = True

class IoTRecordResponse(BaseModel):
    id: int
    batch_id: str
    device_id: str
    temperature_celsius: float
    is_safe_zone: bool
    timestamp: datetime.datetime
    status_label: str  # "HOT_HOLDING_SAFE", "TEMPERATURE_DANGER_ZONE", "COLD_CHAIN_SAFE"
    is_simulated: bool = True


# --- Operations & Analytics Schemas ---
class TopMetrics(BaseModel):
    active_rescues: int
    meals_being_rescued: int
    urgent_batches: int
    available_receivers: int
    total_meals_rescued_today: int
    successful_rescues_today: int
    average_pickup_time_minutes: float
    average_delivery_time_minutes: float
    food_waste_avoided_kg: float

class AuditLogItem(BaseModel):
    id: int
    event_type: str
    actor_name: str
    entity_type: str
    entity_id: str
    previous_state: Optional[str]
    new_state: Optional[str]
    timestamp: datetime.datetime
    metadata: Optional[Dict[str, Any]]


# --- Authentication Schemas ---
class LoginRequest(BaseModel):
    email: str
    password: Optional[str] = "demo123"
    role: Optional[str] = None

class LoginResponse(BaseModel):
    token: str
    user_id: str
    name: str
    email: str
    role: str
    organization_id: Optional[str]
    organization_name: Optional[str]
    message: str = "Authentication successful"


# --- Chatbot Schemas ---
class ChatAction(BaseModel):
    action_type: str  # CONFIRM_SURPLUS, VIEW_BATCH, TRIGGER_DEMO, NAVIGATE_TAB
    label: str
    payload: Dict[str, Any] = {}

class ChatMessageRequest(BaseModel):
    message: str
    user_id: Optional[str] = "usr-admin-01"
    user_role: Optional[str] = "ADMIN"
    context_batch_id: Optional[str] = "AA-2026-00081"
    api_key: Optional[str] = None
    provider: Optional[str] = "groq"  # "groq", "gemini", "ollama", "openai", "auto"
    model_name: Optional[str] = "llama-3.1-8b-instant"  # or "gemma2-9b-it"
    language: Optional[str] = "en"  # "en" or "hi"

class ChatMessageResponse(BaseModel):
    reply: str
    intent: str  # REPORT_SURPLUS, STATUS_QUERY, METRICS_QUERY, TRIGGER_DEMO, RECEIVER_QUERY, GENERAL
    detected_language: str = "English"
    action: Optional[ChatAction] = None
    structured_data: Optional[Dict[str, Any]] = None
    model_used: Optional[str] = "Llama-3.1-8B-Instant (10B Lightweight Engine)"

