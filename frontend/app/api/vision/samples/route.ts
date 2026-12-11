export const dynamic = "force-dynamic";

import { jsonOk } from "@/lib/server/util";
import { PRESET_SAMPLES } from "@/lib/server/vision";

export async function GET() {
  const list = Object.entries(PRESET_SAMPLES).map(([k, v]) => ({
    id: k,
    title: v.food_name,
    category: v.category,
    expected_grade: v.quality_grade,
    expected_score: v.freshness_score,
    channel: v.recommended_channel,
  }));
  return jsonOk(list);
}
