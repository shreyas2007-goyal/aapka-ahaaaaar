import { jsonOk, jsonError } from "@/lib/server/util";
import { retrainModels } from "@/lib/server/prediction";

// Port of backend/app/api/prediction.py -> POST /api/prediction/train

export async function POST() {
  try {
    const metrics = retrainModels();
    return jsonOk({
      message: "Models successfully re-trained on 10,000 historical catering records!",
      metrics,
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
