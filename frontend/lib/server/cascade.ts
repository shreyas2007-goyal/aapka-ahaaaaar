import { q, one } from "./db";
import { round } from "./util";

const R_EARTH_KM = 6371.0;
const URBAN_SPEED_KMH = 22.0;
export const MAX_DELIVERY_RADIUS_CEILING_KM = 20.0;

export function calculateHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dlat = toRad(lat2 - lat1);
  const dlon = toRad(lon2 - lon1);
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dlon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return round(R_EARTH_KM * c, 2);
}

export function getRingTier(distanceKm: number) {
  if (distanceKm <= 5.0) {
    return {
      tier: 1,
      label: "Ring 1 (0 – 5 km)",
      priority: "IMMEDIATE_RAPID_DISPATCH",
      thermal_risk: "MINIMAL",
      color: "#10B981",
    };
  } else if (distanceKm <= 10.0) {
    return {
      tier: 2,
      label: "Ring 2 (5 – 10 km)",
      priority: "SECONDARY_CASCADE",
      thermal_risk: "LOW",
      color: "#3B82F6",
    };
  } else if (distanceKm <= 15.0) {
    return {
      tier: 3,
      label: "Ring 3 (10 – 15 km)",
      priority: "EXTENDED_CASCADE",
      thermal_risk: "MODERATE_INSULATED",
      color: "#F59E0B",
    };
  } else if (distanceKm <= MAX_DELIVERY_RADIUS_CEILING_KM) {
    return {
      tier: 4,
      label: "Ring 4 (15 – 20 km Maximum)",
      priority: "MAX_SAFETY_PERIMETER",
      thermal_risk: "HIGH_INSULATED_ONLY",
      color: "#EA580C",
    };
  } else {
    return {
      tier: 5,
      label: "Exceeds 20 km Limit",
      priority: "DISQUALIFIED_TRANSIT_TIMEOUT",
      thermal_risk: "CRITICAL_SPOILAGE_RISK",
      color: "#EF4444",
    };
  }
}

export async function getActiveWeddingZones(maxRadiusKm = 5.0): Promise<any[]> {
  const effectiveRadius = Math.min(Number(maxRadiusKm), MAX_DELIVERY_RADIUS_CEILING_KM);
  const events = await q(`SELECT * FROM events WHERE status = 'ACTIVE'`);
  const receivers = await q(
    `SELECT * FROM organizations WHERE type IN ('RECEIVER_NGO', 'RECEIVER_SHELTER', 'RECEIVER_KITCHEN')`
  );

  const zones: any[] = [];
  for (const evt of events) {
    const donorOrg = await one(`SELECT * FROM organizations WHERE id = $1`, [evt.donor_id]);
    if (!donorOrg) continue;

    const centerLat = donorOrg.latitude;
    const centerLon = donorOrg.longitude;

    const ngosInZone: any[] = [];
    const ringBreakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };

    for (const r of receivers) {
      const dist = calculateHaversineKm(centerLat, centerLon, r.latitude, r.longitude);
      if (dist > MAX_DELIVERY_RADIUS_CEILING_KM) continue;

      if (dist <= effectiveRadius) {
        const demand = await one(`SELECT * FROM receiver_demands WHERE receiver_id = $1`, [r.id]);
        const ringInfo = getRingTier(dist);
        ringBreakdown[ringInfo.tier] = (ringBreakdown[ringInfo.tier] ?? 0) + 1;

        const estTransitMinutes = Math.round((dist / URBAN_SPEED_KMH) * 60);
        const isThermalSafe = estTransitMinutes <= 60;

        ngosInZone.push({
          id: r.id,
          name: r.name,
          type: r.type,
          distance_km: dist,
          latitude: r.latitude,
          longitude: r.longitude,
          contact_phone: r.contact_phone || "+91 98110 00000",
          demand_meals: demand ? demand.demand_meals : 30,
          capacity_meals: demand ? demand.capacity_meals : 50,
          vegetarian_only: demand ? demand.vegetarian_only : true,
          ring_tier: ringInfo.tier,
          ring_label: ringInfo.label,
          priority: ringInfo.priority,
          thermal_risk: ringInfo.thermal_risk,
          ring_color: ringInfo.color,
          est_transit_minutes: estTransitMinutes,
          is_thermal_safe: isThermalSafe,
          requires_thermal_bag: dist > 10.0,
        });
      }
    }

    ngosInZone.sort((a, b) => a.distance_km - b.distance_km);

    zones.push({
      event_id: evt.id,
      event_name: evt.event_name,
      event_type: evt.event_type,
      venue_name: donorOrg.name,
      latitude: centerLat,
      longitude: centerLon,
      radius_km: effectiveRadius,
      max_allowed_radius_km: MAX_DELIVERY_RADIUS_CEILING_KM,
      is_at_max_ceiling: effectiveRadius >= MAX_DELIVERY_RADIUS_CEILING_KM,
      expected_guests: evt.expected_guests,
      actual_guests: evt.actual_guests,
      food_prepared_meals: evt.food_prepared_meals,
      estimated_surplus_meals: Math.max(0, evt.food_prepared_meals - evt.actual_guests),
      nearby_ngos_count: ngosInZone.length,
      ring_breakdown: ringBreakdown,
      nearby_ngos: ngosInZone,
    });
  }

  return zones;
}

