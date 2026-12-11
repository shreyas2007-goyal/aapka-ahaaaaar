import { one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function PUT(
  req: Request,
  ctx: { params: Record<string, string> }
) {
  const { receiver_id } = ctx.params;
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const r = await one(`SELECT * FROM organizations WHERE id = $1`, [
    receiver_id,
  ]);
  if (!r) {
    return jsonError(404, { detail: "Receiver not found" });
  }

  const demandMeals = Number(body.demand_meals ?? 0);
  const capacityMeals = Number(body.capacity_meals ?? 0);
  const vegetarianOnly = body.vegetarian_only ?? true;
  const hasVehicle = body.has_vehicle ?? false;
  const isActive = body.is_active ?? true;
  const nowStr = nowUtc();

  const existing = await one(
    `SELECT * FROM receiver_demands WHERE receiver_id = $1 LIMIT 1`,
    [receiver_id]
  );

  if (!existing) {
    await exec(
      `INSERT INTO receiver_demands (id, receiver_id, demand_meals, capacity_meals, vegetarian_only, has_vehicle, is_active, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        `dem-${receiver_id.slice(-4)}`,
        receiver_id,
        demandMeals,
        capacityMeals,
        vegetarianOnly,
        hasVehicle,
        isActive,
        nowStr,
      ]
    );
  } else {
    await exec(
      `UPDATE receiver_demands
       SET demand_meals=$1, capacity_meals=$2, vegetarian_only=$3, has_vehicle=$4, is_active=$5, updated_at=$6
       WHERE receiver_id=$7`,
      [
        demandMeals,
        capacityMeals,
        vegetarianOnly,
        hasVehicle,
        isActive,
        nowStr,
        receiver_id,
      ]
    );
  }

  await exec(`UPDATE organizations SET capacity_meals=$1 WHERE id=$2`, [
    capacityMeals,
    receiver_id,
  ]);

  return jsonOk({
    success: true,
    receiver_id,
    demand_meals: demandMeals,
    capacity_meals: capacityMeals,
    vegetarian_only: vegetarianOnly,
    message: "Receiver demand profile updated successfully.",
  });
}
