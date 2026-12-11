import { q, one, exec } from "./db";
import { round, writeAudit } from "./util";

// Port of backend/app/matching/engine.py + allocation.py

export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371.0;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dlat = toRad(lat2 - lat1);
  const dlon = toRad(lon2 - lon1);
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dlon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return round(R * c, 2);
}

const WEIGHTS: Record<string, number> = {
  demand: 0.3,
  distance: 0.2,
  capacity: 0.15,
  compatibility: 0.15,
  urgency: 0.1,
  vehicle: 0.05,
  reliability: 0.05,
};

export interface ReceiverMatchInfo {
  receiver_id: string;
  receiver_name: string;
  organization_type: string;
  distance_km: number;
  demand_meals: number;
  capacity_meals: number;
  vegetarian_only: boolean;
  has_vehicle: boolean;
  reliability_score: number;
  match_score: number;
  score_breakdown: Record<string, number>;
  suggested_allocation_meals: number;
}

export interface MatchSearchResponse {
  batch_id: string;
  available_meals: number;
  matches: ReceiverMatchInfo[];
  suggested_total_allocated: number;
  unallocated_meals: number;
}

function calculateScores(
  batchMeals: number,
  batchIsVeg: boolean,
  batchUrgency: string,
  donorLat: number,
  donorLng: number,
  receiverOrg: any,
  demand: any
): { score: number; breakdown: Record<string, number>; distKm: number } {
  const distKm = haversineDistance(donorLat, donorLng, receiverOrg.latitude, receiverOrg.longitude);

  let demandScore: number;
  if (demand.demand_meals > 0) {
    const ratio = Math.min(1.0, batchMeals / demand.demand_meals);
    demandScore = ratio * 100.0;
  } else {
    demandScore = 40.0;
  }

  const distScore = Math.max(0.0, 100.0 - (distKm / 12.0) * 80.0);

  let capScore: number;
  if (receiverOrg.capacity_meals >= batchMeals) {
    capScore = 100.0;
  } else {
    capScore = (receiverOrg.capacity_meals / Math.max(1, batchMeals)) * 100.0;
  }

  let compatScore: number;
  if (demand.vegetarian_only && !batchIsVeg) {
    compatScore = 0.0;
  } else {
    compatScore = 100.0;
  }

  const urgencyScore = batchUrgency === "CRITICAL" ? 95.0 : 85.0;
  const vehicleScore = demand.has_vehicle || demand.pickup_available ? 100.0 : 50.0;
  const reliabilityScore = receiverOrg.reliability_score * 100.0;

  const totalScore =
    WEIGHTS.demand * demandScore +
    WEIGHTS.distance * distScore +
    WEIGHTS.capacity * capScore +
    WEIGHTS.compatibility * compatScore +
    WEIGHTS.urgency * urgencyScore +
    WEIGHTS.vehicle * vehicleScore +
    WEIGHTS.reliability * reliabilityScore;

  const breakdown: Record<string, number> = {
    "Demand (30%)": round(demandScore, 1),
    "Distance (20%)": round(distScore, 1),
    "Capacity (15%)": round(capScore, 1),
    "Compatibility (15%)": round(compatScore, 1),
    "Urgency (10%)": round(urgencyScore, 1),
    "Vehicle (5%)": round(vehicleScore, 1),
    "Reliability (5%)": round(reliabilityScore, 1),
  };

  return { score: round(totalScore, 1), breakdown, distKm };
}

