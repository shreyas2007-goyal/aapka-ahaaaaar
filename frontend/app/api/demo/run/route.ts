import { one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk, jsonError, writeAudit } from "@/lib/server/util";
import { matchBatch, executeAllocation } from "@/lib/server/matching";
import { calculateDispatchRoute } from "@/lib/server/route_engine";
import { generatePassport } from "@/lib/server/passport";
import { seedDatabaseReset } from "@/lib/server/seed";

// Port of POST /api/demo/run (flagship 10-step rescue workflow)
export async function POST() {
  try {
    const now = new Date();
    const nowStr = nowUtc();
    const batchId = "AA-2026-00081";

    let batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batchId]);
    if (!batch) {
      await seedDatabaseReset();
      batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batchId]);
    }

    // Steps 1-3: MATCHING
    await exec(`UPDATE food_batches SET status = 'MATCHING', updated_at = $1 WHERE id = $2`, [nowStr, batch.id]);
    batch.status = "MATCHING";

    // Step 4: smart matching
    await matchBatch(batch);

    // Step 5: allocation
    const allocs = await executeAllocation(batch.id, [
      { receiver_id: "rec-ngo-01", meals: 50 },
      { receiver_id: "rec-shelter-02", meals: 30 },
    ]);

    // Steps 6-7: dispatch + route
    const volunteer = await one(`SELECT * FROM volunteers WHERE id = $1`, ["vol-01"]);
    const route = await calculateDispatchRoute(batch, volunteer, allocs);

    const dispId = `DSP-${batch.id.slice(-5)}`;
    const pickupAt = new Date(now.getTime() - 25 * 60_000).toISOString().slice(0, 19);
    const deliveryAt = new Date(now.getTime() - 4 * 60_000).toISOString().slice(0, 19);

    await exec(
      `INSERT INTO dispatches (id, match_id, batch_id, volunteer_id, vehicle_id, pickup_eta_minutes, delivery_eta_minutes,
         status, pickup_at, delivery_at, notes, created_at, updated_at)
       VALUES ($1,NULL,$2,$3,'veh-01',18,35,'DELIVERED',$4,$5,'Judge Demo automated execution completed successfully.',$6,$6)
       ON CONFLICT (id) DO UPDATE SET batch_id=EXCLUDED.batch_id, volunteer_id=EXCLUDED.volunteer_id,
         vehicle_id=EXCLUDED.vehicle_id, pickup_eta_minutes=EXCLUDED.pickup_eta_minutes,
         delivery_eta_minutes=EXCLUDED.delivery_eta_minutes, status=EXCLUDED.status,
         pickup_at=EXCLUDED.pickup_at, delivery_at=EXCLUDED.delivery_at, notes=EXCLUDED.notes,
         updated_at=EXCLUDED.updated_at`,
      [dispId, batch.id, volunteer.id, pickupAt, deliveryAt, nowStr]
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

    // Steps 8-9: passport verification + batch transition
    await generatePassport(batch.id);
    await exec(
      `UPDATE food_passports SET pickup_verified_at=$1, delivery_verified_at=$2, is_consumed=true, is_valid=false WHERE batch_id=$3`,
      [pickupAt, deliveryAt, batch.id]
    );
    await exec(
      `UPDATE food_batches SET status='DELIVERED', actual_meals=80, updated_at=$1 WHERE id=$2`,
      [nowStr, batch.id]
    );

    await writeAudit({
      event_type: "DEMO_RUN_COMPLETED",
      actor_name: "DEMO_CONTROLLER",
      entity_type: "SYSTEM",
      entity_id: batch.id,
      previous_state: "REPORTED",
      new_state: "DELIVERED",
      metadata_json: {
        meals_rescued: 80,
        receivers_served: ["Aahar Mitra Foundation (NGO A)", "Saket Community Shelter (Shelter B)"],
        volunteer: volunteer.name,
        route_distance_km: route.total_distance_km,
      },
    });

    return jsonOk({
      success: true,
      batch_id: batch.id,
      status: "DELIVERED",
      meals_rescued: 80,
      allocations: [
        { receiver: "NGO A", meals: 50 },
        { receiver: "Shelter B", meals: 30 },
      ],
      volunteer: volunteer.name,
      total_distance_km: route.total_distance_km,
      message: "Demo rescue executed end-to-end. 80 meals successfully rescued and delivered!",
    });
  } catch (e: any) {
    return jsonError(400, { detail: String(e?.message || e) });
  }
}
