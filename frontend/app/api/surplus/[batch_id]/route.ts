export const dynamic = "force-dynamic";

import { one } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";
import { formatBatch } from "@/lib/server/batch";

export async function GET(_req: Request, ctx: { params: Promise<{ batch_id: string }> }) {
  try {
    const { batch_id } = await ctx.params;
    const batch = await one(
      `SELECT b.*, o.name AS donor_name FROM food_batches b
       LEFT JOIN organizations o ON o.id = b.donor_id
       WHERE b.id = $1`,
      [batch_id]
    );
    if (!batch) return jsonError(404, { detail: "Batch not found" });
    return jsonOk(await formatBatch(batch));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
