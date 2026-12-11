import { one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk, jsonError, writeAudit } from "@/lib/server/util";
import { formatBatch } from "@/lib/server/batch";
import { generatePassport } from "@/lib/server/passport";
import { seedSimulatedReadings } from "@/lib/server/iot_sim";

// Port of POST /api/surplus/quick
export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    if (typeof body.food_name !== "string" || typeof body.quantity_meals !== "number") {
      return jsonError(422, { detail: "food_name and quantity_meals are required" });
    }

    const donorId = body.donor_id ?? "org-banquet-01";
    const vegetarian = body.vegetarian ?? true;
    const pickupDeadlineHours = body.pickup_deadline_hours ?? 2.5;
    const quantityMeals = body.quantity_meals;

    const cnt = await one(`SELECT count(*)::int AS n FROM food_batches`);
    const batchNum = (cnt?.n ?? 0) + 82;
    const batchId = `AA-2026-${String(batchNum).padStart(5, "0")}`;
    const now = new Date();
    const nowStr = nowUtc();
    const deadline = new Date(now.getTime() + pickupDeadlineHours * 3_600_000);

    await exec(
      `INSERT INTO food_batches (id, donor_id, food_name, food_category, vegetarian, estimated_meals,
         reported_at, ready_at, rescue_deadline, status, urgency, source_channel, confidence_score,
         safety_status, safety_notes, created_at, updated_at)
       VALUES ($1,$2,$3,'COOKED_MEAL',$4,$5,$6,$6,$7,'REPORTED',$8,'WEB_QUICK',1.0,'ELIGIBLE_FOR_RESCUE',$9,$6,$6)`,
      [
        batchId,
        donorId,
        body.food_name,
        vegetarian,
        quantityMeals,
        nowStr,
        deadline.toISOString().slice(0, 19),
        quantityMeals >= 75 ? "HIGH" : "NORMAL",
        body.safety_notes ?? "Cooked 2 hours ago. Hot held.",
      ]
    );

    await exec(
      `INSERT INTO food_items (batch_id, name, estimated_meals, fullness_percentage, is_veg, confidence)
       VALUES ($1,$2,$3,100.0,$4,1.0)`,
      [batchId, body.food_name, quantityMeals, vegetarian]
    );

    await generatePassport(batchId);
    await seedSimulatedReadings(batchId);

    await writeAudit({
      event_type: "SURPLUS_REPORTED",
      actor_name: "DONOR_DIRECT",
      entity_type: "FOOD_BATCH",
      entity_id: batchId,
      new_state: "REPORTED",
      metadata_json: { meals: quantityMeals, quick_report: true },
    });

    const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batchId]);
    return jsonOk(await formatBatch(batch));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
