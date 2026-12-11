export const dynamic = "force-dynamic";

import { jsonOk, jsonError } from "@/lib/server/util";
import { getFpuDashboard } from "@/lib/server/fpu";

export async function GET() {
  try {
    return jsonOk(getFpuDashboard());
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
