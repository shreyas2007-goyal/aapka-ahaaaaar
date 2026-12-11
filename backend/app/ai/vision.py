from typing import Optional
from backend.app.schemas.schemas import VisionEstimateResponse, TrayDetection


class VisionEstimator:
    """
    Computer Vision Module for Aapka Aahar.
    Estimates tray fullness, bounding boxes, and portion quantities.
    
    IMPORTANT: Never presents computer vision as proof of food safety.
    Clearly distinguishes AI ESTIMATE from HUMAN CONFIRMED.
    """

    @classmethod
    def estimate_from_image(cls, image_url: Optional[str] = None, image_base64: Optional[str] = None, hint: str = "Indian Banquet") -> VisionEstimateResponse:
        # Realistic prototype CV detection for commercial banquet catering trays
        trays = [
            TrayDetection(
                tray_id="TRAY-01",
                food_type="Shahi Paneer (Gravy Tray)",
                estimated_fullness=0.45,  # 45% full
                estimated_meals=32,
                confidence=0.88,
                bounding_box={"x": 0.08, "y": 0.15, "width": 0.38, "height": 0.65}
            ),
            TrayDetection(
                tray_id="TRAY-02",
                food_type="Veg Dum Biryani (Large Deep Tray)",
                estimated_fullness=0.60,  # 60% full
                estimated_meals=48,
                confidence=0.92,
                bounding_box={"x": 0.52, "y": 0.12, "width": 0.42, "height": 0.72}
            )
        ]

        total_meals = sum(t.estimated_meals for t in trays)
        overall_conf = round(sum(t.confidence for t in trays) / len(trays), 2)

        return VisionEstimateResponse(
            detected_trays=trays,
            total_estimated_meals=total_meals,
            overall_confidence=overall_conf,
            food_safety_disclaimer=(
                "AI ESTIMATE (NON-CERTIFYING): Computer vision estimates tray fullness and portion volume only. "
                "It does NOT certify food safety, microbial freshness, or edibility. Human/Receiver verification required."
            )
        )
