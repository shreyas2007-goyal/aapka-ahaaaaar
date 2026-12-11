export const dynamic = "force-dynamic";

import { q, one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk, jsonError, writeAudit } from "@/lib/server/util";
import { matchBatch, executeAllocation } from "@/lib/server/matching";
import { calculateDispatchRoute } from "@/lib/server/route_engine";
import { formatDispatchById } from "@/lib/server/dispatch";

// Port of backend/app/api/dispatch.py

export async function GET() {
  try {
    const dispatches = await q(`SELECT id FROM dispatches ORDER BY created_at DESC`);
    const out = [];
    for (const d of dispatches) out.push(await formatDispatchById(d.id));
    return jsonOk(out);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}

// Port of POST /api/dispatch
export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    const volunteerId = body.volunteer_id ?? "vol-01";

    const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [body.batch_id]);
    if (!batch) return jsonError(404, { detail: "Batch not found" });

    let volunteer = await one(`SELECT * FROM volunteers WHERE id = $1`, [volunteerId]);
    if (!volunteer) volunteer = await one(`SELECT * FROM volunteers LIMIT 1`);

    let allocs = await q(`SELECT * FROM allocations WHERE batch_id = $1`, [batch.id]);
    if (allocs.length === 0) {
      const matchesRes = await matchBatch(batch);
      const allocItems = matchesRes.matches
        .filter((m: any) => m.suggested_allocation_meals > 0)
        .map((m: any) => ({ receiver_id: m.receiver_id, meals: m.suggested_allocation_meals }));
      allocs = await executeAllocation(batch.id, allocItems);
    }

    const route = await calculateDispatchRoute(batch, volunteer, allocs);

    const dispId = `DSP-${batch.id.slice(-5)}`;
    const nowStr = nowUtc();

    await exec(
      `INSERT INTO dispatches (id, match_id, batch_id, volunteer_id, vehicle_id, pickup_eta_minutes, delivery_eta_minutes,
         status, created_at, updated_at)
       VALUES ($1,NULL,$2,$3,'veh-01',$4,$5,'ASSIGNED',$6,$6)
       ON CONFLICT (id) DO UPDATE SET batch_id=EXCLUDED.batch_id, volunteer_id=EXCLUDED.volunteer_id,
         vehicle_id='veh-01', pickup_eta_minutes=EXCLUDED.pickup_eta_minutes,
         delivery_eta_minutes=EXCLUDED.delivery_eta_minutes, status='ASSIGNED', updated_at=EXCLUDED.updated_at`,
      [dispId, batch.id, volunteer.id, route.waypoints[0]?.eta_minutes ?? 18, route.total_duration_minutes, nowStr]
    );

    await exec(
      `INSERT INTO routes (id, dispatch_id, origin_name, origin_lat, origin_lng, destination_name, destination_lat,
         destination_lng, total_distance_km, total_duration_minutes, waypoints, status, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'OPTIMIZED',$12)
       ON CONFLICT (id) DO UPDATE SET dispatch_id=EXCLUDED.dispatch_id, origin_name=EXCLUDED.origin_name,
         origin_lat=EXCLUDED.origin_lat, origin_lng=EXCLUDED.origin_lng, destination_name=EXCLUDED.destination_name,
         destination_lat=EXCLUDED.destination_lat, destination_lng=EXCLUDED.destination_lng,
         total_distance_km=EXCLUDED.total_distance_km, total_duration_minutes=EXCLUDED.total_duration_minutes,
         waypoints=EXCLUDED.waypoints, status='OPTIMIZED'`,
      [
        route.id,
        dispId,
        route.origin_name,
        route.origin_lat,
        route.origin_lng,
        route.destination_name,
        route.destination_lat,
        route.destination_lng,
        route.total_distance_km,
        route.total_duration_minutes,
        JSON.stringify(route.waypoints),
        nowStr,
      ]
    );

    await exec(`UPDATE food_batches SET status='DISPATCHED', updated_at=$1 WHERE id=$2`, [nowStr, batch.id]);

    await writeAudit({
      event_type: "DISPATCH_CREATED",
      actor_name: "SYSTEM_DISPATCHER",
      entity_type: "DISPATCH",
      entity_id: dispId,
      new_state: "ASSIGNED",
      metadata_json: {
        volunteer: volunteer.name,
        stops_count: route.waypoints.length,
        total_distance_km: route.total_distance_km,
      },
    });

    return jsonOk(await formatDispatchById(dispId));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
