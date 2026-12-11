export const dynamic = "force-dynamic";

import { one } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";

// Port of GET /api/routes/{route_id}
export async function GET(_req: Request, ctx: { params: Promise<{ route_id: string }> }) {
  try {
    const { route_id } = await ctx.params;
    const route = await one(`SELECT * FROM routes WHERE id = $1`, [route_id]);
    if (!route) return jsonError(404, { detail: "Route not found" });
    return jsonOk({
      id: route.id,
      dispatch_id: route.dispatch_id,
      origin_name: route.origin_name,
      origin_lat: route.origin_lat,
      origin_lng: route.origin_lng,
      destination_name: route.destination_name,
      destination_lat: route.destination_lat,
      destination_lng: route.destination_lng,
      total_distance_km: route.total_distance_km,
      total_duration_minutes: route.total_duration_minutes,
      waypoints: route.waypoints,
      status: route.status,
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
