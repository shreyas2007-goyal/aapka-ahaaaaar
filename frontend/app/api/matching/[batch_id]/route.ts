export const dynamic = "force-dynamic";

import { one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";
import { matchBatch } from "@/lib/server/matching";

// Port of GET /api/matching/{batch_id}
export async function GET(_req: Request, ctx: { params: Promise<{ batch_id: string }> }) {
  try {
    const { batch_id } = await ctx.params;
    let batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batch_id]);
    if (!batch) batch = await one(`SELECT * FROM food_batches WHERE id ILIKE $1`, [`%${batch_id}%`]);
    if (!batch) batch = await one(`SELECT * FROM food_batches ORDER BY created_at DESC LIMIT 1`);
    if (!batch) return jsonError(404, { detail: "Batch not found" });

    await exec(`UPDATE food_batches SET status = 'MATCHING', updated_at = $1 WHERE id = $2`, [nowUtc(), batch.id]);
    batch.status = "MATCHING";

    const result = await matchBatch(batch);

    for (const m of result.matches) {
      const matchId = `MCH-${batch.id}-${m.receiver_id}`;
      const b = m.score_breakdown;
      await exec(
        `INSERT INTO matches (id, batch_id, receiver_id, match_score, distance_km, demand_score, distance_score,
           capacity_score, compatibility_score, urgency_score, vehicle_score, reliability_score, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'PENDING',$13)
         ON CONFLICT (id) DO UPDATE SET match_score=EXCLUDED.match_score, distance_km=EXCLUDED.distance_km,
           demand_score=EXCLUDED.demand_score, distance_score=EXCLUDED.distance_score,
           capacity_score=EXCLUDED.capacity_score, compatibility_score=EXCLUDED.compatibility_score,
           urgency_score=EXCLUDED.urgency_score, vehicle_score=EXCLUDED.vehicle_score,
           reliability_score=EXCLUDED.reliability_score, status='PENDING'`,
        [
          matchId,
          batch.id,
          m.receiver_id,
          m.match_score,
          m.distance_km,
          b["Demand (30%)"],
          b["Distance (20%)"],
          b["Capacity (15%)"],
          b["Compatibility (15%)"],
          b["Urgency (10%)"],
          b["Vehicle (5%)"],
          b["Reliability (5%)"],
          nowUtc(),
        ]
      );
    }

    return jsonOk(result);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
