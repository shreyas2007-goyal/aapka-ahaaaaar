import { one } from "./db";
import { round } from "./util";
import { haversineDistance } from "./matching";

// Port of backend/app/routing/engine.py (RouteOptimizationEngine)

const AVERAGE_URBAN_SPEED_KMH = 24.0;
const PICKUP_SERVICE_TIME_MINS = 10;
const DELIVERY_SERVICE_TIME_MINS = 8;

export interface AllocLite {
  receiver_id: string;
  allocated_meals: number;
}

// Port of RouteOptimizationEngine.calculate_dispatch_route. Returns the Route
// row values (not yet persisted).
export async function calculateDispatchRoute(batch: any, volunteer: any, allocations: AllocLite[]): Promise<any> {
  const donor = await one(`SELECT * FROM organizations WHERE id = $1`, [batch.donor_id]);
  const donorLat = donor ? donor.latitude : 28.5684;
  const donorLng = donor ? donor.longitude : 77.2215;
  const donorName = donor ? donor.name : "Grand Banquet Hall";
  const donorAddress = donor ? donor.address : "South Extension II, New Delhi";

  const currentLat0 = volunteer.current_latitude;
  const currentLng0 = volunteer.current_longitude;

  const distToDonor = haversineDistance(currentLat0, currentLng0, donorLat, donorLng);
  const timeToDonor = Math.max(6, Math.trunc((distToDonor / AVERAGE_URBAN_SPEED_KMH) * 60));

  const waypoints: any[] = [
    {
      stop_order: 1,
      stop_name: `PICKUP: ${donorName}`,
      stop_type: "ORIGIN_DONOR",
      address: donorAddress,
      latitude: donorLat,
      longitude: donorLng,
      eta_minutes: timeToDonor,
      meals_action: `Pick up ${batch.estimated_meals} meals`,
    },
  ];

  let totalDistance = distToDonor;
  let runningTime = timeToDonor + PICKUP_SERVICE_TIME_MINS;

  let curLat = donorLat;
  let curLng = donorLng;

  const pending = [...allocations];
  let orderIdx = 2;

  while (pending.length > 0) {
    let bestIdx = 0;
    let bestDist = 9999.0;
    for (let idx = 0; idx < pending.length; idx++) {
      const rec = await one(`SELECT * FROM organizations WHERE id = $1`, [pending[idx].receiver_id]);
      if (rec) {
        const d = haversineDistance(curLat, curLng, rec.latitude, rec.longitude);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      }
    }

    const chosenAlloc = pending.splice(bestIdx, 1)[0];
    const chosenRec = await one(`SELECT * FROM organizations WHERE id = $1`, [chosenAlloc.receiver_id]);

    const recLat = chosenRec ? chosenRec.latitude : 28.552;
    const recLng = chosenRec ? chosenRec.longitude : 77.25;
    const recName = chosenRec ? chosenRec.name : "Receiver Center";
    const recAddress = chosenRec ? chosenRec.address : "New Delhi";

    const legTime = Math.max(5, Math.trunc((bestDist / AVERAGE_URBAN_SPEED_KMH) * 60));
    runningTime += legTime;
    totalDistance += bestDist;

    waypoints.push({
      stop_order: orderIdx,
      stop_name: `DELIVER: ${recName}`,
      stop_type: "RECEIVER_STOP",
      address: recAddress,
      latitude: recLat,
      longitude: recLng,
      eta_minutes: runningTime,
      meals_action: `Deliver ${chosenAlloc.allocated_meals} meals`,
    });

    runningTime += DELIVERY_SERVICE_TIME_MINS;
    curLat = recLat;
    curLng = recLng;
    orderIdx += 1;
  }

  const routeId = `RTE-${batch.id.slice(-5)}`;
  const finalDest = waypoints.length > 1 ? waypoints[waypoints.length - 1].stop_name : donorName;

  return {
    id: routeId,
    dispatch_id: `DSP-${batch.id.slice(-5)}`,
    origin_name: donorName,
    origin_lat: donorLat,
    origin_lng: donorLng,
    destination_name: finalDest,
    destination_lat: curLat,
    destination_lng: curLng,
    total_distance_km: round(totalDistance, 1),
    total_duration_minutes: runningTime,
    waypoints,
    status: "OPTIMIZED",
  };
}
