import { jsonOk, jsonError, round } from "@/lib/server/util";

// Port of backend/app/api/ai.py -> POST /api/ai/vision (VisionEstimator.estimate_from_image)

export async function POST(req: Request) {
  try {
    // Parse body to mirror FastAPI request handling (fields are optional in VisionEstimateRequest)
    try {
      await req.json();
    } catch {}

    const trays = [
      {
        tray_id: "TRAY-01",
        food_type: "Shahi Paneer (Gravy Tray)",
        estimated_fullness: 0.45,
        estimated_meals: 32,
        confidence: 0.88,
        bounding_box: { x: 0.08, y: 0.15, width: 0.38, height: 0.65 },
      },
      {
        tray_id: "TRAY-02",
        food_type: "Veg Dum Biryani (Large Deep Tray)",
        estimated_fullness: 0.6,
        estimated_meals: 48,
        confidence: 0.92,
        bounding_box: { x: 0.52, y: 0.12, width: 0.42, height: 0.72 },
      },
    ];

    const totalMeals = trays.reduce((acc, t) => acc + t.estimated_meals, 0);
    const overallConf = round(
      trays.reduce((acc, t) => acc + t.confidence, 0) / trays.length,
      2
    );

    return jsonOk({
      detected_trays: trays,
      total_estimated_meals: totalMeals,
      overall_confidence: overallConf,
      food_safety_disclaimer:
        "AI ESTIMATE (NON-CERTIFYING): Computer vision estimates tray fullness and portion volume only. " +
        "It does NOT certify food safety, microbial freshness, or edibility. Human/Receiver verification required.",
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
