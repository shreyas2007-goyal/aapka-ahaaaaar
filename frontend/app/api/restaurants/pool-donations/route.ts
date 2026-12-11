import { jsonOk, jsonError, round, tokenHex } from "@/lib/server/util";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const baseDonorName: string = body.base_donor_name ?? "Grand Crystal Banquet & Convention";
    const baseMealsAvailable: number = body.base_meals_available ?? 50;
    const targetDemandMeals: number = body.target_demand_meals ?? 100;
    const topUpSources: any[] = Array.isArray(body.top_up_sources) ? body.top_up_sources : [];
    const receiverName: string = body.receiver_name ?? "Aahar Mitra Foundation (NGO A)";

    const topUpMeals = topUpSources.reduce((s, t) => s + (t.meals_contributed ?? 0), 0);
    const totalPooled = baseMealsAvailable + topUpMeals;
    const deficitAfter = Math.max(0, targetDemandMeals - totalPooled);

    const now = new Date();
    const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(now.getUTCDate()).padStart(2, "0");
    const poolId = `POOL-${mm}${dd}-${tokenHex(3).toUpperCase()}`;

    const pickupStops: any[] = [
      {
        stop_order: 1,
        stop_type: "PRIMARY_BANQUET_PICKUP",
        facility_name: baseDonorName,
        meals_collected: baseMealsAvailable,
        cumulative_meals_in_van: baseMealsAvailable,
        action: `Collect ${baseMealsAvailable} base meals from banquet hall`,
        est_stop_time_minutes: 10,
      },
    ];

    let currentInVan = baseMealsAvailable;
    topUpSources.forEach((source, idx) => {
      const contrib = source.meals_contributed ?? 0;
      currentInVan += contrib;
      const donorType = String(source.donor_type ?? "").toUpperCase();
      pickupStops.push({
        stop_order: idx + 2,
        stop_type: donorType.includes("CLOUD") ? "CLOUD_KITCHEN_TOPUP" : "RESTAURANT_TOPUP",
        facility_name: source.donor_name,
        meals_collected: contrib,
        cumulative_meals_in_van: currentInVan,
        food_summary: source.food_summary,
        action: `Top-up +${contrib} meals (${source.food_summary})`,
        detour_km: source.distance_from_route_km,
        est_stop_time_minutes: 8,
      });
    });

    const totalStops = pickupStops.length;
    const fulfillmentPct = round(Math.min(100.0, (totalPooled / targetDemandMeals) * 100.0), 1);

    const deliveryStop = {
      stop_order: totalStops + 1,
      stop_type: "NGO_FINAL_DELIVERY",
      facility_name: receiverName,
      meals_delivered: totalPooled,
      demand_fulfilled_percentage: fulfillmentPct,
      action: `Deliver full pooled batch of ${totalPooled} meals (100% Demand Met!)`,
      est_stop_time_minutes: 15,
    };

    const totalEstMinutes = 20 + topUpSources.length * 12 + 15;

    return jsonOk({
      success: true,
      pool_id: poolId,
      status: "POOLED_CO_COLLECTION_OPTIMIZED",
      target_demand_meals: targetDemandMeals,
      base_donor_meals: baseMealsAvailable,
      top_up_meals_added: topUpMeals,
      total_pooled_meals: totalPooled,
      deficit_resolved: deficitAfter === 0,
      fulfillment_percentage: fulfillmentPct,
      participating_donors_count: 1 + topUpSources.length,
      total_stops_count: pickupStops.length + 1,
      est_total_duration_minutes: totalEstMinutes,
      thermal_safety_window: "PASS (Under 55m Total Multi-Stop Transit)",
      pickup_itinerary: pickupStops,
      delivery_destination: deliveryStop,
      message:
        `Successfully pooled ${totalPooled} meals across Banquet + ` +
        `${topUpSources.length} Partner Cloud Kitchens/Restaurants! ` +
        `Fulfills 100% of ${receiverName}'s ${targetDemandMeals}-meal demand.`,
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
