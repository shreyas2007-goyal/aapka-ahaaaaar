from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.matching.cascade import (
    WeddingClusterEngine,
    TimeGatedConcentricProtocol,
    MAX_DELIVERY_RADIUS_CEILING_KM
)

router = APIRouter(prefix="/api/clusters", tags=["Concentric Ring Wedding Geo-Clusters (5km - 20km) & Chained Allocation"])


class BroadcastRequest(BaseModel):
    event_id: str = "evt-2026-wedding"
    surplus_meals: int = 100
    radius_km: float = 5.0


class RadiusExpansionRequest(BaseModel):
    event_id: str = "evt-2026-wedding"
    target_radius_km: float = 10.0


class PercentageAllocationItem(BaseModel):
    receiver_id: str
    receiver_name: str
    percentage: float  # e.g. 20.0
    distance_km: Optional[float] = 2.0


class ChainedAllocationRequest(BaseModel):
    event_id: Optional[str] = "evt-2026-wedding"
    total_surplus_meals: int = 100
    claims: List[PercentageAllocationItem]
    auto_balance: Optional[bool] = True


@router.get("/weddings")
def get_wedding_clusters(
    radius_km: float = Query(default=5.0, description="Concentric ring radius in km (5, 10, 15, or 20 max)"),
    db: Session = Depends(get_db)
):
    """
    Returns all active wedding venues with concentric geofence zones
    (5km, 10km, 15km, or maximum 20km hard ceiling) with nearby candidate NGOs and shelters.
    """
    effective_radius = min(float(radius_km), MAX_DELIVERY_RADIUS_CEILING_KM)
    zones = WeddingClusterEngine.get_active_wedding_zones(db, max_radius_km=effective_radius)
    return {
        "active_clusters_count": len(zones),
        "protocol": "CONCENTRIC_RING_WATERFALL_20KM_MAX",
        "current_radius_km": effective_radius,
        "max_radius_ceiling_km": MAX_DELIVERY_RADIUS_CEILING_KM,
        "is_at_max_ceiling": effective_radius >= MAX_DELIVERY_RADIUS_CEILING_KM,
        "safety_rationale": "20 km hard ceiling prevents food temperature danger zone breach in urban transit.",
        "zones": zones
    }


@router.post("/expand-radius")
def expand_cluster_radius(req: RadiusExpansionRequest, db: Session = Depends(get_db)):
    """
    Expands the concentric rescue ring from 5km -> 10km -> 15km -> 20km max.
    If the requested radius exceeds 20km, it automatically clamps to 20km to protect food safety.
    """
    effective_radius = min(float(req.target_radius_km), MAX_DELIVERY_RADIUS_CEILING_KM)
    zones = WeddingClusterEngine.get_active_wedding_zones(db, max_radius_km=effective_radius)
    matched = next((z for z in zones if z["event_id"] == req.event_id), None)
    if not matched and zones:
        matched = zones[0]

    return {
        "success": True,
        "requested_radius_km": req.target_radius_km,
        "effective_radius_km": effective_radius,
        "is_at_max_ceiling": effective_radius >= MAX_DELIVERY_RADIUS_CEILING_KM,
        "ring_breakdown": matched["ring_breakdown"] if matched else {},
        "total_ngos_available": len(matched["nearby_ngos"]) if matched else 0,
        "ngos": matched["nearby_ngos"] if matched else [],
        "message": (
            f"Expanded cluster to {effective_radius} km ring. {len(matched['nearby_ngos']) if matched else 0} NGOs active."
            if effective_radius < MAX_DELIVERY_RADIUS_CEILING_KM
            else "Reached maximum 20 km safety perimeter. Transit times beyond 20km violate cooked food hot-holding limits."
        )
    }


@router.post("/broadcast-5km")
@router.post("/broadcast-concentric")
def trigger_concentric_broadcast(req: BroadcastRequest, db: Session = Depends(get_db)):
    """
    Simulates immediate multi-channel broadcast (WhatsApp, SMS, IVR Call)
    to all verified NGOs situated within the active concentric ring (up to 20 km max).
    """
    res = WeddingClusterEngine.simulate_ring_broadcast(
        db,
        event_id=req.event_id,
        surplus_meals=req.surplus_meals,
        radius_km=req.radius_km
    )
    return res


