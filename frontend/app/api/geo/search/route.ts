export const dynamic = "force-dynamic";

import { q, one } from "@/lib/server/db";
import { CURATED_REGIONS, LOCALITIES_CATALOG } from "@/lib/server/geo";
import { jsonOk } from "@/lib/server/util";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const term = (url.searchParams.get("q") || "").trim().toLowerCase();

  if (!term) {
    const results: any[] = [...CURATED_REGIONS];
    const majorCityNames = ["Dehradun", "Mumbai", "Bengaluru", "Lucknow", "Jaipur"];
    for (const cname of majorCityNames) {
      const c = await one<any>(
        `
        SELECT
          c.name, c.district, c.tier, c.latitude, c.longitude,
          COALESCE(s.name, '') AS state_name,
          EXISTS (SELECT 1 FROM organizations o WHERE o.city ILIKE '%' || c.name || '%') AS has_coverage
        FROM indian_cities c
        LEFT JOIN indian_states s ON c.state_id = s.id
        WHERE c.name ILIKE $1
        LIMIT 1
        `,
        [cname]
      );
      if (c) {
        results.push({
          id: `city-${String(c.name).toLowerCase()}`,
          name: c.name,
          secondary_text: `${c.state_name} · Tier ${c.tier}`,
          type: "CITY",
          state_name: c.state_name,
          district: c.district,
          city: c.name,
          latitude: c.latitude,
          longitude: c.longitude,
          zoom: 13,
          has_coverage: Boolean(c.has_coverage),
        });
      }
    }
    return jsonOk(results);
  }

  const results: any[] = [];
  const seenKeys = new Set<string>();

  const addResult = (item: any) => {
    const key = `${String(item.name).toLowerCase()}|${item.type}|${String(item.city || "").toLowerCase()}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      results.push(item);
    }
  };

  // 1. Check National Grid
  if (["all", "india", "national", "bharat", "grid", "desh"].some((k) => term.includes(k))) {
    addResult(CURATED_REGIONS[0]);
  }

  // 2. Check Curated Regions (e.g. Delhi NCR vs Delhi)
  if (term.includes("ncr") || term.includes("delhi ncr")) {
    addResult(CURATED_REGIONS[3]);
  } else if (term.includes("delhi")) {
    addResult(CURATED_REGIONS[3]);
    addResult({
      id: "city-new-delhi",
      name: "Delhi (NCT)",
      secondary_text: "National Capital Territory · Capital City",
      type: "CITY",
      state_name: "Delhi",
      district: "Central & South Delhi",
      city: "New Delhi",
      latitude: 28.6139,
      longitude: 77.209,
      zoom: 13,
      has_coverage: true,
    });
  }

  for (const cr of CURATED_REGIONS) {
    if (cr.name.toLowerCase().includes(term) || cr.secondary_text.toLowerCase().includes(term)) {
      addResult(cr);
    }
  }

  // 3. Check Localities
  for (const loc of LOCALITIES_CATALOG) {
    if (
      loc.name.toLowerCase().includes(term) ||
      loc.city.toLowerCase().includes(term) ||
      loc.secondary_text.toLowerCase().includes(term)
    ) {
      addResult(loc);
    }
  }

  // 4. Check Database Cities
  const cityMatches = await q<any>(
    `
    SELECT
      c.name, c.district, c.tier, c.latitude, c.longitude,
      COALESCE(s.name, '') AS state_name,
      EXISTS (SELECT 1 FROM organizations o WHERE o.city ILIKE '%' || c.name || '%') AS has_coverage
    FROM indian_cities c
    JOIN indian_states s ON c.state_id = s.id
    WHERE c.name ILIKE $1 OR c.district ILIKE $1 OR s.name ILIKE $1
    ORDER BY c.population DESC
    LIMIT 15
    `,
    [`%${term}%`]
  );

  for (const c of cityMatches) {
    addResult({
      id: `city-${String(c.name).toLowerCase()}`,
      name: c.name,
      secondary_text: `${c.state_name} (${c.district} Dist.) · ${c.tier}`,
      type: "CITY",
      state_name: c.state_name,
      district: c.district,
      city: c.name,
      latitude: c.latitude,
      longitude: c.longitude,
      zoom: 13,
      has_coverage: Boolean(c.has_coverage),
    });
  }

  // 5. Check Database States
  const stateMatches = await q<any>(
    `
    SELECT
      s.name, s.code, s.region, s.capital,
      EXISTS (SELECT 1 FROM organizations o WHERE o.state ILIKE '%' || s.name || '%') AS has_coverage
    FROM indian_states s
    WHERE s.name ILIKE $1 OR s.code ILIKE $1
    LIMIT 6
    `,
    [`%${term}%`]
  );

  for (const s of stateMatches) {
    addResult({
      id: `state-${String(s.code).toLowerCase()}`,
      name: s.name,
      secondary_text: `State/UT (${s.region} India) · Capital: ${s.capital}`,
      type: "STATE",
      state_name: s.name,
      district: "",
      city: s.capital,
      latitude: s.region === "North" ? 28.0 : s.region === "West" ? 19.0 : 13.0,
      longitude: 77.0,
      zoom: 7,
      has_coverage: Boolean(s.has_coverage),
    });
  }

  return jsonOk(results.slice(0, 25));
}
