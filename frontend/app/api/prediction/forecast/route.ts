import { jsonOk, jsonError } from "@/lib/server/util";
import { predictSurplus } from "@/lib/server/prediction";

// Port of backend/app/api/prediction.py -> POST /api/prediction/forecast

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    return jsonOk(predictSurplus(body));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
