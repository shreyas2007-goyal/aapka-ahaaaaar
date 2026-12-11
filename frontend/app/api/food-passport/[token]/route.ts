export const dynamic = "force-dynamic";

import { one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";
import { generatePassport } from "@/lib/server/passport";

// Port of GET /api/food-passport/{token}
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await ctx.params;
    let passport = await one(`SELECT * FROM food_passports WHERE token = $1 OR batch_id = $1`, [token]);

    if (!passport && token.length >= 3) {
      passport = await one(
        `SELECT * FROM food_passports WHERE token ILIKE $1 OR batch_id ILIKE $1`,
        [`%${token}%`]
      );
    }

    if (!passport) {
      const batchMatch = await one(`SELECT * FROM food_batches WHERE id = $1 OR id ILIKE $1`, [`%${token}%`]);
      if (batchMatch) passport = await generatePassport(batchMatch.id);
    }

    if (!passport) {
      passport = await one(`SELECT * FROM food_passports ORDER BY created_at DESC LIMIT 1`);
    }
    if (!passport) return jsonError(404, { detail: "No Food Passports found in registry" });

    const batch = await one(
      `SELECT b.*, o.name AS donor_name, o.address AS donor_address
       FROM food_batches b LEFT JOIN organizations o ON o.id = b.donor_id WHERE b.id = $1`,
      [passport.batch_id]
    );
    if (!batch) return jsonError(404, { detail: "Associated Food Batch not found" });

    const timeline: any[] = [
      { step: "REPORTED", time: batch.reported_at ?? null, actor: batch.donor_name ?? "Donor", status: "COMPLETED" },
      { step: "VALIDATED", time: batch.ready_at ?? null, actor: "Aapka Aahar AI Engine", status: "COMPLETED" },
    ];

    if (["MATCHED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"].includes(batch.status)) {
      timeline.push({ step: "MATCHED", time: batch.ready_at ?? null, actor: "Smart Matching Engine", status: "COMPLETED" });
    }

    if (passport.pickup_verified_at) {
      timeline.push({ step: "PICKED_UP", time: passport.pickup_verified_at, actor: "Volunteer Rahul Sharma", status: "COMPLETED" });
    } else if (["DISPATCHED", "PICKED_UP"].includes(batch.status)) {
      timeline.push({ step: "PICKUP_PENDING", time: null, actor: "Volunteer Assigned", status: "IN_PROGRESS" });
    }

    if (passport.delivery_verified_at) {
      timeline.push({ step: "DELIVERED", time: passport.delivery_verified_at, actor: "Receiver Signoff", status: "COMPLETED" });
    } else {
      timeline.push({ step: "DELIVERY", time: null, actor: "Beneficiary / Shelter", status: "PENDING" });
    }

    return jsonOk({
      passport_id: passport.id,
      token: passport.token,
      batch_id: batch.id,
      food_name: batch.food_name,
      estimated_meals: batch.estimated_meals,
      vegetarian: batch.vegetarian,
      safety_status: batch.safety_status,
      is_valid: passport.is_valid,
      is_consumed: passport.is_consumed,
      created_at: passport.created_at ?? null,
      pickup_verified_at: passport.pickup_verified_at ?? null,
      delivery_verified_at: passport.delivery_verified_at ?? null,
      timeline,
      donor_organization: batch.donor_name ?? "Banquet Hall",
      donor_address: batch.donor_address ?? "South Delhi",
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
