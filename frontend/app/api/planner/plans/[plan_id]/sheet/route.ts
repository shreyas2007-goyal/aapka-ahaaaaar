export const dynamic = "force-dynamic";

import { DEFAULT_INSTITUTIONS, loadStorage } from "@/lib/server/planner";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET(
  _req: Request,
  ctx: { params: { plan_id: string } }
) {
  const { plan_id } = ctx.params;
  const storage = loadStorage();
  const plans: any[] = storage.plans ?? [];
  const target = plans.find((p) => p.id === plan_id);
  if (!target) {
    return jsonError(404, { detail: "Plan not found" });
  }

  const institutions: any[] = storage.institutions ?? DEFAULT_INSTITUTIONS;
  const inst = institutions.find((i) => i.name === target.kitchen);
  const capacity = inst?.capacity_meals ?? 500;

  const recommended = target.preparation_result.recommended_meals;
  const capacity_shortfall = recommended > capacity ? Math.max(0, recommended - capacity) : 0;

  return jsonOk({
    kitchen: target.kitchen,
    service_date: target.service_date,
    meal_service: target.meal_service,
    menu_name: target.menu_name,
    revision: target.revision ?? 1,
    status: target.status ?? "DRAFT",
    expected_diners: target.preparation_result.expected_diners_rounded,
    recommended_meals: recommended,
    buffer_portions: target.preparation_result.buffer_portions,
    dishes: target.dishes ?? [],
    ingredients: target.ingredients ?? [],
    capacity_meals: capacity,
    capacity_shortfall,
    is_capacity_exceeded: capacity_shortfall > 0,
    updated_at: target.updated_at ?? null,
  });
}
