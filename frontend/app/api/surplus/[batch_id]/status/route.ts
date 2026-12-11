import { one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk, jsonError, writeAudit } from "@/lib/server/util";
import { formatBatch } from "@/lib/server/batch";

// Port of PATCH /api/surplus/{batch_id}/status?new_status=&notes=
export async function PATCH(req: Request, ctx: { params: Promise<{ batch_id: string }> }) {
  try {
    const { batch_id } = await ctx.params;
    const url = new URL(req.url);
    const newStatus = url.searchParams.get("new_status");
    const notes = url.searchParams.get("notes");

    const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batch_id]);
    if (!batch) return jsonError(404, { detail: "Batch not found" });
    if (!newStatus) return jsonError(422, { detail: "new_status is required" });

    const oldStatus = batch.status;
    await exec(
      `UPDATE food_batches SET status = $1, safety_notes = COALESCE($2, safety_notes), updated_at = $3 WHERE id = $4`,
      [newStatus, notes, nowUtc(), batch_id]
    );

    await writeAudit({
      event_type: "STATUS_CHANGED",
      actor_name: "OPERATIONS_CONTROLLER",
      entity_type: "FOOD_BATCH",
      entity_id: batch_id,
      previous_state: oldStatus,
      new_state: newStatus,
      metadata_json: { notes },
    });

    const updated = await one(`SELECT b.*, o.name AS donor_name FROM food_batches b
       LEFT JOIN organizations o ON o.id = b.donor_id WHERE b.id = $1`, [batch_id]);
    return jsonOk(await formatBatch(updated));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
