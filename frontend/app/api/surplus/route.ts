export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";
import { formatBatch } from "@/lib/server/batch";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const status = url.searchParams.get("status");
    const rows = status
      ? await q(
          `SELECT b.*, o.name AS donor_name FROM food_batches b
           LEFT JOIN organizations o ON o.id = b.donor_id
           WHERE b.status = $1 ORDER BY b.created_at DESC`,
          [status]
        )
      : await q(
          `SELECT b.*, o.name AS donor_name FROM food_batches b
           LEFT JOIN organizations o ON o.id = b.donor_id
           ORDER BY b.created_at DESC`
        );
    const out = [];
    for (const b of rows) out.push(await formatBatch(b));
    return jsonOk(out);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