@router.post("/chained-allocation")
def compute_chained_allocation(req: ChainedAllocationRequest):
    """
    Executes the percentage-based chained waterfall handoff with auto-balance protection:
    If total claims exceed 100%, claims are safely clamped to respect the total food surplus pool.
    """
    raw_claims = [item.model_dump() for item in req.claims]
    res = WeddingClusterEngine.calculate_chained_allocation(
        total_surplus_meals=req.total_surplus_meals,
        allocations_percentages=raw_claims,
        auto_balance=req.auto_balance if req.auto_balance is not None else True
    )
    return res


class VoiceCallRequest(BaseModel):
    phone_number: str = "+919871111223"
    ngo_name: str = "Aahar Mitra Foundation (NGO A)"
    event_id: str = "evt-2026-wedding"
    venue_name: Optional[str] = "Grand Crystal Banquet"
    ring_tier: Optional[int] = 1
    distance_km: Optional[float] = 1.8
    next_target_ring: Optional[str] = None
    surplus_meals: int = 100
    claimed_meals_requested: Optional[int] = None
    voice_input_transcript: Optional[str] = None
    simulated_dtmf_choice: Optional[str] = "1"
    language: Optional[str] = "hi"


@router.post("/trigger-voice-call")
def trigger_automated_ngo_voice_call(req: VoiceCallRequest):
    """
    AI Hindi Voice Agent Outbound Telecom Gateway:
    1. Speaks in clear Hindi tailored to whichever Ring & Distance is being contacted:
       'नमस्ते! अपना आहार फ़ूड रेस्क्यू से बात कर रहे हैं। [NGO Name] के लिए, [Distance] किमी दूर [Venue] पर [Meals] ताज़ा भोजन उपलब्ध है...'
    2. Synthesizes telecommunication beep tone.
    3. NGO answers over voice with exact required portions.
    4. Confirms claim & auto-cascades residual food directly to the next concentric ring.
    5. Optionally dials real physical GSM phone via Twilio REST API if TWILIO credentials are set in .env.
    """
    import os
    import uuid
    call_id = f"CALL-IVR-{uuid.uuid4().hex[:8].upper()}"

    # Calculate claimed meals
    if req.claimed_meals_requested is not None and req.claimed_meals_requested > 0:
        claimed_meals = min(req.surplus_meals, req.claimed_meals_requested)
        claimed_pct = round((claimed_meals / req.surplus_meals) * 100.0, 1)
    else:
        percentage_map = {"1": 20.0, "2": 50.0, "3": 0.0}
        claimed_pct = percentage_map.get(req.simulated_dtmf_choice, 50.0)
        claimed_meals = int(round(req.surplus_meals * (claimed_pct / 100.0)))

    venue = req.venue_name or "ग्रैंड क्रिस्टल बैंक्वेट"
    dist_text = f"{req.distance_km} किलोमीटर दूर " if req.distance_km else ""
    ring_num = req.ring_tier or 1
    next_ring = req.next_target_ring or (f"रिंग {min(4, ring_num + 1)}" if (req.surplus_meals - claimed_meals) > 0 else "सफल वितरण")

    # Dynamic Hindi IVR Speech Prompts across all kilometer radiuses
    hindi_ivr_prompt = (
        f"नमस्ते! अपना आहार फ़ूड रेस्क्यू से बात कर रहे हैं। "
        f"{req.ngo_name} के लिए, {dist_text}{venue} पर {req.surplus_meals} ताज़ा शाकाहारी भोजन उपलब्ध है। "
        f"आपको कितने लोगों का भोजन चाहिए? बीप की आवाज़ के बाद बोलें..."
    )

    hindi_confirmation_script = (
        f"धन्यवाद! {claimed_meals} लोगों का भोजन {req.ngo_name} के लिए लॉक कर दिया गया है। "
        f"{f'बाकी बचा {req.surplus_meals - claimed_meals} भोजन {next_ring} के अगले आश्रम को ट्रांसफर किया जाएगा। ' if (req.surplus_meals - claimed_meals) > 0 else 'पूरा 100% भोजन सफलता से बुक हो गया है। '}"
        f"वॉलंटियर विक्रम शर्मा टाटा ऐस ई-वाहन से जल्द पहुंचेगा। प्रणाम!"
        if claimed_meals > 0
        else f"कोई बात नहीं। यह भोजन {next_ring} के अगले आश्रम को ट्रांसफर किया जा रहा है। धन्यवाद!"
    )

    # Check for real Twilio GSM dispatch credentials
    twilio_sid = os.environ.get("TWILIO_ACCOUNT_SID")
    twilio_token = os.environ.get("TWILIO_AUTH_TOKEN")
    twilio_from = os.environ.get("TWILIO_PHONE_NUMBER")
    twilio_dispatched = False
    twilio_call_sid = None

    if twilio_sid and twilio_token and twilio_from:
        try:
            from twilio.rest import Client
            client = Client(twilio_sid, twilio_token)
            twiml_msg = (
                f"<Response>"
                f"<Say language='hi-IN' voice='Polly.Aditi'>{hindi_ivr_prompt}</Say>"
                f"<Pause length='1'/>"
                f"<Play>https://actions.google.com/sounds/v1/alarms/beep_short.ogg</Play>"
                f"<Pause length='3'/>"
                f"<Say language='hi-IN' voice='Polly.Aditi'>{hindi_confirmation_script}</Say>"
                f"</Response>"
            )
            call = client.calls.create(
                to=req.phone_number,
                from_=twilio_from,
                twiml=twiml_msg
            )
            twilio_dispatched = True
            twilio_call_sid = call.sid
        except Exception as err:
            print(f"Twilio live dispatch note: {err}")

    return {
        "success": True,
        "call_id": call_id,
        "target_phone": req.phone_number,
        "ngo_name": req.ngo_name,
        "call_status": "COMPLETED",
        "duration_seconds": 32,
        "telecom_carrier": "Airtel / Jio GSM Cloud Voice Gateway",
        "language": req.language or "hi",
        "ivr_script": hindi_ivr_prompt,
        "hindi_ivr_prompt": hindi_ivr_prompt,
        "hindi_confirmation_script": hindi_confirmation_script,
        "voice_input_transcript": req.voice_input_transcript or f"हमें {claimed_meals} लोगों का भोजन चाहिए",
        "claimed_percentage": claimed_pct,
        "claimed_meals": claimed_meals,
        "remaining_unclaimed_meals": req.surplus_meals - claimed_meals,
        "chain_handoff_status": "QUEUED_TO_NEXT_NGO",
        "twilio_dispatched": twilio_dispatched,
        "twilio_call_sid": twilio_call_sid,
        "message": (
            f"AI Hindi Voice Agent successfully connected to {req.phone_number}! "
            f"NGO requested {claimed_meals} meals via voice. "
            f"Residual {req.surplus_meals - claimed_meals} meals cascaded to Ring 2."
        )
    }


