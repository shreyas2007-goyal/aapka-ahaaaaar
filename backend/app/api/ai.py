import datetime
from fastapi import APIRouter, HTTPException
from backend.app.schemas.schemas import (
    AIExtractRequest,
    AIExtractionResult,
    VisionEstimateRequest,
    VisionEstimateResponse
)
from backend.app.ai.extractor import AIExtractionEngine
from backend.app.ai.vision import VisionEstimator

router = APIRouter(prefix="/api/ai", tags=["AI Engine"])


@router.post("/extract", response_model=AIExtractionResult)
def extract_surplus_data(req: AIExtractRequest):
    """
    Multilingual AI intake endpoint.
    Accepts Hindi, Hinglish, or English unstructured surplus text.
    Extracts structured schema with confidence scoring.
    """
    if not req.text or not req.text.strip():
        raise HTTPException(status_code=400, detail="Input text cannot be empty")
    return AIExtractionEngine.process_text(req.text, req.language_hint or "auto")


@router.post("/transcribe", response_model=AIExtractionResult)
def transcribe_and_extract(voice_text: str):
    """
    Simulated Speech-to-Text pipeline.
    Takes voice audio transcription and feeds into structured NLP extraction.
    """
    return AIExtractionEngine.process_text(voice_text, "auto")


@router.post("/vision", response_model=VisionEstimateResponse)
def estimate_from_image(req: VisionEstimateRequest):
    """
    Computer vision endpoint for catering tray fullness estimation.
    Strictly marked AI ESTIMATE (NON-CERTIFYING).
    """
    return VisionEstimator.estimate_from_image(
        image_url=req.image_url,
        image_base64=req.image_base64,
        hint=req.dish_category_hint or "Indian Banquet"
    )
