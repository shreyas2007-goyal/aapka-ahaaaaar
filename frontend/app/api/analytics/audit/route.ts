export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";

// Port of backend/app/api/analytics.py -> GET /api/analytics/audit

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limitParam = Number(url.searchParams.get("limit") ?? 50);
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.floor(limitParam) : 50;

    const logs = await q<{
      id: number;
      event_type: string;
      actor_name: string | null;
      entity_type: string;
      entity_id: string;
      previous_state: string | null;
      new_state: string | null;
      timestamp: string;
      metadata_json: any;
    }>(
      `SELECT id, event_type, actor_name, entity_type, entity_id,
              previous_state, new_state, timestamp, metadata_json
       FROM audit_logs
       ORDER BY timestamp DESC
       LIMIT $1`,
      [limit]
    );

    return jsonOk(
      logs.map((log) => ({
        id: log.id,
        event_type: log.event_type,
        actor_name: log.actor_name || "SYSTEM",
        entity_type: log.entity_type,
        entity_id: log.entity_id,
        previous_state: log.previous_state ?? null,
        new_state: log.new_state ?? null,
        timestamp: log.timestamp,
        metadata: log.metadata_json ?? null,
      }))
    );
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
