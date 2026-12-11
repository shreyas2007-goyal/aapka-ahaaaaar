export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET() {
  const rows = await q(`
    SELECT
      s.id,
      s.name,
      s.code,
      s.capital,
      s.region,
      s.population,
      s.poverty_headcount_pct,
      s.daily_food_waste_est_tonnes,
      s.fssai_registered_caterers,
      s.data_gov_resource_id,
      (SELECT count(*)::int FROM indian_cities c WHERE c.state_id = s.id) AS cities_count
    FROM indian_states s
    ORDER BY s.name ASC
  `);

  return jsonOk(rows);
}
