import { jsonOk, jsonError } from "@/lib/server/util";
import { solveMultiDropRoute } from "@/lib/server/cvrp";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const plan = await solveMultiDropRoute({
      vehicle_id: body.vehicle_id,
      capacity_meals: body.capacity_meals,
      include_secondary: body.include_secondary,
      region: body.region,
    });
    return jsonOk(plan);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
