export const dynamic = "force-dynamic";

import { nowUtc } from "@/lib/server/db";
import {
  DEFAULT_MENUS,
  calculateAuthoritativeAttendance,
  computeIngredientRequirements,
  loadStorage,
  saveStorage,
} from "@/lib/server/planner";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const kitchen = url.searchParams.get("kitchen");
  const date = url.searchParams.get("date");
  const service = url.searchParams.get("service");

  const storage = loadStorage();
  let plans: any[] = storage.plans ?? [];
  if (kitchen) {
    plans = plans.filter((p) => p.kitchen === kitchen);
  }
  if (date) {
    plans = plans.filter((p) => p.service_date === date);
  }
  if (service) {
    plans = plans.filter((p) => p.meal_service === service);
  }

  plans = [...plans].sort((a, b) =>
    String(b.updated_at || "").localeCompare(String(a.updated_at || ""))
  );
  return jsonOk(plans);
}

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const rawAtt = body.attendance || {};
  const att = {
    totalEnrolled: Number(rawAtt.totalEnrolled ?? 500),
    away: Number(rawAtt.away ?? 40),
    mealOptOuts: Number(rawAtt.mealOptOuts ?? 20),
    confirmedDining: Number(rawAtt.confirmedDining ?? 280),
    confirmedSkipping: Number(rawAtt.confirmedSkipping ?? 30),
    additionalDiners: Number(rawAtt.additionalDiners ?? 12),
    undecidedProbability: Number(rawAtt.undecidedProbability ?? 0.8),
    bufferRate: Number(rawAtt.bufferRate ?? 0.03),
    probabilitySource: rawAtt.probabilitySource ?? "Manual assumption",
  };

  const A = att.away + att.mealOptOuts;
  if (A > att.totalEnrolled) {
    return jsonError(400, {
      detail: "Unavailable count (away + opt-outs) cannot exceed total enrolled population.",
    });
  }

  const E = att.totalEnrolled - A;
  if (att.confirmedDining + att.confirmedSkipping > E) {
    return jsonError(400, {
      detail: "Confirmed responses (dining + skipping) cannot exceed eligible population.",
    });
  }

  const calc_res = calculateAuthoritativeAttendance({
    total_enrolled: att.totalEnrolled,
    away: att.away,
    meal_opt_outs: att.mealOptOuts,
    confirmed_dining: att.confirmedDining,
    confirmed_skipping: att.confirmedSkipping,
    additional_diners: att.additionalDiners,
    undecided_probability: att.undecidedProbability,
    buffer_rate: att.bufferRate,
  });

  const dishes_list =
    Array.isArray(body.dishes) && body.dishes.length > 0
      ? body.dishes.map((d: any) => ({
          id: d.id ?? null,
          name: d.name,
          recipe_id: d.recipe_id ?? null,
          category: d.category ?? "Main",
          portion_grams: d.portion_grams ?? 90.0,
          unit: d.unit ?? "g",
          participation_rate: d.participation_rate ?? 100.0,
          is_alternative: d.is_alternative ?? false,
          ingredients: d.ingredients ?? null,
        }))
      : DEFAULT_MENUS[0].dishes;

  const ingredients_list = computeIngredientRequirements(
    dishes_list,
    calc_res.recommended_meals
  );

  const storage = loadStorage();
  const plans: any[] = [...(storage.plans ?? [])];

  let existing_plan: any = null;
  let existing_idx: number | null = null;
  for (let idx = 0; idx < plans.length; idx++) {
    const p = plans[idx];
    if (
      (body.id && p.id === body.id) ||
      (p.kitchen === body.kitchen &&
        p.service_date === body.service_date &&
        p.meal_service === body.meal_service)
    ) {
      existing_plan = p;
      existing_idx = idx;
      break;
    }
  }

  let revision = 1;
  let plan_id = body.id;
  if (existing_plan) {
    revision = (existing_plan.revision ?? 1) + 1;
    plan_id = existing_plan.id;
  } else {
    const clean_k = String(body.kitchen || "").toLowerCase().replace(/ /g, "-").slice(0, 12);
    const clean_m = String(body.meal_service || "").toLowerCase().slice(0, 3);
    const clean_d = String(body.service_date || "").toLowerCase().replace(/ /g, "-").slice(0, 10);
    plan_id = `plan-${clean_k}-${clean_d}-${clean_m}`;
  }

  const now_iso = nowUtc();
  const plan_record = {
    id: plan_id,
    kitchen: body.kitchen,
    service_date: body.service_date,
    meal_service: body.meal_service,
    menu_id: body.menu_id || "menu-rice-dal-veg",
    menu_name: body.menu_name,
    attendance: att,
    dishes: dishes_list,
    preparation_result: calc_res,
    ingredients: ingredients_list,
    revision,
    status: body.status ?? "DRAFT",
    created_at: existing_plan?.created_at ?? now_iso,
    updated_at: now_iso,
    actuals: existing_plan?.actuals ?? null,
  };

  if (existing_idx !== null) {
    plans[existing_idx] = plan_record;
  } else {
    plans.unshift(plan_record);
  }

  storage.plans = plans;
  saveStorage(storage);

  return jsonOk({
    status: "saved",
    plan_id,
    revision,
    plan: plan_record,
  });
}
