import { one, exec, nowUtc, plusMinutes } from "@/lib/server/db";
import { jsonOk, jsonError, writeAudit } from "@/lib/server/util";
import { matchBatch } from "@/lib/server/matching";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const restaurantId: string = body.restaurant_id ?? "org-restaurant-01";
    const bagName: string = body.bag_name ?? "Surplus Dinner Pack";
    const items: any[] = Array.isArray(body.items) ? body.items : [];
    const totalEstimatedMeals: number = body.total_estimated_meals ?? 15;
    const safetyWindowHours: number = body.safety_window_hours ?? 2.0;

    const donor = await one(`SELECT * FROM organizations WHERE id = $1`, [restaurantId]);
    const donorName = donor ? donor.name : "The Saffron Bistro (GK-2)";

    const now = new Date();
    const nowStr = nowUtc();
    const expiryStr = plusMinutes(nowStr, safetyWindowHours * 60);

    const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(now.getUTCDate()).padStart(2, "0");
    const batchId = `RS-${mm}${dd}-${donorName.slice(0, 3).toUpperCase()}-${totalEstimatedMeals}`;

    const allVeg = items.length > 0 ? items.every((i) => Boolean(i.vegetarian)) : true;

    await exec(
      `INSERT INTO food_batches (id, donor_id, food_name, food_category, vegetarian, estimated_meals,
         prepared_at, reported_at, ready_at, rescue_deadline, status, urgency, source_channel,
         safety_status, created_at, updated_at)
       VALUES ($1,$2,$3,'COOKED_MEAL',$4,$5,$6,$6,$6,$7,'REPORTED','HIGH','RESTAURANT_PORTAL','SAFE_UNCONFIRMED',$6,$6)
       ON CONFLICT (id) DO UPDATE SET
         food_name=EXCLUDED.food_name,
         estimated_meals=EXCLUDED.estimated_meals,
         vegetarian=EXCLUDED.vegetarian,
         rescue_deadline=EXCLUDED.rescue_deadline,
         status='REPORTED',
         updated_at=EXCLUDED.updated_at`,
      [batchId, restaurantId, bagName, allVeg, totalEstimatedMeals, nowStr, expiryStr]
    );

    for (const item of items) {
      await exec(
        `INSERT INTO food_items (batch_id, name, estimated_meals, fullness_percentage, is_veg, confidence)
         VALUES ($1,$2,$3,100.0,$4,0.95)`,
        [batchId, item.name, item.quantity ?? 1, Boolean(item.vegetarian ?? true)]
      );
    }

    await writeAudit({
      event_type: "RESTAURANT_SURPLUS_REPORTED",
      actor_name: donorName,
      entity_type: "FOOD_BATCH",
      entity_id: batchId,
      previous_state: "NONE",
      new_state: "REPORTED",
      metadata_json: {
        item_count: items.length,
        safety_window_hours: safetyWindowHours,
      },
    });

    const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batchId]);
    const matchRes = batch ? await matchBatch(batch) : { matches: [] };

    return jsonOk({
      success: true,
      batch_id: batchId,
      food_name: bagName,
      donor_name: donorName,
      items_count: items.length,
      safety_window: `${safetyWindowHours} hours`,
      expiry_time: expiryStr,
      matched_receivers: matchRes.matches.slice(0, 3),
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
