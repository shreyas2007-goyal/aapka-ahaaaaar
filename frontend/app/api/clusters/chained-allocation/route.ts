import { jsonOk, jsonError } from "@/lib/server/util";
import { calculateChainedAllocation } from "@/lib/server/cascade";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const totalSurplusMeals = body.total_surplus_meals ?? 100;
    const claims = Array.isArray(body.claims) ? body.claims : [];
    const autoBalance = body.auto_balance !== undefined && body.auto_balance !== null ? Boolean(body.auto_balance) : true;

    const res = calculateChainedAllocation(totalSurplusMeals, claims, autoBalance);
    return jsonOk(res);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
