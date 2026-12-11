import { jsonOk, jsonError } from "@/lib/server/util";
import { simulateRingBroadcast } from "@/lib/server/cascade";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const eventId = body.event_id ?? "evt-2026-wedding";
    const surplusMeals = body.surplus_meals ?? 100;
    const radiusKm = body.radius_km ?? 5.0;

    const res = await simulateRingBroadcast(eventId, surplusMeals, radiusKm);
    return jsonOk(res);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
