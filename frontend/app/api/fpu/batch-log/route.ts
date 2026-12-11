import { jsonOk, jsonError } from "@/lib/server/util";
import { logFpuBatch } from "@/lib/server/fpu";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    if (
      typeof body.product_name !== "string" ||
      typeof body.raw_material_input_kg !== "number" ||
      typeof body.finished_output_kg !== "number"
    ) {
      return jsonError(422, { detail: "product_name, raw_material_input_kg, and finished_output_kg are required" });
    }

    const record = logFpuBatch(body.product_name, body.raw_material_input_kg, body.finished_output_kg);
    return jsonOk(record);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
