export const dynamic = "force-dynamic";

import { q, one } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET(
  _req: Request,
  ctx: { params: Record<string, string> }
) {
  const { receiver_id } = ctx.params;
  const allocs = await q(`SELECT * FROM allocations WHERE receiver_id = $1`, [
    receiver_id,
  ]);

  const inboundItems = [];
  for (const a of allocs) {
    const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [
      a.batch_id,
    ]);
    if (batch) {
      inboundItems.push({
        allocation_id: a.id,
        batch_id: batch.id,
        food_name: batch.food_name,
        allocated_meals: a.allocated_meals,
        batch_status: batch.status,
        urgency: batch.urgency,
        reported_at: batch.reported_at,
      });
    }
  }

  return jsonOk(inboundItems);
}
