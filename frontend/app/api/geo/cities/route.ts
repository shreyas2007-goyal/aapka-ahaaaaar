export const dynamic = "force-dynamic";

import { q, one } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const state = url.searchParams.get("state");
  const district = url.searchParams.get("district");

  const where: string[] = [];
  const params: any[] = [];

  if (state) {
    if (state.startsWith("IN-")) {
      params.push(state);
      where.push(`c.state_id = $${params.length}`);
    } else {
      const stateObj = await one<{ id: string }>(
        `SELECT id FROM indian_states WHERE name ILIKE $1 LIMIT 1`,
        [`%${state}%`]
      );
      if (stateObj) {
        params.push(stateObj.id);
        where.push(`c.state_id = $${params.length}`);
      }
    }
  }

  if (district) {
    params.push(`%${district}%`);
    where.push(`c.district ILIKE $${params.length}`);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const rows = await q(
    `
    SELECT
      c.id,
      c.name,
      c.state_id,
      COALESCE(s.name, '') AS state_name,
      c.district,
      c.tier,
      c.latitude,
      c.longitude,
      c.population,
      c.daily_surplus_meals_est,
      c.active_banquet_clusters,
      c.verified_ngos_count,
      c.fssai_licensed_venues,
      c.elevation_meters,
      c.data_gov_reference
    FROM indian_cities c
    LEFT JOIN indian_states s ON c.state_id = s.id
    ${whereSql}
    ORDER BY c.population DESC
    `,
    params
  );

  return jsonOk(rows);
}
