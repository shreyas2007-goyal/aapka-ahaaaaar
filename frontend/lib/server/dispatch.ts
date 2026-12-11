import { one } from "@/lib/server/db";

// Port of dispatch.py format_dispatch_response (shared by dispatch routes)
export async function formatDispatchById(dispId: string): Promise<any> {
  const disp = await one(
    `SELECT d.*, b.food_name AS b_food_name, b.estimated_meals AS b_estimated_meals,
            v.name AS v_name, v.phone AS v_phone, v.vehicle_type AS v_vehicle_type
     FROM dispatches d
     LEFT JOIN food_batches b ON b.id = d.batch_id
     LEFT JOIN volunteers v ON v.id = d.volunteer_id
     WHERE d.id = $1`,
    [dispId]
  );
  if (!disp) return null;
  const route = await one(`SELECT * FROM routes WHERE dispatch_id = $1`, [dispId]);

  const waypointsData: any[] = [];
  let totDist = 5.8;
  if (route && route.waypoints) {
    totDist = route.total_distance_km;
    for (const wp of route.waypoints) {
      waypointsData.push({
        stop_order: wp.stop_order ?? 1,
        stop_name: wp.stop_name ?? "Stop",
        stop_type: wp.stop_type ?? "WAYPOINT",
        address: wp.address ?? "Delhi",
        latitude: wp.latitude ?? 28.5,
        longitude: wp.longitude ?? 77.2,
        eta_minutes: wp.eta_minutes ?? 15,
        meals_action: wp.meals_action ?? "",
      });
    }
  }

  return {
    id: disp.id,
    batch_id: disp.batch_id,
    food_name: disp.b_food_name ?? "Surplus Meal",
    total_meals: disp.b_estimated_meals ?? 80,
    volunteer_id: disp.volunteer_id,
    volunteer_name: disp.v_name ?? "Rahul Sharma",
    volunteer_phone: disp.v_phone ?? "+91 98110 44821",
    volunteer_vehicle: disp.v_vehicle_type ?? "TWO_WHEELER",
    status: disp.status,
    pickup_eta_minutes: disp.pickup_eta_minutes,
    delivery_eta_minutes: disp.delivery_eta_minutes,
    waypoints: waypointsData,
    total_distance_km: totDist,
    created_at: disp.created_at,
  };
}
