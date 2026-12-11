export const dynamic = "force-dynamic";

import { jsonOk, jsonError } from "@/lib/server/util";
import { getMlInsights } from "@/lib/server/prediction";

// Port of backend/app/api/prediction.py -> GET /api/prediction/ml-insights

export async function GET() {
  try {
    return jsonOk(getMlInsights());
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
