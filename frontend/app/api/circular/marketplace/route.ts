export const dynamic = "force-dynamic";

import { jsonOk, jsonError } from "@/lib/server/util";
import { getCircularMarketplace } from "@/lib/server/circular";

export async function GET() {
  try {
    return jsonOk(await getCircularMarketplace());
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
