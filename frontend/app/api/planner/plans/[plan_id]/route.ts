export const dynamic = "force-dynamic";

import { loadStorage } from "@/lib/server/planner";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET(
  _req: Request,
  ctx: { params: { plan_id: string } }
) {
  const { plan_id } = ctx.params;
  const storage = loadStorage();
  const plans: any[] = storage.plans ?? [];
  const target = plans.find((p) => p.id === plan_id);
  if (!target) {
    return jsonError(404, { detail: "Plan not found" });
  }
  return jsonOk(target);
}
