import datetime
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.app.database import get_db
from backend.app.models.entities import FoodBatch, IVRCallLog, Organization

router = APIRouter(prefix="/api/ivr", tags=["IVR Phone System"])


class IVRSimulateRequest(BaseModel):
    caller_phone: str = "+91 98765 43210"
    location: str = "Grand Crystal Banquet, Haldwani"
    food_description: str = "Veg Biryani and Dal Makhani"
    estimated_meals: int = 60
    language: str = "hi"


class IVRCallResponse(BaseModel):
    id: int
    call_sid: Optional[str]
    caller_phone: Optional[str]
    location_text: str
    food_description: Optional[str]
    estimated_meals: int
    batch_id: Optional[str]
    status: str
    language: str
    created_at: datetime.datetime


def _create_batch_from_ivr(db: Session, location: str, food_desc: str, meals: int) -> FoodBatch:
    """Create a FoodBatch from IVR-reported surplus."""
    batch_num = db.query(FoodBatch).count() + 1
    batch_id = f"AA-{datetime.datetime.utcnow().year}-IVR{batch_num:04d}"
    now = datetime.datetime.utcnow()

    batch = FoodBatch(
        id=batch_id,
        donor_id="org-banquet-01",
        food_name=food_desc or "IVR Reported Surplus",
        food_category="Mixed Cooked Food",
        vegetarian=True,
        estimated_meals=meals,
        reported_at=now,
        ready_at=now,
        rescue_deadline=now + datetime.timedelta(hours=2, minutes=30),
        status="REPORTED",
        urgency="HIGH",
        qr_token=str(uuid.uuid4())[:8].upper(),
        confidence_score=0.85,
        safety_status="SAFE_HOT_HELD",
        source_channel="IVR_PHONE_CALL",
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return batch


# ---- Twilio TwiML Webhook Endpoints ----

@router.post("/voice")
def ivr_voice_greeting(response: Response):
    """Initial TwiML greeting when someone calls the IVR number."""
    response.headers["Content-Type"] = "text/xml"
    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say language="hi-IN" voice="Polly.Aditi">
        नमस्ते! आपका आहार खाद्य बचाव हेल्पलाइन में आपका स्वागत है।
        अतिरिक्त भोजन की रिपोर्ट करने के लिए 1 दबाएं।
        अंग्रेजी के लिए 2 दबाएं।
    </Say>
    <Gather input="dtmf" numDigits="1" action="/api/ivr/collect-location" method="POST">
        <Say language="hi-IN" voice="Polly.Aditi">कृपया अपना विकल्प चुनें।</Say>
    </Gather>
    <Say language="hi-IN" voice="Polly.Aditi">कोई इनपुट नहीं मिला। धन्यवाद।</Say>
</Response>"""
    return Response(content=twiml, media_type="text/xml")


@router.post("/collect-location")
def ivr_collect_location(response: Response):
    """Collect location via speech after language selection."""
    response.headers["Content-Type"] = "text/xml"
    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say language="hi-IN" voice="Polly.Aditi">
        कृपया अपना स्थान बताएं। जैसे: ग्रैंड क्रिस्टल बैंक्वेट, हल्द्वानी।
    </Say>
    <Gather input="speech" language="hi-IN" speechTimeout="3" action="/api/ivr/collect-food" method="POST">
        <Say language="hi-IN" voice="Polly.Aditi">अभी बोलें।</Say>
    </Gather>
</Response>"""
    return Response(content=twiml, media_type="text/xml")


@router.post("/collect-food")
def ivr_collect_food(response: Response):
    """Collect food description and quantity via speech."""
    response.headers["Content-Type"] = "text/xml"
    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say language="hi-IN" voice="Polly.Aditi">
        कृपया बताएं कि कितना और कैसा भोजन बचा है। जैसे: 80 प्लेट वेज बिरयानी।
    </Say>
    <Gather input="speech" language="hi-IN" speechTimeout="3" action="/api/ivr/confirm" method="POST">
        <Say language="hi-IN" voice="Polly.Aditi">अभी बोलें।</Say>
    </Gather>
</Response>"""
    return Response(content=twiml, media_type="text/xml")


@router.post("/confirm")
def ivr_confirm(response: Response):
    """Confirm the report and thank the caller."""
    response.headers["Content-Type"] = "text/xml"
    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say language="hi-IN" voice="Polly.Aditi">
        धन्यवाद! आपकी रिपोर्ट दर्ज कर ली गई है। हमारी टीम शीघ्र ही संपर्क करेगी। जय हिंद!
    </Say>
</Response>"""
    return Response(content=twiml, media_type="text/xml")


# ---- REST API Endpoints ----

@router.get("/calls")
def get_ivr_calls(limit: int = 20, db: Session = Depends(get_db)):
    """Get recent IVR-reported surplus calls for the dashboard."""
    calls = db.query(IVRCallLog).order_by(IVRCallLog.created_at.desc()).limit(limit).all()
    return [
        IVRCallResponse(
            id=c.id,
            call_sid=c.call_sid,
            caller_phone=c.caller_phone,
            location_text=c.location_text,
            food_description=c.food_description,
            estimated_meals=c.estimated_meals,
            batch_id=c.batch_id,
            status=c.status,
            language=c.language or "hi",
            created_at=c.created_at,
        )
        for c in calls
    ]


@router.post("/simulate")
def simulate_ivr_call(req: IVRSimulateRequest, db: Session = Depends(get_db)):
    """Simulate an inbound IVR call for demo/testing. Creates a real surplus batch."""
    # Create the surplus batch
    batch = _create_batch_from_ivr(db, req.location, req.food_description, req.estimated_meals)

    # Log the IVR call
    call_log = IVRCallLog(
        call_sid=f"SIM-{uuid.uuid4().hex[:8].upper()}",
        caller_phone=req.caller_phone,
        location_text=req.location,
        food_description=req.food_description,
        estimated_meals=req.estimated_meals,
        batch_id=batch.id,
        status="BATCH_CREATED",
        language=req.language,
    )
    db.add(call_log)
    db.commit()
    db.refresh(call_log)

    return {
        "success": True,
        "message": f"IVR call simulated. Batch {batch.id} created with {req.estimated_meals} meals from {req.location}.",
        "call": IVRCallResponse(
            id=call_log.id,
            call_sid=call_log.call_sid,
            caller_phone=call_log.caller_phone,
            location_text=call_log.location_text,
            food_description=call_log.food_description,
            estimated_meals=call_log.estimated_meals,
            batch_id=batch.id,
            status=call_log.status,
            language=call_log.language or "hi",
            created_at=call_log.created_at,
        ),
        "batch_id": batch.id,
    }
