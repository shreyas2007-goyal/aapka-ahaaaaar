export const dynamic = "force-dynamic";

import { q, one } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET() {
  const ukState = await one<any>(
    `SELECT capital, population, poverty_headcount_pct, daily_food_waste_est_tonnes
     FROM indian_states WHERE id = 'IN-UT'`
  );
  const ukCitiesCountRow = await one<{ cnt: number }>(
    `SELECT count(*)::int AS cnt FROM indian_cities WHERE state_id = 'IN-UT'`
  );
  const haldwaniBatches = await q<{ estimated_meals: number }>(
    `SELECT b.estimated_meals FROM food_batches b
     JOIN organizations o ON b.donor_id = o.id
     WHERE o.city = 'Haldwani'`
  );
  const nainitalBatches = await q<{ estimated_meals: number }>(
    `SELECT b.estimated_meals FROM food_batches b
     JOIN organizations o ON b.donor_id = o.id
     WHERE o.city = 'Nainital'`
  );

  const totalStatesRow = await one<{ cnt: number }>(
    `SELECT count(*)::int AS cnt FROM indian_states`
  );
  const utIds = ["IN-DL", "IN-JK", "IN-LA", "IN-CH", "IN-AN", "IN-DH", "IN-LD", "IN-PY"];
  const utsCountRow = await one<{ cnt: number }>(
    `SELECT count(*)::int AS cnt FROM indian_states WHERE id = ANY($1)`,
    [utIds]
  );
  const totalCitiesRow = await one<{ cnt: number }>(
    `SELECT count(*)::int AS cnt FROM indian_cities`
  );

  const total_states_and_uts = totalStatesRow?.cnt ?? 0;
  const uts_count = utsCountRow?.cnt ?? 0;
  const states_count = total_states_and_uts - uts_count;

  return jsonOk({
    dataset_source: "Government of India Open Data (data.gov.in) & NITI Aayog",
    national_states_and_uts_covered: total_states_and_uts,
    states_count,
    union_territories_count: uts_count,
    national_cities_covered: totalCitiesRow?.cnt ?? 0,
    uttarakhand_profile: {
      state: "Uttarakhand",
      state_code: "IN-UT",
      capital: ukState ? ukState.capital : "Dehradun (Winter) / Gairsain (Summer)",
      population: ukState ? ukState.population : 11250000,
      mpi_poverty_pct: ukState ? ukState.poverty_headcount_pct : 9.67,
      daily_food_waste_tonnes: ukState ? ukState.daily_food_waste_est_tonnes : 95.0,
      cities_tracked_count: ukCitiesCountRow?.cnt ?? 0,
      haldwani: {
        district: "Nainital",
        role: "Commercial Capital of Kumaon & Major Wedding Banquet Corridor",
        elevation_meters: 424,
        active_surplus_batches: haldwaniBatches.length,
        total_meals_available: haldwaniBatches.reduce((sum, b) => sum + (b.estimated_meals || 0), 0),
        clusters: [
          "Nainital Road (Judge Farm)",
          "Kaladhungi Road (Kusumkhera)",
          "Mukhani Chauraha",
          "Bareilly Road Mandi Hub",
        ],
      },
      nainital: {
        district: "Nainital",
        role: "Lake District Tourism & Destination Banquets",
        elevation_meters: 2084,
        active_surplus_batches: nainitalBatches.length,
        total_meals_available: nainitalBatches.reduce((sum, b) => sum + (b.estimated_meals || 0), 0),
        clusters: [
          "Mallital Ballroom Corridor",
          "Mall Road Promenade",
          "Ayarpatta Slopes",
        ],
      },
    },
  });
}