export async function simulateRingBroadcast(
  eventId: string,
  surplusMeals: number,
  radiusKm = 5.0
): Promise<any> {
  const effectiveRadius = Math.min(Number(radiusKm), MAX_DELIVERY_RADIUS_CEILING_KM);
  const zones = await getActiveWeddingZones(effectiveRadius);
  let matchedZone = zones.find((z) => z.event_id === eventId) ?? null;
  if (!matchedZone) {
    matchedZone = zones.length > 0 ? zones[0] : null;
  }

  if (!matchedZone) {
    return { success: false, message: "No active wedding cluster found" };
  }

  const now = new Date().toISOString().slice(11, 19);
  const dispatches = matchedZone.nearby_ngos.map((ngo: any) => ({
    ngo_name: ngo.name,
    distance_km: ngo.distance_km,
    ring_label: ngo.ring_label,
    est_transit_minutes: ngo.est_transit_minutes,
    thermal_safe: ngo.is_thermal_safe,
    channels: {
      whatsapp: {
        status: "DELIVERED",
        recipient: ngo.contact_phone,
        message: `🚨 APNA AAHAR [${ngo.ring_label}]: ${surplusMeals} fresh meals at ${matchedZone.venue_name} (${ngo.distance_km}km away). Reply % to claim.`,
      },
      sms: {
        status: "SENT",
        message: `APNA AAHAR: Food rescue available at ${ngo.distance_km}km. ETA ${ngo.est_transit_minutes}m. Call 1800-AAHAR-24.`,
      },
      automated_call: {
        status: "QUEUED",
        duration_sec: 24,
      },
    },
    timestamp: now,
  }));

  return {
    success: true,
    event_name: matchedZone.event_name,
    venue_name: matchedZone.venue_name,
    cluster_radius_km: effectiveRadius,
    is_at_max_ceiling: effectiveRadius >= MAX_DELIVERY_RADIUS_CEILING_KM,
    total_notified: dispatches.length,
    dispatches,
    message: `Concentric cascade broadcast dispatched to ${dispatches.length} NGOs across ${effectiveRadius} km radius.`,
  };
}

export function calculateChainedAllocation(
  totalSurplusMeals: number,
  allocationsPercentages: any[],
  autoBalance = true
): any {
  const chainSteps: any[] = [];
  let remainingMeals = Math.max(0, totalSurplusMeals);
  let totalPercentageClaimed = 0.0;

  allocationsPercentages.forEach((item, idx) => {
    const rawPct = Number(item.percentage ?? 0);
    let pct = rawPct;
    if (autoBalance) {
      const availablePct = Math.max(0.0, 100.0 - totalPercentageClaimed);
      pct = Math.min(rawPct, availablePct);
    }

    let mealsClaimed = Math.round(totalSurplusMeals * (pct / 100.0));
    mealsClaimed = Math.min(mealsClaimed, remainingMeals);

    totalPercentageClaimed += pct;
    remainingMeals -= mealsClaimed;

    const dist = Number(item.distance_km ?? 2.0);
    const ringInfo = getRingTier(dist);
    const nextRingTier = Math.min(4, ringInfo.tier + 1);
    const estTransit = Math.round((dist / URBAN_SPEED_KMH) * 60);
    const receiverName = item.receiver_name ?? `NGO Stop ${idx + 1}`;
    const residualPct = Math.max(0.0, round(100.0 - totalPercentageClaimed, 1));

    const transferNote =
      remainingMeals > 0
        ? `Packed ${mealsClaimed} meals for ${receiverName}. Residual ${remainingMeals} meals (${residualPct}%) automatically cascaded to Ring ${nextRingTier}.`
        : "100% of food surplus fully claimed across concentric route!";

    chainSteps.push({
      step_order: idx + 1,
      receiver_id: item.receiver_id,
      receiver_name: receiverName,
      ring_tier: ringInfo.tier,
      ring_label: ringInfo.label,
      distance_km: dist,
      percentage_claimed: round(pct, 1),
      meals_allocated: mealsClaimed,
      residual_meals_passed_to_next_ring: remainingMeals,
      residual_percentage_passed: residualPct,
      next_target_ring: remainingMeals > 0 ? `Ring ${nextRingTier}` : "NONE_COMPLETED",
      cascade_transfer_note: transferNote,
      est_transit_minutes: estTransit,
      thermal_compliance: estTransit <= 60 ? "PASS" : "WARN_LONG_TRANSIT",
      handover_status: idx === 0 ? "CONFIRMED" : "PENDING_CHAIN_RELAY",
    });
  });

  return {
    total_surplus_meals: totalSurplusMeals,
    total_percentage_claimed: round(Math.min(100.0, totalPercentageClaimed), 1),
    total_meals_allocated: totalSurplusMeals - remainingMeals,
    meals_unclaimed_surplus: Math.max(0, remainingMeals),
    is_fully_claimed: remainingMeals === 0,
    max_distance_km: chainSteps.length > 0 ? Math.max(...chainSteps.map((s) => s.distance_km)) : 0.0,
    is_within_20km_ceiling: chainSteps.every((s) => s.distance_km <= MAX_DELIVERY_RADIUS_CEILING_KM),
    chain_steps: chainSteps,
  };
}

