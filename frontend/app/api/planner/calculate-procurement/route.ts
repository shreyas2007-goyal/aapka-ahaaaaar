import { calculateProcurementPlan } from "@/lib/server/planner";
import { jsonOk } from "@/lib/server/util";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const menu_key = body.menu_key ?? "north-indian-banquet";
  const headcount = Number(body.headcount ?? 600);
  const buffer_percentage = Number(body.buffer_percentage ?? 5.0);

  return jsonOk(calculateProcurementPlan(menu_key, headcount, buffer_percentage));
}
