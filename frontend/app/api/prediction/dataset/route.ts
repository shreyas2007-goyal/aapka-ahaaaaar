export const dynamic = "force-dynamic";

import { jsonOk, jsonError } from "@/lib/server/util";
import { getDatasetSamples, getMlInsights } from "@/lib/server/prediction";

// Port of backend/app/api/prediction.py -> GET /api/prediction/dataset

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limitParam = Number(url.searchParams.get("limit") ?? 100);
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.floor(limitParam) : 100;

    const samples = getDatasetSamples(limit);
    const insights = getMlInsights();

    return jsonOk({
      total_records_in_dataset: insights.dataset_records_count ?? 10000,
      returned_records: samples.length,
      source: "backend/app/data/historical_event_catering_10k.csv",
      model_type: "RandomForestRegressor (150 Estimators, Trained on 10,000 Events)",
      records: samples,
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
