export const dynamic = "force-dynamic";

import { q, one } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET() {
  const receivers = await q(
    `SELECT * FROM organizations WHERE type IN ('RECEIVER_NGO', 'RECEIVER_SHELTER', 'RECEIVER_KITCHEN')`
  );

  const results = [];
  for (const r of receivers) {
    const demand = await one(
      `SELECT * FROM receiver_demands WHERE receiver_id = $1 LIMIT 1`,
      [r.id]
    );
    results.push({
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

  return jsonOk(results);
}
