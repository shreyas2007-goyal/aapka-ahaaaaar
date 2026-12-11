export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { CURATED_REGIONS } from "@/lib/server/geo";
import { jsonOk } from "@/lib/server/util";

export async function GET() {
  const states = await q(`
    SELECT
      s.name,
      s.code,
      s.capital,
      s.region,
      EXISTS (
        SELECT 1 FROM organizations o WHERE o.state ILIKE '%' || s.name || '%'
      ) AS has_coverage
    FROM indian_states s
    ORDER BY s.name ASC
  `);

  const states_list = states.map((s: any) => ({
    id: `state-${String(s.code).toLowerCase()}`,
    name: s.name,
    code: s.code,
    capital: s.capital,
    region: s.region,
    type: "STATE",
    has_coverage: Boolean(s.has_coverage),
  }));

  return jsonOk({
    curated_regions: CURATED_REGIONS,
    states_and_uts: states_list,
  });
}