export function getEscalationStatus(elapsedMinutes: number): any {
  const elapsed = Math.max(0.0, Number(elapsedMinutes));
  let activeTier: number;
  let ringLabel: string;
  let windowStart: number;
  let windowEnd: number;

  if (elapsed < 10.0) {
    activeTier = 1;
    ringLabel = "Ring 1 (0 – 5 km)";
    windowStart = 0;
    windowEnd = 10;
  } else if (elapsed < 20.0) {
    activeTier = 2;
    ringLabel = "Ring 2 (5 – 10 km)";
    windowStart = 10;
    windowEnd = 20;
  } else if (elapsed < 30.0) {
    activeTier = 3;
    ringLabel = "Ring 3 (10 – 15 km)";
    windowStart = 20;
    windowEnd = 30;
  } else if (elapsed < 40.0) {
    activeTier = 4;
    ringLabel = "Ring 4 (15 – 20 km Maximum Ceiling)";
    windowStart = 30;
    windowEnd = 40;
  } else {
    return {
      active_tier: 5,
      ring_label: "Safe Cooked Window Expired",
      elapsed_minutes: elapsed,
      is_expired: true,
      action: "DIVERT_TO_BIOGAS_COMPOST",
      message: "Over 40 minutes elapsed. To protect food safety, food is routed to anaerobic biogas conversion.",
      countdown_seconds: 0,
    };
  }

  const remainingMins = Math.max(0.0, windowEnd - elapsed);
  const countdownSec = Math.round(remainingMins * 60);

  return {
    active_tier: activeTier,
    ring_label: ringLabel,
    elapsed_minutes: round(elapsed, 1),
    window_start_min: windowStart,
    window_end_min: windowEnd,
    remaining_window_minutes: round(remainingMins, 1),
    countdown_seconds: countdownSec,
    is_expired: false,
    all_tiers_schedule: [
      { tier: 1, label: "Ring 1 (0–5 km)", window: "0 – 10 min", status: activeTier === 1 ? "ACTIVE" : activeTier > 1 ? "EXPIRED" : "LOCKED" },
      { tier: 2, label: "Ring 2 (5–10 km)", window: "10 – 20 min", status: activeTier === 2 ? "ACTIVE" : activeTier > 2 ? "EXPIRED" : "LOCKED" },
      { tier: 3, label: "Ring 3 (10–15 km)", window: "20 – 30 min", status: activeTier === 3 ? "ACTIVE" : activeTier > 3 ? "EXPIRED" : "LOCKED" },
      { tier: 4, label: "Ring 4 (15–20 km Max)", window: "30 – 40 min", status: activeTier === 4 ? "ACTIVE" : "LOCKED" },
    ],
  };
}

export async function filterNotifiedReceivers(elapsedMinutes: number, eventId = "evt-2026-wedding"): Promise<any> {
  const status = getEscalationStatus(elapsedMinutes);
  if (status.is_expired) {
    return {
      status,
      authorized_receivers: [],
      notification_status: "BLOCKED_EXPIRED",
    };
  }

  const activeTier = status.active_tier;
  const tierRadiusMap: Record<number, number> = { 1: 5.0, 2: 10.0, 3: 15.0, 4: 20.0 };
  const radius = tierRadiusMap[activeTier] ?? 5.0;

  const zones = await getActiveWeddingZones(radius);
  const matched = zones.find((z) => z.event_id === eventId) ?? (zones.length > 0 ? zones[0] : null);

  const tierNgos = (matched ? matched.nearby_ngos : []).filter((ngo: any) => ngo.ring_tier === activeTier);

  return {
    status,
    venue_name: matched ? matched.venue_name : "Wedding Banquet",
    active_radius_km: radius,
    notified_receivers_count: tierNgos.length,
    notified_receivers: tierNgos,
    escalation_policy: `Notifications sent exclusively to ${status.ring_label} for 10 minutes.`,
  };
}
