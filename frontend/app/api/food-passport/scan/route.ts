import { jsonOk, jsonError } from "@/lib/server/util";
import { verifyAndScan } from "@/lib/server/passport";

// Port of POST /api/food-passport/scan
export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    const result = await verifyAndScan({
      token: body.token,
      scanned_by: body.scanned_by ?? "Volunteer Rahul",
      scan_type: body.scan_type ?? "PICKUP",
      latitude: body.latitude ?? 28.5355,
      longitude: body.longitude ?? 77.265,
      notes: body.notes ?? null,
    });
    return jsonOk(result);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