class TimeGatedRequest(BaseModel):
    event_id: str = "evt-2026-wedding"
    elapsed_minutes: float = 0.0
    surplus_meals: int = 100
    accepted_in_active_ring: Optional[bool] = False


@router.post("/time-gated-cascade")
def get_time_gated_cascade_state(req: TimeGatedRequest, db: Session = Depends(get_db)):
    """
    10-Minute Time-Gated Concentric Notification Protocol:
    - 0–10 min: Exclusive alerts to Ring 1 (0–5 km). If accepted -> packed & transferred.
    - 10–20 min: Unlocks Ring 2 (5–10 km) if unaccepted.
    - 20–30 min: Unlocks Ring 3 (10–15 km) if unaccepted.
    - 30–40 min: Unlocks Ring 4 (15–20 km Max) if unaccepted.
    """
    receivers_data = TimeGatedConcentricProtocol.filter_notified_receivers(
        db,
        elapsed_minutes=req.elapsed_minutes,
        event_id=req.event_id
    )

    if req.accepted_in_active_ring:
        return {
            "success": True,
            "escalation_halted": True,
            "lifecycle_state": "PACKING_AND_TRANSFER_IN_PROGRESS",
            "accepted_at_ring": receivers_data["status"]["active_tier"],
            "accepted_ring_label": receivers_data["status"]["ring_label"],
            "elapsed_minutes": req.elapsed_minutes,
            "message": (
                f"Surplus accepted by NGO in {receivers_data['status']['ring_label']}! "
                "Escalation halted. Food is packed into thermal cambros and courier is dispatched."
            ),
            "dispatched_receivers": receivers_data["notified_receivers"],
            "status": receivers_data["status"]
        }

    return {
        "success": True,
        "escalation_halted": False,
        "lifecycle_state": "WAITING_RING_ACCEPTANCE",
        "elapsed_minutes": req.elapsed_minutes,
        "receivers_data": receivers_data,
        "status": receivers_data["status"],
        "message": (
            f"Active Window: {receivers_data['status']['ring_label']}. "
            f"{receivers_data['status']['countdown_seconds']}s remaining before auto-escalating."
            if not receivers_data["status"].get("is_expired")
            else "Thermal cooked window expired. Diverted to green biogas pathway."
        )
    }


