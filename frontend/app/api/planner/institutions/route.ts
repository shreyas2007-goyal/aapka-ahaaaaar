export const dynamic = "force-dynamic";

import { DEFAULT_INSTITUTIONS, loadStorage } from "@/lib/server/planner";
import { jsonOk } from "@/lib/server/util";

export async function GET() {
  const storage = loadStorage();
  return jsonOk(storage.institutions ?? DEFAULT_INSTITUTIONS);
}
