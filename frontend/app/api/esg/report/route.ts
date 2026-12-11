export const dynamic = "force-dynamic";

import { jsonOk, jsonError } from "@/lib/server/util";
import { getEsgReport } from "@/lib/server/esg";

export async function GET() {
  try {
    return jsonOk(await getEsgReport());
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
