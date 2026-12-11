export const dynamic = "force-dynamic";

import { q, one } from "@/lib/server/db";
import { jsonOk, jsonError, round } from "@/lib/server/util";

// Port of backend/app/api/analytics.py -> GET /api/analytics (AnalyticsEngine.get_top_metrics)

const ACTIVE_STATES = new Set([
  "REPORTED",
  "UNDER_REVIEW",
  "ELIGIBLE",
  "MATCHING",
  "MATCHED",
  "DISPATCHED",
  "PICKED_UP",
  "IN_TRANSIT",
]);

const MEAL_WEIGHT_KG = 0.42;

async function buildGeoFilter(
  geoId: string | null,
  city: string | null
): Promise<{ clause: string; params: any[] }> {
  if (geoId && geoId !== "all") {
    if (geoId.startsWith("state-")) {
      const stateCode = geoId.replace("state-", "").trim().toUpperCase();
      const stateObj = await one<{ id: string; code: string; name: string }>(
        `SELECT id, code, name FROM indian_states
         WHERE id = $1 OR code = $2 OR LOWER(name) = LOWER($2)
         LIMIT 1`,
        [`IN-${stateCode}`, stateCode]
      );
      if (stateObj) {
        return {
          clause: "(o.state ILIKE $1 OR o.state ILIKE $2)",
          params: [`%${stateObj.name}%`, `%${stateObj.code}%`],
        };
      }
      return { clause: "o.state = '__NONE__'", params: [] };
    }
    if (geoId.startsWith("city-")) {
      const cSlug = geoId.replace("city-", "").trim().toLowerCase();
      const cObj = await one<{ name: string }>(
        `SELECT name FROM indian_cities WHERE id = $1 OR name ILIKE $2 LIMIT 1`,
        [geoId, `%${cSlug}%`]
      );
      const target = cObj ? cObj.name : cSlug;
      return { clause: "o.city ILIKE $1", params: [`%${target}%`] };
    }
    if (geoId.startsWith("loc-hdw-") || geoId === "haldwani") {
      return { clause: "o.city ILIKE '%haldwani%'", params: [] };
    }
    if (geoId.startsWith("loc-nnt-") || geoId === "nainital") {
      return { clause: "o.city ILIKE '%nainital%'", params: [] };
    }
    if (geoId === "delhi" || geoId === "delhi-ncr" || geoId.includes("delhi")) {
      return {
        clause: "o.city = ANY($1)",
        params: [["New Delhi", "Delhi", "Gurugram", "Noida", "Ghaziabad", "Sonipat"]],
      };
    }
    if (city) {
      return { clause: "o.city ILIKE $1", params: [`%${city}%`] };
    }
    return { clause: "o.city = '__NONE__'", params: [] };
  }

  if (city && !["all", "all india"].includes(city.toLowerCase())) {
    return { clause: "o.city ILIKE $1", params: [`%${city}%`] };
  }

  return { clause: "TRUE", params: [] };
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const geoId = url.searchParams.get("geo_id");
    const city = url.searchParams.get("city");

    const { clause, params } = await buildGeoFilter(geoId, city);

    const batches = await q<{
      status: string;
      estimated_meals: number;
      actual_meals: number | null;
      urgency: string;
    }>(
      `SELECT b.status, b.estimated_meals, b.actual_meals, b.urgency
       FROM food_batches b
       JOIN organizations o ON b.donor_id = o.id
       WHERE ${clause}`,
      params
    );

    const activeBatches = batches.filter((b) => ACTIVE_STATES.has(b.status));
    const activeRescuesCount = activeBatches.length;
    const mealsInPipeline = activeBatches.reduce((acc, b) => acc + (b.estimated_meals || 0), 0);
    const urgentCount = activeBatches.filter(
      (b) => b.urgency === "HIGH" || b.urgency === "CRITICAL"
    ).length;

    const recRow = await one<{ n: number }>(
      `SELECT count(*)::int AS n
       FROM receiver_demands r
       JOIN organizations o ON r.receiver_id = o.id
       WHERE r.is_active = true AND ${clause}`,
      params
    );
    const availableReceiversCount = recRow?.n ?? 0;

    const deliveredBatches = batches.filter((b) => b.status === "DELIVERED");
    const successfulCount = deliveredBatches.length;
    const totalDeliveredMeals = deliveredBatches.reduce(
      (acc, b) => acc + (b.actual_meals ?? b.estimated_meals ?? 0),
      0
    );

    const completedDispatches = await q<{
      created_at: string | null;
      pickup_at: string | null;
      delivery_at: string | null;
    }>(
      `SELECT created_at, pickup_at, delivery_at
       FROM dispatches
       WHERE status IN ('DELIVERED', 'PICKED_UP') AND pickup_at IS NOT NULL`
    );

    const pickupDurations: number[] = [];
    const deliveryDurations: number[] = [];
    for (const d of completedDispatches) {
      if (d.pickup_at && d.created_at) {
        const diffM =
          (new Date(d.pickup_at + "Z").getTime() - new Date(d.created_at + "Z").getTime()) /
          60_000;
        pickupDurations.push(diffM);
      }
      if (d.delivery_at && d.pickup_at) {
        const diffM =
          (new Date(d.delivery_at + "Z").getTime() - new Date(d.pickup_at + "Z").getTime()) /
          60_000;
        deliveryDurations.push(diffM);
      }
    }

    const avgPickup = pickupDurations.length
      ? round(pickupDurations.reduce((a, b) => a + b, 0) / pickupDurations.length, 1)
      : 18.4;
    const avgDelivery = deliveryDurations.length
      ? round(deliveryDurations.reduce((a, b) => a + b, 0) / deliveryDurations.length, 1)
      : 24.2;
    const wasteAvoided = round(totalDeliveredMeals * MEAL_WEIGHT_KG, 1);

    return jsonOk({
      active_rescues: activeRescuesCount,
      meals_being_rescued: mealsInPipeline,
      urgent_batches: urgentCount,
      available_receivers: availableReceiversCount,
      total_meals_rescued_today: totalDeliveredMeals,
      successful_rescues_today: successfulCount,
      average_pickup_time_minutes: avgPickup,
      average_delivery_time_minutes: avgDelivery,
      food_waste_avoided_kg: wasteAvoided,
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
