export const dynamic = "force-dynamic";

import { one } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET(
  _req: Request,
  ctx: { params: Record<string, string> }
) {
  const { receiver_id } = ctx.params;
  const r = await one(`SELECT * FROM organizations WHERE id = $1`, [
    receiver_id,
  ]);
  if (!r) {
    return jsonError(404, { detail: "Receiver organization not found" });
  }

  const demand = await one(
    `SELECT * FROM receiver_demands WHERE receiver_id = $1 LIMIT 1`,
    [r.id]
  );

  return jsonOk({
    id: r.id,
    name: r.name,
    type: r.type,
    verified: r.verified,
    address: r.address,
    latitude: r.latitude,
    longitude: r.longitude,
    capacity_meals: demand ? demand.capacity_meals : r.capacity_meals,
    demand_meals: demand ? demand.demand_meals : 0,
    vegetarian_only: demand ? demand.vegetarian_only : true,
    has_vehicle: demand ? demand.has_vehicle : false,
    reliability_score: r.reliability_score,
    is_active: demand ? demand.is_active : true,
  });
}
