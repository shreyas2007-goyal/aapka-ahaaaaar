export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";

// Port of GET /api/dispatch/fleet
export async function GET() {
  try {
    const volunteers = await q(`SELECT * FROM volunteers`);
    const fleet = [];
    for (const v of volunteers) {
      const veh = await q(`SELECT * FROM vehicles WHERE volunteer_id = $1 LIMIT 1`, [v.id]);
      fleet.push({
        id: v.id,
        name: v.name,
        phone: v.phone,
        vehicle_type: v.vehicle_type,
        vehicle_capacity_meals: v.vehicle_capacity_meals,
        license_plate: veh[0] ? veh[0].license_plate : "N/A",
        has_insulated_box: veh[0] ? veh[0].has_insulated_box : true,
        current_latitude: v.current_latitude,
        current_longitude: v.current_longitude,
        reliability_score: v.reliability_score,
        rating: v.rating,
        is_available: v.is_available,
      });
    }
    return jsonOk({ total_fleet_units: fleet.length, fleet });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
