export const dynamic = "force-dynamic";

import { one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk, jsonError, writeAudit } from "@/lib/server/util";
import { formatDispatchById } from "@/lib/server/dispatch";

// Port of GET /api/dispatch/{dispatch_id} and PATCH /api/dispatch/{dispatch_id}

export async function GET(_req: Request, ctx: { params: Promise<{ dispatch_id: string }> }) {
  try {
    const { dispatch_id } = await ctx.params;
    const disp = await one(`SELECT * FROM dispatches WHERE id = $1`, [dispatch_id]);
    if (!disp) return jsonError(404, { detail: "Dispatch not found" });
    // Reuse the shared formatter logic
    return jsonOk(await formatDispatchById(dispatch_id));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ dispatch_id: string }> }) {
  try {
    const { dispatch_id } = await ctx.params;
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    const disp = await one(`SELECT * FROM dispatches WHERE id = $1`, [dispatch_id]);
    if (!disp) return jsonError(404, { detail: "Dispatch not found" });

    const oldStatus = disp.status;
    const nowStr = nowUtc();
    const action = body.action;
    let newStatus = oldStatus;

    if (action === "ACCEPT") newStatus = "ACCEPTED";
    else if (action === "DECLINE") newStatus = "DECLINED";
    else if (action === "ARRIVED_PICKUP") newStatus = "ARRIVED_PICKUP";
    else if (action === "CONFIRM_PICKUP") {
      newStatus = "PICKED_UP";
      await exec(`UPDATE dispatches SET pickup_at=$1 WHERE id=$2`, [nowStr, dispatch_id]);
      await exec(`UPDATE food_batches SET status='PICKED_UP', updated_at=$1 WHERE id=$2`, [nowStr, disp.batch_id]);
    } else if (action === "EN_ROUTE_DELIVERY") {
      newStatus = "EN_ROUTE_DELIVERY";
      await exec(`UPDATE food_batches SET status='IN_TRANSIT', updated_at=$1 WHERE id=$2`, [nowStr, disp.batch_id]);
    } else if (action === "ARRIVED_DELIVERY") {
      newStatus = "ARRIVED_DELIVERY";
      await exec(`UPDATE food_batches SET status='ARRIVED_DESTINATION', updated_at=$1 WHERE id=$2`, [nowStr, disp.batch_id]);
    } else if (action === "CONFIRM_DELIVERY") {
      newStatus = "DELIVERED";
      await exec(`UPDATE dispatches SET delivery_at=$1 WHERE id=$2`, [nowStr, dispatch_id]);
      await exec(
        `UPDATE food_batches SET status='DELIVERED', actual_meals=estimated_meals, updated_at=$1 WHERE id=$2`,
        [nowStr, disp.batch_id]
      );
      await exec(
        `UPDATE food_passports SET delivery_verified_at=$1, is_consumed=true, is_valid=false WHERE batch_id=$2`,
        [nowStr, disp.batch_id]
      );
    }

    await exec(`UPDATE dispatches SET status=$1, notes=COALESCE($2, notes), updated_at=$3 WHERE id=$4`, [
      newStatus,
      body.notes ?? null,
      nowStr,
      dispatch_id,
    ]);

    const vol = await one(`SELECT name FROM volunteers WHERE id = $1`, [disp.volunteer_id]);
    await writeAudit({
      event_type: `DISPATCH_${action}`,
      actor_name: vol ? vol.name : "VOLUNTEER",
      entity_type: "DISPATCH",
      entity_id: dispatch_id,
      previous_state: oldStatus,
      new_state: newStatus,
      metadata_json: { notes: body.notes ?? null },
    });

    return jsonOk(await formatDispatchById(dispatch_id));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
