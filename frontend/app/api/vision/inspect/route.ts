import { jsonOk, jsonError } from "@/lib/server/util";
import { inspectImage } from "@/lib/server/vision";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const result = await inspectImage({
      image_base64: body.image_base64 ?? null,
      sample_id: body.sample_id ?? null,
      food_hint: body.food_hint ?? null,
    });
    return jsonOk(result);
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
