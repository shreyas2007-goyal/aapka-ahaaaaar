import { nowUtc } from "@/lib/server/db";
import { loadStorage, saveStorage } from "@/lib/server/planner";
import { jsonOk, jsonError, round } from "@/lib/server/util";

export async function POST(
  req: Request,
  ctx: { params: { plan_id: string } }
) {
  const { plan_id } = ctx.params;
  let actuals: any = {};
  try {
    actuals = await req.json();
  } catch {
    actuals = {};
  }

  const storage = loadStorage();
  const plans: any[] = [...(storage.plans ?? [])];
  const target = plans.find((p) => p.id === plan_id);
  if (!target) {
    return jsonError(404, { detail: "Plan not found" });
  }

  const planned_diners = target.preparation_result.expected_diners_rounded;
  const planned_meals = target.preparation_result.recommended_meals;
  const actual_diners = Number(actuals.actual_diners ?? 0);

  const variance_diners = actual_diners - planned_diners;
  const actual_surplus = Number(actuals.unserved_surplus_portions ?? 0);
  const plate_waste = Number(actuals.plate_waste_kg ?? 0.0);
  const stockout_shortage = Number(actuals.stockout_shortage_portions ?? 0);
  const prepared_portions =
    actuals.prepared_portions !== undefined && actuals.prepared_portions !== null
      ? Number(actuals.prepared_portions)
      : null;
  const served_portions =
    actuals.served_portions !== undefined && actuals.served_portions !== null
      ? Number(actuals.served_portions)
      : null;

  const now_iso = nowUtc();
  const actuals_record = {
    actual_diners,
    prepared_portions,
    served_portions,
    unserved_surplus_portions: actual_surplus,
    plate_waste_kg: plate_waste,
    stockout_shortage_portions: stockout_shortage,
    notes: actuals.notes ?? null,
    recorded_at: now_iso,
    comparison: {
      planned_diners,
      actual_diners,
      variance_diners,
      planned_meals,
      prepared_portions: prepared_portions || planned_meals,
      unserved_surplus_portions: actual_surplus,
      plate_waste_kg: plate_waste,
      stockout_shortage_portions: stockout_shortage,
      efficiency_percentage: round((actual_diners / Math.max(1, planned_meals)) * 100, 2),
    },
  };

  target.actuals = actuals_record;
  target.status = "COMPLETED";
  target.updated_at = now_iso;

  storage.plans = plans;
  saveStorage(storage);

  return jsonOk({
    status: "recorded",
    plan_id,
    actuals: actuals_record,
    plan: target,
  });
}
