import { one, exec, nowUtc, plusMinutes } from "@/lib/server/db";
import { jsonOk, jsonError, writeAudit } from "@/lib/server/util";
import { formatBatch } from "@/lib/server/batch";
import { generatePassport } from "@/lib/server/passport";
import { seedSimulatedReadings } from "@/lib/server/iot_sim";

// Port of POST /api/surplus/confirm
export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    const foodName = body.food_name;
    const estimatedMeals = body.estimated_meals;
    const vegetarian = body.vegetarian;
    if (typeof foodName !== "string" || typeof estimatedMeals !== "number" || typeof vegetarian !== "boolean") {
      return jsonError(422, { detail: "food_name, estimated_meals and vegetarian are required" });
    }

    const donorId = body.donor_id ?? "org-banquet-01";
    const urgency = body.urgency ?? "HIGH";
    const sourceChannel = body.source_channel ?? "WEB_AI";

    const cnt = await one(`SELECT count(*)::int AS n FROM food_batches`);
    const batchNum = (cnt?.n ?? 0) + 82;
    const batchId = `AA-2026-${String(batchNum).padStart(5, "0")}`;
    const now = new Date();
    const nowStr = nowUtc();
    const deadline = plusMinutes(now, 150); // +2h30

    const donorOrg = await one(`SELECT * FROM organizations WHERE id = $1`, [donorId]);
    const resolvedDonorId = donorOrg ? donorOrg.id : "org-banquet-01";

    await exec(
      `INSERT INTO food_batches (id, donor_id, event_id, food_name, food_category, vegetarian, estimated_meals,
         reported_at, ready_at, rescue_deadline, status, urgency, source_channel, input_text, confidence_score,
         safety_status, safety_notes, created_at, updated_at)
       VALUES ($1,$2,$3,$4,'COOKED_MEAL',$5,$6,$7,$7,$8,'REPORTED',$9,$10,$11,0.94,'ELIGIBLE_FOR_RESCUE',$12,$7,$7)`,
      [
        batchId,
        resolvedDonorId,
        body.event_id ?? null,
        foodName,
        vegetarian,
        estimatedMeals,
        nowStr,
        deadline,
        urgency,
        sourceChannel,
        body.input_text ?? null,
        body.safety_notes ?? "Freshly prepared banquet food.",
      ]
    );

    const items = Array.isArray(body.food_items) ? body.food_items : [];
    if (items.length > 0) {
      for (const it of items) {
        await exec(
          `INSERT INTO food_items (batch_id, name, estimated_meals, fullness_percentage, is_veg, confidence)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            batchId,
            it.name,
            it.estimated_meals ?? 0,
            it.fullness_percentage ?? 100.0,
            it.is_veg ?? true,
            it.confidence ?? 0.9,
          ]
        );
      }
    } else {
      await exec(
        `INSERT INTO food_items (batch_id, name, estimated_meals, fullness_percentage, is_veg, confidence)
         VALUES ($1,$2,$3,100.0,$4,0.94)`,
        [batchId, foodName, estimatedMeals, vegetarian]
      );
    }

    await generatePassport(batchId);
    await seedSimulatedReadings(batchId);

    await writeAudit({
      event_type: "SURPLUS_REPORTED",
      actor_name: "DONOR_PORTAL",
      entity_type: "FOOD_BATCH",
      entity_id: batchId,
      new_state: "REPORTED",
      metadata_json: { meals: estimatedMeals, channel: sourceChannel, vegetarian },
    });

    const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batchId]);
    return jsonOk(await formatBatch(batch));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
