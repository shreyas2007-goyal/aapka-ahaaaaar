import { jsonOk, jsonError } from "@/lib/server/util";
import { seedDatabaseReset } from "@/lib/server/seed";

// Port of POST /api/demo/reset
export async function POST() {
  try {
    await seedDatabaseReset();
    return jsonOk({ success: true, message: "Database reset to clean baseline state for judging." });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
