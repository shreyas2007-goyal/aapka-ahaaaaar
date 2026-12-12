import initSqlJs from "sql.js/dist/sql-asm.js";
import {
  SEED_STATES,
  SEED_CITIES,
  SEED_ORGS,
  SEED_USERS,
  SEED_DEMANDS,
  SEED_VOLUNTEERS,
  SEED_VEHICLES,
  SEED_EVENTS,
  SEED_BATCHES,
  SEED_FOOD_ITEMS,
  SEED_PASSPORTS,
} from "./seed_data";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  actor_id TEXT,
  actor_name TEXT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  previous_state TEXT,
  new_state TEXT,
  metadata_json TEXT,
  timestamp TEXT
);

CREATE TABLE IF NOT EXISTS indian_states (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  capital TEXT NOT NULL,
  region TEXT NOT NULL,
  population INTEGER NOT NULL,
  poverty_headcount_pct REAL,
  daily_food_waste_est_tonnes REAL,
  fssai_registered_caterers INTEGER,
  data_gov_resource_id TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  recipient_role TEXT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT,
  is_read INTEGER,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  verified INTEGER,
  address TEXT NOT NULL,
  state TEXT,
  city TEXT,
  district TEXT,
  pincode TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  service_radius_km REAL,
  capacity_meals INTEGER,
  contact_phone TEXT,
  reliability_score REAL,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS indian_cities (
  id TEXT PRIMARY KEY,
  state_id TEXT NOT NULL,
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  tier TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  population INTEGER NOT NULL,
  daily_surplus_meals_est INTEGER,
  active_banquet_clusters INTEGER,
  verified_ngos_count INTEGER,
  fssai_licensed_venues INTEGER,
  elevation_meters INTEGER,
  data_gov_reference TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS receiver_demands (
  id TEXT PRIMARY KEY,
  receiver_id TEXT NOT NULL,
  demand_meals INTEGER NOT NULL,
  vegetarian_only INTEGER,
  capacity_meals INTEGER,
  pickup_available INTEGER,
  has_vehicle INTEGER,
  cold_storage INTEGER,
  is_active INTEGER,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  role TEXT NOT NULL,
  organization_id TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS venues (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  state TEXT,
  city TEXT,
  district TEXT,
  pincode TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  contact_person TEXT,
  phone TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  donor_id TEXT NOT NULL,
  venue_id TEXT,
  event_name TEXT NOT NULL,
  event_type TEXT,
  expected_guests INTEGER,
  actual_guests INTEGER,
  start_time TEXT,
  expected_end_time TEXT,
  menu_description TEXT,
  food_prepared_meals INTEGER,
  status TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS volunteers (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle_type TEXT,
  vehicle_capacity_meals INTEGER,
  is_available INTEGER,
  current_latitude REAL,
  current_longitude REAL,
  reliability_score REAL,
  rating REAL
);

CREATE TABLE IF NOT EXISTS food_batches (
  id TEXT PRIMARY KEY,
  event_id TEXT,
  donor_id TEXT NOT NULL,
  food_name TEXT NOT NULL,
  food_category TEXT,
  vegetarian INTEGER,
  estimated_meals INTEGER NOT NULL,
  actual_meals INTEGER,
  prepared_at TEXT,
  reported_at TEXT,
  ready_at TEXT,
  rescue_deadline TEXT NOT NULL,
  status TEXT,
  urgency TEXT,
  qr_token TEXT UNIQUE,
  confidence_score REAL,
  source_channel TEXT,
  input_text TEXT,
  extraction_metadata TEXT,
  safety_status TEXT,
  safety_notes TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS vehicles (
  id TEXT PRIMARY KEY,
  volunteer_id TEXT,
  vehicle_type TEXT,
  license_plate TEXT NOT NULL,
  max_meals_capacity INTEGER,
  has_insulated_box INTEGER
);

CREATE TABLE IF NOT EXISTS food_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL,
  name TEXT NOT NULL,
  estimated_meals INTEGER,
  tray_count INTEGER,
  fullness_percentage REAL,
  is_veg INTEGER,
  confidence REAL
);

CREATE TABLE IF NOT EXISTS food_passports (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,
  qr_data TEXT NOT NULL,
  created_at TEXT,
  pickup_verified_at TEXT,
  delivery_verified_at TEXT,
  is_consumed INTEGER,
  is_valid INTEGER
);

CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  match_score REAL NOT NULL,
  distance_km REAL NOT NULL,
  demand_score REAL,
  distance_score REAL,
  capacity_score REAL,
  compatibility_score REAL,
  urgency_score REAL,
  vehicle_score REAL,
  reliability_score REAL,
  status TEXT,
  decline_reason TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS temperature_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL,
  device_id TEXT,
  sensor_type TEXT,
  temperature_celsius REAL NOT NULL,
  is_safe_zone INTEGER,
  timestamp TEXT,
  is_simulated INTEGER
);

CREATE TABLE IF NOT EXISTS allocations (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  match_id TEXT,
  allocated_meals INTEGER NOT NULL,
  status TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS dispatches (
  id TEXT PRIMARY KEY,
  match_id TEXT,
  batch_id TEXT NOT NULL,
  volunteer_id TEXT NOT NULL,
  vehicle_id TEXT,
  pickup_eta_minutes INTEGER,
  pickup_at TEXT,
  delivery_eta_minutes INTEGER,
  delivery_at TEXT,
  status TEXT,
  notes TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS qr_scans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  passport_id TEXT NOT NULL,
  batch_id TEXT NOT NULL,
  scanned_by TEXT NOT NULL,
  scan_type TEXT NOT NULL,
  scanned_at TEXT,
  latitude REAL,
  longitude REAL,
  verification_result TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY,
  dispatch_id TEXT NOT NULL,
  origin_name TEXT NOT NULL,
  origin_lat REAL NOT NULL,
  origin_lng REAL NOT NULL,
  destination_name TEXT NOT NULL,
  destination_lat REAL NOT NULL,
  destination_lng REAL NOT NULL,
  total_distance_km REAL NOT NULL,
  total_duration_minutes INTEGER NOT NULL,
  waypoints TEXT,
  status TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS ivr_call_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  call_sid TEXT,
  caller_phone TEXT,
  location_text TEXT,
  food_description TEXT,
  estimated_meals INTEGER,
  batch_id TEXT,
  status TEXT,
  language TEXT,
  created_at TEXT
);
`;

const JSON_COLS = new Set(["extraction_metadata", "metadata_json", "waypoints"]);
const BOOL_COLS = new Set([
  "verified",
  "vegetarian",
  "vegetarian_only",
  "pickup_available",
  "has_vehicle",
  "cold_storage",
  "is_active",
  "is_available",
  "has_insulated_box",
  "is_veg",
  "is_consumed",
  "is_valid",
  "is_safe_zone",
  "is_simulated",
  "is_read",
]);

function pgTs(d: Date): string {
  return d.toISOString().slice(0, 19);
}

function offMin(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60_000);
}

function normParam(v: any): any {
  if (v === undefined || v === null) return null;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v instanceof Date) return pgTs(v);
  if (typeof v === "object") return JSON.stringify(v);
  return v;
}

function pgToSqliteSqlAndParams(sql: string, params: any[]): { sql: string; params: any[] } {
  let out = sql
    .replace(/::(int|integer|bigint|float|numeric|real|text|varchar|boolean|json|jsonb)/gi, "")
    .replace(/\bILIKE\b/gi, "LIKE")
    .replace(/\bNOW\(\)/gi, "strftime('%Y-%m-%dT%H:%M:%S', 'now')")
    .replace(
      /EXTRACT\s*\(\s*EPOCH\s+FROM\s*\(\s*([a-zA-Z0-9_.]+)\s*-\s*([a-zA-Z0-9_.]+)\s*\)\s*\)/gi,
      "((julianday($1) - julianday($2)) * 86400.0)"
    );

  // If query uses = ANY($N) with an array param, expand to positional ? placeholders
  if (/=\s*ANY\s*\(\s*\$\d+\s*\)/i.test(out)) {
    const newParams: any[] = [];
    out = out.replace(/=\s*ANY\s*\(\s*\$(\d+)\s*\)/gi, (_m, idxStr) => {
      const val = params[Number(idxStr) - 1];
      if (Array.isArray(val)) {
        if (val.length === 0) return "IN (NULL)";
        const qs = val.map((item) => {
          newParams.push(normParam(item));
          return "?";
        });
        return `IN (${qs.join(",")})`;
      }
      newParams.push(normParam(val));
      return "= ?";
    });
    // Replace any remaining $N with positional ?
    out = out.replace(/\$(\d+)/g, (_m, idxStr) => {
      newParams.push(normParam(params[Number(idxStr) - 1]));
      return "?";
    });
    return { sql: out, params: newParams };
  }

  out = out.replace(/\$(\d+)/g, "?$1");
  return { sql: out, params: params.map(normParam) };
}

function normalizeRow(row: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(row)) {
    if (v !== null && v !== undefined && JSON_COLS.has(k) && typeof v === "string") {
      try {
        out[k] = JSON.parse(v);
      } catch {
        out[k] = v;
      }
    } else if (v !== null && v !== undefined && BOOL_COLS.has(k) && typeof v === "number") {
      out[k] = v !== 0;
    } else {
      out[k] = v;
    }
  }
  return out;
}

let dbPromise: Promise<any> | null = null;

function insertRows(db: any, table: string, rows: any[], allowedCols?: string[]) {
  if (!rows.length) return;
  const cols = allowedCols || Object.keys(rows[0]);
  const placeholders = cols.map(() => "?").join(",");
  const stmt = db.prepare(`INSERT OR IGNORE INTO ${table} (${cols.map((c) => `"${c}"`).join(",")}) VALUES (${placeholders})`);
  for (const r of rows) {
    stmt.run(cols.map((c) => normParam(r[c])));
  }
  stmt.free();
}

function seedSqlite(db: any) {
  const now = new Date();
  const nowStr = pgTs(now);

  insertRows(db, "indian_states", SEED_STATES.map((s) => ({ ...s, created_at: nowStr })));
  insertRows(db, "organizations", SEED_ORGS.map((o) => ({ ...o, created_at: nowStr })));
  insertRows(db, "users", SEED_USERS.map((u) => ({ ...u, created_at: nowStr })));
  insertRows(db, "indian_cities", SEED_CITIES.map((c) => ({ ...c, created_at: nowStr })));

  insertRows(
    db,
    "events",
    SEED_EVENTS.map((e) => ({
      id: e.id,
      donor_id: e.donor_id,
      venue_id: e.venue_id ?? null,
      event_name: e.event_name,
      event_type: e.event_type,
      expected_guests: e.expected_guests,
      actual_guests: e.actual_guests,
      start_time: pgTs(offMin(now, e.start_off_min)),
      expected_end_time: pgTs(offMin(now, e.end_off_min)),
      menu_description: e.menu_description,
      food_prepared_meals: e.food_prepared_meals,
      status: e.status,
      created_at: nowStr,
    }))
  );

  insertRows(db, "receiver_demands", SEED_DEMANDS.map((d) => ({ ...d, updated_at: nowStr })));
  insertRows(db, "volunteers", SEED_VOLUNTEERS);
  insertRows(db, "vehicles", SEED_VEHICLES);

  insertRows(
    db,
    "food_batches",
    SEED_BATCHES.map((b) => ({
      id: b.id,
      event_id: b.event_id ?? null,
      donor_id: b.donor_id,
      food_name: b.food_name,
      food_category: b.food_category,
      vegetarian: b.vegetarian,
      estimated_meals: b.estimated_meals,
      actual_meals: b.actual_meals,
      prepared_at: pgTs(offMin(now, b.p_off)),
      reported_at: pgTs(offMin(now, b.r_off)),
      ready_at: pgTs(offMin(now, b.ready_off)),
      rescue_deadline: pgTs(offMin(now, b.d_off)),
      status: b.status,
      urgency: b.urgency,
      qr_token: b.qr_token,
      confidence_score: b.confidence_score,
      source_channel: b.source_channel,
      input_text: b.input_text ?? null,
      extraction_metadata: b.extraction_metadata ?? null,
      safety_status: b.safety_status,
      safety_notes: b.safety_notes,
      created_at: nowStr,
      updated_at: nowStr,
    }))
  );

  insertRows(db, "food_items", SEED_FOOD_ITEMS);

  const batchById = new Map(SEED_BATCHES.map((b: any) => [b.id, b]));
  const passportRows: any[] = [];
  const tempRows: any[] = [];
  const curve: [number, number][] = [
    [-60, 68.4],
    [-45, 65.1],
    [-30, 62.3],
    [-15, 59.6],
    [-2, 57.2],
  ];

  for (const p of SEED_PASSPORTS) {
    const b = batchById.get(p.batch_id);
    if (!b) continue;
    const qrPayload = {
      platform: "Aapka Aahar",
      batch_id: b.id,
      token: p.token,
      food_name: b.food_name,
      estimated_meals: b.estimated_meals,
      vegetarian: Boolean(b.vegetarian),
      reported_at: pgTs(offMin(now, b.r_off)),
      safety_status: b.safety_status,
      verification_url: `/api/food-passport/${p.token}`,
    };
    passportRows.push({
      id: `FP-${b.id.slice(-5)}`,
      batch_id: b.id,
      token: p.token,
      qr_data: JSON.stringify(qrPayload),
      created_at: nowStr,
      pickup_verified_at: null,
      delivery_verified_at: null,
      is_consumed: 0,
      is_valid: 1,
    });
    for (const [offMinV, temp] of curve) {
      tempRows.push({
        batch_id: p.batch_id,
        device_id: `IOT-SENS-${p.batch_id.slice(-4)}`,
        sensor_type: "DS18B20_DIGITAL",
        temperature_celsius: temp,
        is_safe_zone: temp >= 60.0 ? 1 : 0,
        timestamp: pgTs(offMin(now, offMinV)),
        is_simulated: 1,
      });
    }
  }

  insertRows(db, "food_passports", passportRows);
  insertRows(db, "temperature_records", tempRows);
}

export async function getSqliteDb(): Promise<any> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const SQL = await initSqlJs();
      const db = new SQL.Database();
      db.run(SCHEMA_SQL);
      seedSqlite(db);
      return db;
    })();
  }
  return dbPromise;
}

export async function sqliteQuery<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (/setval\s*\(/i.test(sql)) return [];
  const db = await getSqliteDb();
  const { sql: translated, params: bound } = pgToSqliteSqlAndParams(sql, params);
  const stmt = db.prepare(translated);
  try {
    if (bound.length > 0) {
      stmt.bind(bound);
    }
    const rows: any[] = [];
    while (stmt.step()) {
      rows.push(normalizeRow(stmt.getAsObject()));
    }
    return rows as T[];
  } finally {
    stmt.free();
  }
}

export async function sqliteExec(sql: string, params: any[] = []): Promise<number> {
  if (/setval\s*\(/i.test(sql)) return 0;
  const db = await getSqliteDb();
  const { sql: translated, params: bound } = pgToSqliteSqlAndParams(sql, params);
  db.run(translated, bound);
  return db.getRowsModified();
}
