export const dynamic = "force-dynamic";

import { jsonOk, jsonError } from "@/lib/server/util";
import { getAllDevices, getBatchTelemetry, recordReading, getStatusLabel } from "@/lib/server/iot_sim";

// Port of backend/app/api/iot.py

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string[] }> }) {
  try {
    const { slug } = await ctx.params;
    const joined = (slug || []).join("/");
    if (joined === "devices/all") {
      return jsonOk(await getAllDevices());
    }
    const batchId = slug[slug.length - 1];
    if (!batchId) {
      return jsonError(404, { detail: "Not found" });
    }
    return jsonOk(await getBatchTelemetry(batchId));
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    const rec = await recordReading(body.batch_id, body.device_id ?? "IOT-AA-01", body.temperature_celsius);
    return jsonOk({
      id: rec.id,
      batch_id: rec.batch_id,
      device_id: rec.device_id,
      temperature_celsius: rec.temperature_celsius,
      is_safe_zone: rec.is_safe_zone,
      timestamp: rec.timestamp,
      status_label: getStatusLabel(rec.temperature_celsius),
      is_simulated: true,
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
