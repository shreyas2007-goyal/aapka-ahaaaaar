import { one, exec } from "@/lib/server/db";
import { jsonOk, jsonError, writeAudit } from "@/lib/server/util";

// Port of POST /api/matching/action
export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    const match = await one(`SELECT * FROM matches WHERE id = $1`, [body.match_id]);
    if (!match) return jsonError(404, { detail: "Match not found" });

    const action = body.action;
    await exec(
      `UPDATE matches SET status = $1, decline_reason = $2 WHERE id = $3`,
      [action, action === "DECLINED" ? body.decline_reason || "Capacity constraint" : null, match.id]
    );

    await writeAudit({
      event_type: `MATCH_${action}`,
      actor_name: "RECEIVER_PORTAL",
      entity_type: "MATCH",
      entity_id: match.id,
      new_state: action,
      metadata_json: { decline_reason: body.decline_reason ?? null },
    });

    return jsonOk({ success: true, match_id: match.id, status: action });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
