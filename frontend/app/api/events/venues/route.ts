export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET() {
  const donorOrgs = await q(
    `SELECT * FROM organizations WHERE type IN ('DONOR_BANQUET', 'DONOR_HOTEL', 'DONOR_RESTAURANT', 'DONOR_CANTEEN', 'DONOR')`
  );
  const venues = await q(`SELECT * FROM venues`);

  const results: any[] = [];
  const seenIds = new Set<string>();

  for (const org of donorOrgs) {
    if (!seenIds.has(org.id)) {
      seenIds.add(org.id);
      results.push({
        id: org.id,
        name: org.name,
        type: org.type,
        city: org.city || "Delhi",
        state: org.state || "Delhi",
        address: org.address,
        capacity_meals: org.capacity_meals || 500,
      });
    }
  }

  for (const v of venues) {
    if (!seenIds.has(v.id)) {
      seenIds.add(v.id);
      results.push({
        id: v.id,
        name: v.name,
        type: "VENUE",
        city: v.city || "Delhi",
        state: v.state || "Delhi",
        address: v.address,
        capacity_meals: 600,
      });
    }
  }

  return jsonOk(results);
}
