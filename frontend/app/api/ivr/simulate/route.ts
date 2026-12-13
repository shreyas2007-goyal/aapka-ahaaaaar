import { nowUtc, plusMinutes, withTx } from "@/lib/server/db";
import { jsonOk, tokenHex } from "@/lib/server/util";
import { dispatchTwilioAlert, normalizeIndianPhone } from "@/lib/server/phone_gateway";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const caller_phone = normalizeIndianPhone(String(body.caller_phone ?? "")) || (body.caller_phone ?? "+91 98765 43210");
  const location = body.location ?? "Grand Crystal Banquet, Haldwani";
  const food_description = body.food_description ?? "Veg Biryani and Dal Makhani";
  const estimated_meals = Number(body.estimated_meals ?? 60);
  const language = body.language ?? "hi";

  const result = await withTx(async (client) => {
    const cntRes = await client.query(`SELECT count(*)::int AS cnt FROM food_batches`);
    const batch_num = (cntRes.rows[0]?.cnt ?? 0) + 1;
    const now = nowUtc();
    const year = new Date().getUTCFullYear();
    const batch_id = `AA-${year}-IVR${String(batch_num).padStart(4, "0")}`;
    const rescue_deadline = plusMinutes(now, 150);
    const qr_token = tokenHex(4).toUpperCase();

    await client.query(
      `
      INSERT INTO food_batches (
        id, donor_id, food_name, food_category, vegetarian, estimated_meals,
        prepared_at, reported_at, ready_at, rescue_deadline,
        status, urgency, qr_token, confidence_score, safety_status, source_channel,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $7, $7, $8,
        $9, $10, $11, $12, $13, $14,
        $7, $7
      )
      `,
      [
        batch_id,
        "org-banquet-01",
        food_description || "IVR Reported Surplus",
        "Mixed Cooked Food",
        true,
        estimated_meals,
        now,
        rescue_deadline,
        "REPORTED",
        "HIGH",
        qr_token,
        0.85,
        "SAFE_HOT_HELD",
        "IVR_PHONE_CALL",
      ]
    );

    const call_sid = `SIM-${tokenHex(4).toUpperCase()}`;
    const callRes = await client.query(
      `
      INSERT INTO ivr_call_logs (
        call_sid, caller_phone, location_text, food_description,
        estimated_meals, batch_id, status, language, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING
        id, call_sid, caller_phone, location_text, food_description,
        estimated_meals, batch_id, status, COALESCE(language, 'hi') AS language, created_at
      `,
      [
        call_sid,
        caller_phone,
        location,
        food_description,
        estimated_meals,
        batch_id,
        "BATCH_CREATED",
        language,
        now,
      ]
    );

    return { batch_id, call: callRes.rows[0] };
  });

  const smsAlert = await dispatchTwilioAlert(
    caller_phone,
    `Apna Aahar IVR Rescue Logged: Batch ${result.batch_id} (${estimated_meals} meals) at ${location}. Couriers notified.`
  );

  return jsonOk({
    success: true,
    message: `IVR call processed. Batch ${result.batch_id} created with ${estimated_meals} meals from ${location}.`,
    call: result.call,
    batch_id: result.batch_id,
    sms_alert: smsAlert,
  });
}