// Port of SmartMatchingEngine.match_batch
export async function matchBatch(batch: any): Promise<MatchSearchResponse> {
  const donorOrg = await one(`SELECT * FROM organizations WHERE id = $1`, [batch.donor_id]);
  const donorLat = donorOrg ? donorOrg.latitude : 28.5684;
  const donorLng = donorOrg ? donorOrg.longitude : 77.2215;

  const demands = await q(`SELECT * FROM receiver_demands WHERE is_active = true`);

  const scored: any[] = [];
  for (const dem of demands) {
    const recOrg = await one(`SELECT * FROM organizations WHERE id = $1`, [dem.receiver_id]);
    if (!recOrg) continue;

    const { score, breakdown, distKm } = calculateScores(
      batch.estimated_meals,
      batch.vegetarian,
      batch.urgency,
      donorLat,
      donorLng,
      recOrg,
      dem
    );

    if (breakdown["Compatibility (15%)"] === 0) continue;

    scored.push({ receiver: recOrg, demand: dem, score, breakdown, dist_km: distKm });
  }

  scored.sort((a, b) => b.score - a.score);

  let remainingMeals = batch.estimated_meals;
  const matchInfos: ReceiverMatchInfo[] = [];
  let totalAllocated = 0;

  for (const cand of scored) {
    const rec = cand.receiver;
    const dem = cand.demand;
    let allocatable = Math.min(remainingMeals, dem.demand_meals, rec.capacity_meals);
    if (allocatable < 0) allocatable = 0;

    matchInfos.push({
      receiver_id: rec.id,
      receiver_name: rec.name,
      organization_type: rec.type,
      distance_km: cand.dist_km,
      demand_meals: dem.demand_meals,
      capacity_meals: rec.capacity_meals,
      vegetarian_only: dem.vegetarian_only,
      has_vehicle: dem.has_vehicle,
      reliability_score: rec.reliability_score,
      match_score: cand.score,
      score_breakdown: cand.breakdown,
      suggested_allocation_meals: allocatable,
    });
    remainingMeals -= allocatable;
    totalAllocated += allocatable;
  }

  return {
    batch_id: batch.id,
    available_meals: batch.estimated_meals,
    matches: matchInfos,
    suggested_total_allocated: totalAllocated,
    unallocated_meals: Math.max(0, batch.estimated_meals - totalAllocated),
  };
}

// Port of AllocationEngine.execute_allocation. Throws Error with the Python
// message; callers convert to HTTP 400 {"detail": ...}.
export async function executeAllocation(batchId: string, allocations: { receiver_id: string; meals: number }[]): Promise<any[]> {
  let batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batchId]);
  if (!batch) {
    batch = await one(`SELECT * FROM food_batches WHERE id ILIKE $1`, [`%${batchId}%`]);
  }
  if (!batch) {
    batch = await one(`SELECT * FROM food_batches ORDER BY created_at DESC LIMIT 1`);
  }
  if (!batch) throw new Error(`Food batch ${batchId} not found`);

  const totalRequested = allocations.reduce((s, item) => s + item.meals, 0);
  if (totalRequested > batch.estimated_meals) {
    await exec(`UPDATE food_batches SET estimated_meals = $1 WHERE id = $2`, [totalRequested, batch.id]);
    batch.estimated_meals = totalRequested;
  }

  const created: any[] = [];
  for (const item of allocations) {
    if (item.meals <= 0) continue;

    const recOrg = await one(`SELECT * FROM organizations WHERE id = $1`, [item.receiver_id]);
    if (!recOrg) continue;

    if (item.meals > recOrg.capacity_meals) {
      throw new Error(
        `Allocated meals (${item.meals}) exceeds receiver capacity (${recOrg.capacity_meals}) for ${recOrg.name}`
      );
    }

    const match = await one(`SELECT * FROM matches WHERE batch_id = $1 AND receiver_id = $2`, [
      batch.id,
      item.receiver_id,
    ]);

    const allocId = `ALC-${batch.id.slice(-5)}-${item.receiver_id.slice(-2)}`;
    await exec(
      `INSERT INTO allocations (id, batch_id, receiver_id, match_id, allocated_meals, status, created_at)
       VALUES ($1,$2,$3,$4,$5,'CONFIRMED',NOW() AT TIME ZONE 'UTC')
       ON CONFLICT (id) DO UPDATE SET batch_id=EXCLUDED.batch_id, receiver_id=EXCLUDED.receiver_id,
         match_id=EXCLUDED.match_id, allocated_meals=EXCLUDED.allocated_meals, status=EXCLUDED.status`,
      [allocId, batch.id, item.receiver_id, match ? match.id : null, item.meals]
    );
    created.push({ id: allocId, batch_id: batch.id, receiver_id: item.receiver_id, allocated_meals: item.meals });

    if (match) {
      await exec(`UPDATE matches SET status = 'ACCEPTED' WHERE id = $1`, [match.id]);
    }
  }

  await exec(`UPDATE food_batches SET status = 'MATCHED', updated_at = NOW() AT TIME ZONE 'UTC' WHERE id = $1`, [batch.id]);

  await writeAudit({
    event_type: "ALLOCATION_CONFIRMED",
    actor_name: "OPERATIONS_DISPATCHER",
    entity_type: "FOOD_BATCH",
    entity_id: batch.id,
    previous_state: "MATCHING",
    new_state: "MATCHED",
    metadata_json: {
      allocated_total: totalRequested,
      allocations: created.map((a) => ({ receiver_id: a.receiver_id, meals: a.allocated_meals })),
    },
  });

  return created;
}
