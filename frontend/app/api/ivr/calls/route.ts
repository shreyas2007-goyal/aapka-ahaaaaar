export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const limitParam = url.searchParams.get("limit");
  const limit = limitParam ? Math.max(1, parseInt(limitParam, 10) || 20) : 20;

  const calls = await q(
    `
    SELECT
      id,
      call_sid,
      caller_phone,
      location_text,
      food_description,
      estimated_meals,
      batch_id,
      status,
      COALESCE(language, 'hi') AS language,
      created_at
    FROM ivr_call_logs
    ORDER BY created_at DESC
    LIMIT $1
    `,
    [limit]
  );

  return jsonOk(calls);
}
