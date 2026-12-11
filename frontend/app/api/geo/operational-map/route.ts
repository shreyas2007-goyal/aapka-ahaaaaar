export const dynamic = "force-dynamic";

import { q, one } from "@/lib/server/db";
import { LOCALITIES_CATALOG } from "@/lib/server/geo";
import { jsonOk } from "@/lib/server/util";

async function buildClusterStats(
  cityFilterSql: string,
  params: any[]
): Promise<{
  entity_count: number;
  donor_count: number;
  receiver_count: number;
  active_rescues: number;
}> {
  const orgStats = await one<any>(
    `
    SELECT
      count(*)::int AS entity_count,
      count(*) FILTER (WHERE type LIKE 'DONOR%')::int AS donor_count,
      count(*) FILTER (WHERE type LIKE 'RECEIVER%')::int AS receiver_count
    FROM organizations
    WHERE ${cityFilterSql}
    `,
    params
  );
  const rescueRow = await one<{ cnt: number }>(
    `
    SELECT count(*)::int AS cnt
    FROM food_batches b
    JOIN organizations o ON b.donor_id = o.id
    WHERE ${cityFilterSql.replace(/\bcity\b/g, "o.city")} AND b.status != 'DELIVERED'
    `,
    params
  );
  return {
    entity_count: orgStats?.entity_count ?? 0,
    donor_count: orgStats?.donor_count ?? 0,
    receiver_count: orgStats?.receiver_count ?? 0,
    active_rescues: rescueRow?.cnt ?? 0,
  };
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const geo_id = url.searchParams.get("geo_id") ?? "haldwani";
  const city = url.searchParams.get("city");
  const state = url.searchParams.get("state");

  const normalized_id = (geo_id || "haldwani").toLowerCase().trim();
  const target_city = (city || "").trim();

  // CASE 1: ALL INDIA (NATIONAL GRID)
  if (
    normalized_id === "all" ||
    target_city.toLowerCase() === "all" ||
    target_city.toLowerCase() === "all india"
  ) {
    const ncrCities = ["New Delhi", "Delhi", "Gurugram", "Noida", "Sonipat"];
    const [hdw, nnt, ncr, ddn, mum, blr] = await Promise.all([
      buildClusterStats("city = $1", ["Haldwani"]),
      buildClusterStats("city = $1", ["Nainital"]),
      buildClusterStats("city = ANY($1)", [ncrCities]),
      buildClusterStats("city = $1", ["Dehradun"]),
      buildClusterStats("city = $1", ["Mumbai"]),
      buildClusterStats("city = $1", ["Bengaluru"]),
    ]);

    const clusters = [
      {
        id: "hub-haldwani",
        name: "Haldwani Kumaon Corridor",
        type: "CLUSTER",
        center: [29.224, 79.528],
        state: "Uttarakhand",
        city: "Haldwani",
        ...hdw,
      },
      {
        id: "hub-nainital",
        name: "Nainital Lake Tourism Corridor",
        type: "CLUSTER",
        center: [29.3919, 79.4542],
        state: "Uttarakhand",
        city: "Nainital",
        ...nnt,
      },
      {
        id: "hub-delhi-ncr",
        name: "Delhi NCR Capital Grid",
        type: "CLUSTER",
        center: [28.5684, 77.2215],
        state: "Delhi NCR",
        city: "New Delhi",
        ...ncr,
      },
      {
        id: "hub-dehradun",
        name: "Dehradun Institutional Hub",
        type: "CLUSTER",
        center: [30.3165, 78.0322],
        state: "Uttarakhand",
        city: "Dehradun",
        ...ddn,
      },
      {
        id: "hub-mumbai",
        name: "Mumbai Western Logistics Hub",
        type: "CLUSTER",
        center: [19.076, 72.8777],
        state: "Maharashtra",
        city: "Mumbai",
        ...mum,
      },
      {
        id: "hub-bengaluru",
        name: "Bengaluru Southern Food Bank Hub",
        type: "CLUSTER",
        center: [12.9716, 77.5946],
        state: "Karnataka",
        city: "Bengaluru",
        ...blr,
      },
    ];

    const totalActiveRow = await one<{ cnt: number }>(
      `SELECT count(*)::int AS cnt FROM food_batches WHERE status = ANY($1)`,
      [["REPORTED", "MATCHED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT"]]
    );
    const totalMealsRow = await one<{ total: number }>(
      `SELECT COALESCE(SUM(estimated_meals), 0)::int AS total FROM food_batches WHERE status != 'DELIVERED'`
    );
    const urgentRow = await one<{ cnt: number }>(
      `SELECT count(*)::int AS cnt FROM food_batches WHERE urgency = ANY($1) AND status != 'DELIVERED'`,
      [["HIGH", "CRITICAL"]]
    );
    const availRecRow = await one<{ cnt: number }>(
      `SELECT count(*)::int AS cnt FROM receiver_demands WHERE is_active = true`
    );

    return jsonOk({
      scope_id: "all",
      scope_name: "All India",
      scope_type: "NATIONAL",
      subtitle: "28 States · 8 Union Territories · Government Open Data",
      center: [22.5937, 78.9629],
      zoom: 5,
      is_clustered: true,
      has_operational_coverage: true,
      clusters,
      entities: [],
      routes: [],
      metrics: {
        active_rescues: totalActiveRow?.cnt ?? 0,
        meals_being_rescued: totalMealsRow?.total ?? 0,
        urgent_batches: urgentRow?.cnt ?? 0,
        available_receivers: availRecRow?.cnt ?? 0,
        corridor_label: "Pan-Indian National Operations Grid",
      },
      active_batch: null,
    });
  }

  // CASE 2: REGIONAL / STATE / CITY / LOCALITY SCOPE
  let scope_name = "India";
  let subtitle = "Operational Zone";
  let center: [number, number] = [22.5937, 78.9629];
  let default_zoom = 12;

  let orgWhereSql = "1=0";
  let orgParams: any[] = [];
  let volWhereSql = "1=0";
  let volParams: any[] = [];
  let batchWhereSql = "1=0";
  let batchParams: any[] = [];

  if (
    normalized_id.startsWith("state-") ||
    (state && !["delhi-ncr", "delhi", "haldwani", "nainital"].includes(normalized_id))
  ) {
    const state_code = normalized_id.replace("state-", "").trim().toUpperCase();
    const stateObj = await one<any>(
      `
      SELECT * FROM indian_states
      WHERE id = $1 OR code = $2 OR name ILIKE $3
      LIMIT 1
      `,
      [`IN-${state_code}`, state_code, state ? state : state_code]
    );

    if (stateObj) {
      scope_name = stateObj.name;
      subtitle = `${stateObj.name} · ${stateObj.region} India Operations Grid`;
      const cap = await one<any>(
        `SELECT latitude, longitude FROM indian_cities WHERE state_id = $1 LIMIT 1`,
        [stateObj.id]
      );
      if (cap) {
        center = [cap.latitude, cap.longitude];
        default_zoom = stateObj.code === "CH" || stateObj.code === "DL" ? 11 : 8;
      } else {
        center = [22.5937, 78.9629];
        default_zoom = 7;
      }
      orgWhereSql = "(state ILIKE $1 OR state ILIKE $2)";
      orgParams = [`%${stateObj.name}%`, `%${stateObj.code}%`];
      batchWhereSql = "(o.state ILIKE $1 OR o.state ILIKE $2)";
      batchParams = [`%${stateObj.name}%`, `%${stateObj.code}%`];
      volWhereSql = "current_latitude BETWEEN $1 AND $2";
      volParams = [center[0] - 1.5, center[0] + 1.5];
    } else {
      scope_name = normalized_id;
      subtitle = "State Scope · Data.gov.in Registry";
      center = [22.5937, 78.9629];
      default_zoom = 6;
      orgWhereSql = "state = '__NONE__'";
      batchWhereSql = "o.state = '__NONE__'";
      volWhereSql = "id = '__NONE__'";
    }
  } else if (normalized_id.startsWith("city-")) {
    const c_slug = normalized_id.replace("city-", "").trim().toLowerCase();
    const cObj = await one<any>(
      `
      SELECT c.*, COALESCE(s.name, 'India') AS state_name
      FROM indian_cities c
      LEFT JOIN indian_states s ON c.state_id = s.id
      WHERE c.id = $1 OR c.name ILIKE $2
      LIMIT 1
      `,
      [normalized_id, `%${c_slug}%`]
    );

    if (cObj) {
      scope_name = cObj.name;
      subtitle = `${cObj.district} District · ${cObj.state_name}`;
      center = [cObj.latitude, cObj.longitude];
      default_zoom = 13;
      orgWhereSql = "city ILIKE $1";
      orgParams = [`%${cObj.name}%`];
      batchWhereSql = "o.city ILIKE $1";
      batchParams = [`%${cObj.name}%`];
      volWhereSql = "current_latitude BETWEEN $1 AND $2";
      volParams = [cObj.latitude - 0.2, cObj.latitude + 0.2];
    } else {
      scope_name = c_slug ? c_slug.charAt(0).toUpperCase() + c_slug.slice(1) : "";
      subtitle = "City Operational Zone";
      center = [22.5937, 78.9629];
      default_zoom = 12;
      orgWhereSql = "city = '__NONE__'";
      batchWhereSql = "o.city = '__NONE__'";
      volWhereSql = "id = '__NONE__'";
    }
  } else if (
    normalized_id.startsWith("loc-hdw-") ||
    normalized_id === "haldwani" ||
    target_city.toLowerCase() === "haldwani"
  ) {
    scope_name = "Uttarakhand — Haldwani";
    subtitle = "Kumaon Wedding Banquet Corridor & Kathgodam Railhead";
    center = [29.224, 79.528];
    default_zoom = 14;
    orgWhereSql = "city = $1";
    orgParams = ["Haldwani"];
    volWhereSql = "current_latitude BETWEEN $1 AND $2";
    volParams = [29.15, 29.35];
    batchWhereSql = "o.city = $1";
    batchParams = ["Haldwani"];

    const locMatch = LOCALITIES_CATALOG.find((l) => l.id === normalized_id);
    if (locMatch) {
      scope_name = `Haldwani — ${locMatch.name}`;
      subtitle = locMatch.secondary_text;
      center = [locMatch.latitude, locMatch.longitude];
      default_zoom = 15;
    }
  } else if (
    normalized_id.startsWith("loc-nnt-") ||
    normalized_id === "nainital" ||
    target_city.toLowerCase() === "nainital"
  ) {
    scope_name = "Uttarakhand — Nainital";
    subtitle = "Lake District Resort Hotels & High-Altitude Shelters";
    center = [29.3919, 79.4542];
    default_zoom = 14;
    orgWhereSql = "city = $1";
    orgParams = ["Nainital"];
    volWhereSql = "current_latitude BETWEEN $1 AND $2";
    volParams = [29.35, 29.45];
    batchWhereSql = "o.city = $1";
    batchParams = ["Nainital"];

    const locMatch = LOCALITIES_CATALOG.find((l) => l.id === normalized_id);
    if (locMatch) {
      scope_name = `Nainital — ${locMatch.name}`;
      subtitle = locMatch.secondary_text;
      center = [locMatch.latitude, locMatch.longitude];
      default_zoom = 15;
    }
  } else if (
    ["delhi-ncr", "delhi", "loc-del-"].includes(normalized_id) ||
    normalized_id.includes("delhi") ||
    ["delhi", "delhi ncr", "new delhi"].includes(target_city.toLowerCase())
  ) {
    scope_name = "Delhi NCR — Capital Region";
    subtitle = "South Extension, Ring Road & AIIMS Humanitarian Hubs";
    center = [28.5684, 77.2215];
    default_zoom = 12;
    const ncrCities = ["New Delhi", "Delhi", "Gurugram", "Noida", "Ghaziabad", "Sonipat"];
    orgWhereSql = "city = ANY($1)";
    orgParams = [ncrCities];
    volWhereSql = "current_latitude BETWEEN $1 AND $2";
    volParams = [28.3, 28.9];
    batchWhereSql = "o.city = ANY($1)";
    batchParams = [ncrCities];
  } else if (target_city) {
    const cObj = await one<any>(
      `
      SELECT c.*, s.name AS state_name
      FROM indian_cities c
      LEFT JOIN indian_states s ON c.state_id = s.id
      WHERE c.name ILIKE $1
      LIMIT 1
      `,
      [`%${target_city}%`]
    );
    if (cObj) {
      scope_name = cObj.name;
      subtitle = `${cObj.district} District · ${cObj.state_name || state || "India"}`;
      center = [cObj.latitude, cObj.longitude];
      default_zoom = 13;
    } else {
      scope_name = target_city;
      subtitle = `${state || "India"} · Operational Zone`;
      center = [22.5937, 78.9629];
      default_zoom = 12;
    }
    orgWhereSql = "city ILIKE $1";
    orgParams = [`%${target_city}%`];
    batchWhereSql = "o.city ILIKE $1";
    batchParams = [`%${target_city}%`];
    volWhereSql = "current_latitude BETWEEN $1 AND $2";
    volParams = [center[0] - 0.2, center[0] + 0.2];
  } else {
    scope_name = normalized_id
      ? normalized_id.charAt(0).toUpperCase() + normalized_id.slice(1)
      : "India";
    subtitle = "Unserved Territory";
    center = [22.5937, 78.9629];
    default_zoom = 6;
    orgWhereSql = "city = '__NONE__'";
    volWhereSql = "id = '__NONE__'";
    batchWhereSql = "o.city = '__NONE__'";
  }

  const [organizations, volunteers, batches] = await Promise.all([
    q<any>(`SELECT * FROM organizations WHERE ${orgWhereSql}`, orgParams),
    q<any>(`SELECT * FROM volunteers WHERE ${volWhereSql}`, volParams),
    q<any>(
      `SELECT b.* FROM food_batches b JOIN organizations o ON b.donor_id = o.id WHERE ${batchWhereSql}`,
      batchParams
    ),
  ]);

  if (organizations.length === 0) {
    return jsonOk({
      scope_id: normalized_id,
      scope_name,
      scope_type: "CITY",
      subtitle,
      center,
      zoom: default_zoom,
      is_clustered: false,
      has_operational_coverage: false,
      message: "No registered locations in this area yet.",
      entities: [],
      routes: [],
      metrics: {
        active_rescues: 0,
        meals_being_rescued: 0,
        urgent_batches: 0,
        available_receivers: 0,
        corridor_label: scope_name,
      },
      can_report_surplus: true,
      can_register_venue: true,
      active_batch: null,
    });
  }

  const entities: any[] = [];
  for (const org of organizations) {
    const isDonor = String(org.type).startsWith("DONOR");
    const activeBatchForOrg = batches.find(
      (b) => b.donor_id === org.id && b.status !== "DELIVERED"
    );
    const status = activeBatchForOrg
      ? "SURPLUS_ACTIVE"
      : !isDonor
      ? "VERIFIED_AVAILABLE"
      : "STANDBY";
    const meals = activeBatchForOrg ? activeBatchForOrg.estimated_meals : org.capacity_meals;

    const detailText = activeBatchForOrg
      ? `${activeBatchForOrg.food_name} · ${meals} Meals`
      : !isDonor
      ? `Capacity: ${org.capacity_meals} meals · Verified Shelter`
      : `Registered Banquet · Capacity: ${org.capacity_meals} meals`;

    entities.push({
      id: org.id,
      name: org.name,
      type: isDonor ? "DONOR" : "RECEIVER",
      address: org.address,
      locality: org.locality || "",
      lat: org.latitude,
      lng: org.longitude,
      status,
      meals,
      detail: detailText,
      phone: org.contact_phone,
      batch_id: activeBatchForOrg ? activeBatchForOrg.id : null,
    });
  }

  for (const vol of volunteers) {
    entities.push({
      id: vol.id,
      name: `${vol.name} (${vol.vehicle_type})`,
      type: "VOLUNTEER",
      address: `Active Courier Fleet · ${vol.phone}`,
      locality: "",
      lat: vol.current_latitude,
      lng: vol.current_longitude,
      status: vol.is_available ? "EN_ROUTE" : "OFF_DUTY",
      meals: vol.vehicle_capacity_meals,
      detail: `Capacity: ${vol.vehicle_capacity_meals} meals · Rating: ${vol.rating}★`,
      phone: vol.phone,
      batch_id: null,
    });
  }

  const primary_batch =
    batches.find((b) => b.id === "AA-2026-UK01") ||
    batches.find((b) => b.status !== "DELIVERED") ||
    (batches.length ? batches[0] : null);

  let active_card: any = null;
  const routes: any[] = [];

  if (primary_batch) {
    const donor =
      organizations.find((o) => o.id === primary_batch.donor_id) ||
      (await one<any>(`SELECT * FROM organizations WHERE id = $1`, [primary_batch.donor_id]));

    let donor_venue = donor ? donor.name : "Grand Milan Banquet & Lawns";
    if (primary_batch.event_id) {
      const ev = await one<{ venue_name: string | null }>(
        `SELECT v.name AS venue_name FROM events e LEFT JOIN venues v ON e.venue_id = v.id WHERE e.id = $1`,
        [primary_batch.event_id]
      );
      if (ev?.venue_name) {
        donor_venue = ev.venue_name;
      }
    }

    const donor_loc = donor ? donor.locality || donor.city || donor.address : "";

    let allocated_receiver = await one<any>(
      `SELECT o.* FROM allocations a JOIN organizations o ON a.receiver_id = o.id WHERE a.batch_id = $1 LIMIT 1`,
      [primary_batch.id]
    );
    if (!allocated_receiver) {
      allocated_receiver = await one<any>(
        `SELECT o.* FROM matches m JOIN organizations o ON m.receiver_id = o.id WHERE m.batch_id = $1 LIMIT 1`,
        [primary_batch.id]
      );
    }

    let courier_vol: any = null;
    let receiver_name = "";
    let courier_name = "";
    let rem_text = "";

    if (primary_batch.id === "AA-2026-UK01") {
      receiver_name = "Jan Seva Roti Bank (50) + Aasra Ashram (45)";
      courier_name = "Pawan Joshi (Thermal Van-04)";
      rem_text = "9 min remaining";
      if (volunteers.length) {
        courier_vol =
          volunteers.find((v) => String(v.name).includes("Pawan")) || volunteers[0];
      }
    } else {
      receiver_name = allocated_receiver
        ? allocated_receiver.name
        : "Receiver not assigned";
      courier_name = "Not assigned";

      const dispVol = await one<any>(
        `SELECT v.* FROM dispatches d JOIN volunteers v ON d.volunteer_id = v.id WHERE d.batch_id = $1 LIMIT 1`,
        [primary_batch.id]
      );
      if (dispVol) {
        courier_vol = dispVol;
        courier_name = dispVol.name;
      } else if (volunteers.length) {
        courier_vol = volunteers[0];
        courier_name = courier_vol.name;
      }

      if (primary_batch.rescue_deadline) {
        const rem_sec = Math.floor(
          (new Date(primary_batch.rescue_deadline + "Z").getTime() - Date.now()) / 1000
        );
        if (rem_sec <= 0) {
          rem_text = "Window expired";
        } else {
          const rem_m = Math.floor(rem_sec / 60);
          if (rem_m >= 60) {
            rem_text = `${Math.floor(rem_m / 60)}h ${rem_m % 60}m remaining`;
          } else {
            rem_text = `${rem_m} min remaining`;
          }
        }
      } else {
        rem_text = "Not recorded";
      }
    }

    active_card = {
      batchId: primary_batch.id,
      donorName: donor ? donor.name : "Banquet Donor",
      donorVenue: donor_venue,
      donorLocation: donor_loc,
      address: donor ? donor.address : "",
      foodName: primary_batch.food_name,
      portionText: `${primary_batch.estimated_meals} Meals (${
        primary_batch.vegetarian ? "Vegetarian" : "Non-Veg"
      })`,
      vegetarian: primary_batch.vegetarian,
      mealsCount: primary_batch.estimated_meals,
      allocatedTo: receiver_name,
      volunteer: courier_name,
      eta: rem_text,
      status: primary_batch.status,
    };

    if (donor) {
      routes.push({
        lat: donor.latitude,
        lng: donor.longitude,
        label: donor.name,
        type: "PICKUP",
      });
      if (courier_vol) {
        routes.push({
          lat: courier_vol.current_latitude,
          lng: courier_vol.current_longitude,
          label: `${courier_name} Courier`,
          type: "COURIER",
        });
      }
      if (allocated_receiver) {
        routes.push({
          lat: allocated_receiver.latitude,
          lng: allocated_receiver.longitude,
          label: allocated_receiver.name,
          type: "DELIVERY",
        });
      }
    }
  }

  const activeStatuses = new Set([
    "REPORTED",
    "MATCHED",
    "DISPATCHED",
    "PICKED_UP",
    "IN_TRANSIT",
  ]);
  const active_in_scope = batches.filter((b) => activeStatuses.has(b.status));
  const meals_in_scope = active_in_scope.reduce(
    (sum, b) => sum + (b.estimated_meals || 0),
    0
  );
  const urgent_in_scope = active_in_scope.filter(
    (b) => b.urgency === "HIGH" || b.urgency === "CRITICAL"
  ).length;
  const receivers_in_scope = organizations.filter((o) =>
    String(o.type).startsWith("RECEIVER")
  ).length;

  return jsonOk({
    scope_id: normalized_id,
    scope_name,
    scope_type: !normalized_id.startsWith("loc-") ? "CITY" : "LOCALITY",
    subtitle,
    center,
    zoom: default_zoom,
    is_clustered: false,
    has_operational_coverage: true,
    entities,
    routes,
    metrics: {
      active_rescues: active_in_scope.length,
      meals_being_rescued: meals_in_scope,
      urgent_batches: urgent_in_scope,
      available_receivers: receivers_in_scope,
      corridor_label: scope_name,
    },
    active_batch: active_card,
  });
}
