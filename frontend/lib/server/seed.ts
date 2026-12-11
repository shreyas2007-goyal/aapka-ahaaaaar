import { exec, q, nowUtc, plusMinutes } from "./db";

// Port of backend/app/seed.py seed_database(reset=True). The dataset is an
// exact deterministic snapshot of the Python-seeded database (see seed_data.ts);
// absolute timestamps are re-derived from offsets at reset time, exactly like
// the Python seeder re-computes them relative to "now" on every run.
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

function offMin(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60_000);
}

function pgTs(d: Date): string {
  return d.toISOString().slice(0, 19);
}

async function bulkInsert(table: string, rows: any[], extra: (r: any) => Record<string, any> = () => ({})) {
  if (rows.length === 0) return;
  const baseKeys = Object.keys(rows[0]);
  const chunkSize = 50;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const params: any[] = [];
    const tuples = chunk.map((r) => {
      const merged = { ...r, ...extra(r) };
      const keys = Array.from(new Set([...baseKeys, ...Object.keys(extra(r))]));
      return "(" + keys.map((k) => `$${params.push(merged[k] ?? null)}`).join(",") + ")";
    });
    const allKeys = Array.from(new Set([...baseKeys, ...Object.keys(extra(chunk[0]))]));
    await exec(
      `INSERT INTO ${table} (${allKeys.map((k) => `"${k}"`).join(",")}) VALUES ${tuples.join(",")}`,
      params
    );
  }
}

export async function seedDatabaseReset(): Promise<void> {
  // Python deletes in this order; qr_scans is included because Postgres
  // enforces the FK that SQLite ignored.
  const deleteOrder = [
    "qr_scans",
    "audit_logs",
    "notifications",
    "temperature_records",
    "routes",
    "dispatches",
    "allocations",
    "matches",
    "food_passports",
    "food_items",
    "food_batches",
    "events",
    "venues",
    "vehicles",
    "volunteers",
    "receiver_demands",
    "users",
    "organizations",
    "indian_cities",
    "indian_states",
  ];
  for (const t of deleteOrder) {
    await exec(`DELETE FROM ${t}`);
  }

  const now = new Date();
  const nowStr = pgTs(now);

  await bulkInsert("indian_states", SEED_STATES.map((s) => ({ ...s, created_at: nowStr })));
  await bulkInsert("organizations", SEED_ORGS.map((o) => ({ ...o, created_at: nowStr })));
  await bulkInsert("users", SEED_USERS.map((u) => ({ ...u, created_at: nowStr })));
  await bulkInsert("indian_cities", SEED_CITIES.map((c) => ({ ...c, created_at: nowStr })));
  await bulkInsert(
    "events",
    SEED_EVENTS.map((e) => ({
      ...e,
      start_time: pgTs(offMin(now, e.start_off_min)),
      expected_end_time: pgTs(offMin(now, e.end_off_min)),
      created_at: nowStr,
    }))
  );
  await bulkInsert("receiver_demands", SEED_DEMANDS.map((d) => ({ ...d, updated_at: nowStr })));
  await bulkInsert("volunteers", SEED_VOLUNTEERS);
  await bulkInsert("vehicles", SEED_VEHICLES);
  await bulkInsert(
    "food_batches",
    SEED_BATCHES.map((b) => ({
      ...b,
      prepared_at: pgTs(offMin(now, b.p_off)),
      reported_at: pgTs(offMin(now, b.r_off)),
      ready_at: pgTs(offMin(now, b.ready_off)),
      rescue_deadline: pgTs(offMin(now, b.d_off)),
      created_at: nowStr,
      updated_at: nowStr,
    }))
  );
  await bulkInsert("food_items", SEED_FOOD_ITEMS);

  // Food passports for the seeded batches (51), identical token scheme.
  const batchById = new Map(SEED_BATCHES.map((b: any) => [b.id, b]));
  for (const p of SEED_PASSPORTS) {
    const b = batchById.get(p.batch_id);
    if (!b) continue;
    const qrPayload = {
      platform: "Aapka Aahar",
      batch_id: b.id,
      token: p.token,
      food_name: b.food_name,
      estimated_meals: b.estimated_meals,
      vegetarian: b.vegetarian,
      reported_at: pgTs(offMin(now, b.r_off)),
      safety_status: b.safety_status,
      verification_url: `/api/food-passport/${p.token}`,
    };
    await exec(
      `INSERT INTO food_passports (id, batch_id, token, qr_data, created_at, is_valid, is_consumed)
       VALUES ($1,$2,$3,$4,$5,true,false)
       ON CONFLICT (id) DO NOTHING`,
      [`FP-${b.id.slice(-5)}`, b.id, p.token, JSON.stringify(qrPayload), nowStr]
    );
    await exec(`UPDATE food_batches SET qr_token = $1 WHERE id = $2`, [p.token, b.id]);
  }

  // 5-point IoT cooling curve per passported batch.
  const curve: [number, number][] = [
    [-60, 68.4],
    [-45, 65.1],
    [-30, 62.3],
    [-15, 59.6],
    [-2, 57.2],
  ];
  for (const p of SEED_PASSPORTS) {
    for (const [offMinV, temp] of curve) {
      await exec(
        `INSERT INTO temperature_records (batch_id, device_id, sensor_type, temperature_celsius, is_safe_zone, timestamp, is_simulated)
         VALUES ($1,$2,'DS18B20_DIGITAL',$3,$4,$5,true)`,
        [p.batch_id, `IOT-SENS-${p.batch_id.slice(-4)}`, temp, temp >= 60.0, pgTs(offMin(now, offMinV))]
      );
    }
  }

  // Reset serial sequences touched by the delete/reinsert cycle.
  for (const [table, col] of [
    ["qr_scans", "id"],
    ["audit_logs", "id"],
    ["notifications", "id"],
    ["temperature_records", "id"],
    ["food_items", "id"],
  ] as const) {
    await exec(
      `SELECT setval(pg_get_serial_sequence('${table}','${col}'), COALESCE((SELECT MAX(${col}) FROM ${table}), 0) + 1, false)`
    );
  }
}
