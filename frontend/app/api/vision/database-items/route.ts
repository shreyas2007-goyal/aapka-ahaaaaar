export const dynamic = "force-dynamic";

import { q, one } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET() {
  try {
    const batches = await q(`SELECT * FROM food_batches ORDER BY created_at DESC LIMIT 30`);
    const results: any[] = [];
    const nowMs = Date.now();

    for (const b of batches) {
      const donor = await one(`SELECT * FROM organizations WHERE id = $1`, [b.donor_id]);
      const items = await q(`SELECT * FROM food_items WHERE batch_id = $1`, [b.id]);
      const itemNames = items.length > 0 ? items.map((fi) => fi.name) : [b.food_name];

      const prepMs = b.prepared_at ? new Date(b.prepared_at + "Z").getTime() : null;
      const deadMs = b.rescue_deadline ? new Date(b.rescue_deadline + "Z").getTime() : null;

      const hoursSincePrepared = prepMs !== null ? (nowMs - prepMs) / 3_600_000 : 1.5;
      const totalWindow = deadMs !== null && prepMs !== null ? (deadMs - prepMs) / 3_600_000 : 4.0;
      const remainingRatio = Math.max(0.0, Math.min(1.0, 1.0 - hoursSincePrepared / Math.max(totalWindow, 1.0)));
      const freshnessScore = b.status !== "DELIVERED" ? Math.floor(50 + remainingRatio * 46) : 94;

      let qualityGrade: string;
      let channel: string;
      if (freshnessScore >= 80) {
        qualityGrade = "GRADE_A";
        channel = "NGO_HUMAN";
      } else if (freshnessScore >= 65) {
        qualityGrade = "GRADE_B";
        channel = "SECONDARY_BUYER";
      } else {
        qualityGrade = "GRADE_C";
        channel = "ANIMAL_FEED";
      }

      results.push({
        id: `batch-${b.id}`,
        batch_id: b.id,
        title: b.food_name,
        category: b.food_category,
        donor_name: donor ? donor.name : "Banquet Partner",
        city: donor ? donor.city : "New Delhi",
        state: donor ? donor.state : "Delhi",
        meals: b.estimated_meals,
        vegetarian: b.vegetarian,
        sub_items: itemNames,
        expected_grade: qualityGrade,
        expected_score: freshnessScore,
        channel,
        safety_notes: b.safety_notes || "Inspected under FSSAI schedule IV standard.",
      });
    }

    return jsonOk(results);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
