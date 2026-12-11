export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";

// Port of GET /api/food-passport
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limit = parseInt(url.searchParams.get("limit") || "50", 10);
    const passports = await q(`SELECT * FROM food_passports ORDER BY created_at DESC LIMIT $1`, [limit]);
    const results = [];
    for (const p of passports) {
      const batch = await q(
        `SELECT b.*, o.name AS donor_name, o.city AS donor_city, o.state AS donor_state
         FROM food_batches b LEFT JOIN organizations o ON o.id = b.donor_id WHERE b.id = $1`,
        [p.batch_id]
      );
      const b = batch[0];
      results.push({
        passport_id: p.id,
        token: p.token,
        batch_id: p.batch_id,
        food_name: b ? b.food_name : "Surplus Food",
        estimated_meals: b ? b.estimated_meals : 100,
        vegetarian: b ? b.vegetarian : true,
        safety_status: b ? b.safety_status : "TESTED_SAFE",
        batch_status: b ? b.status : "AVAILABLE",
        donor_organization: b ? b.donor_name ?? "Catering Partner" : "Catering Partner",
        donor_city: b ? b.donor_city ?? "Delhi" : "Delhi",
        donor_state: b ? b.donor_state ?? "Delhi" : "Delhi",
        is_valid: p.is_valid,
        is_consumed: p.is_consumed,
        created_at: p.created_at ?? null,
        pickup_verified_at: p.pickup_verified_at ?? null,
        delivery_verified_at: p.delivery_verified_at ?? null,
      });
    }
    return jsonOk(results);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
