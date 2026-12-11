export const dynamic = "force-dynamic";

import { jsonOk, jsonError } from "@/lib/server/util";
import { getActiveWeddingZones, MAX_DELIVERY_RADIUS_CEILING_KM } from "@/lib/server/cascade";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const radiusParam = url.searchParams.get("radius_km");
    const radiusKm = radiusParam !== null ? parseFloat(radiusParam) : 5.0;
    const effectiveRadius = Math.min(isNaN(radiusKm) ? 5.0 : radiusKm, MAX_DELIVERY_RADIUS_CEILING_KM);

    const zones = await getActiveWeddingZones(effectiveRadius);
    return jsonOk({
      active_clusters_count: zones.length,
      protocol: "CONCENTRIC_RING_WATERFALL_20KM_MAX",
      current_radius_km: effectiveRadius,
      max_radius_ceiling_km: MAX_DELIVERY_RADIUS_CEILING_KM,
      is_at_max_ceiling: effectiveRadius >= MAX_DELIVERY_RADIUS_CEILING_KM,
      safety_rationale: "20 km hard ceiling prevents food temperature danger zone breach in urban transit.",
      zones,
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
