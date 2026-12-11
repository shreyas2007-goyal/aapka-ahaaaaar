import { q, one, exec, nowUtc, plusMinutes } from "./db";
import { round } from "./util";

// Port of backend/app/iot/simulator.py

const HOT_HOLDING_THRESHOLD_C = 60.0;
const COLD_HOLDING_THRESHOLD_C = 5.0;

export function evaluateSafetyZone(tempC: number): boolean {
  return tempC >= HOT_HOLDING_THRESHOLD_C || tempC <= COLD_HOLDING_THRESHOLD_C;
}

export function getStatusLabel(tempC: number): string {
  if (tempC >= HOT_HOLDING_THRESHOLD_C) return "HOT_HOLDING_SAFE (>60°C)";
  if (tempC <= COLD_HOLDING_THRESHOLD_C) return "COLD_CHAIN_SAFE (<5°C)";
  return "TEMPERATURE_DANGER_ZONE (5°C - 60°C) — URGENCY INCREASED";
}

// Generates the 5-point cooling curve if the batch has no readings yet.
export async function seedSimulatedReadings(batchId: string): Promise<void> {
  const existing = await one(`SELECT count(*)::int AS n FROM temperature_records WHERE batch_id = $1`, [batchId]);
  if ((existing?.n ?? 0) > 0) return;

  const now = new Date();
  const curve: [number, number][] = [
    [-60, 68.4],
    [-45, 65.1],
    [-30, 62.3],
    [-15, 59.6],
    [-2, 57.2],
  ];
  for (const [offMin, temp] of curve) {
    await exec(
      `INSERT INTO temperature_records (batch_id, device_id, sensor_type, temperature_celsius, is_safe_zone, timestamp, is_simulated)
       VALUES ($1,$2,'DS18B20_DIGITAL',$3,$4,$5,true)`,
      [batchId, `IOT-SENS-${batchId.slice(-4)}`, temp, temp >= HOT_HOLDING_THRESHOLD_C, plusMinutes(now, offMin)]
    );
  }
}

// Port of IoTTemperatureEngine.record_reading
export async function recordReading(batchId: string, deviceId: string, temperatureCelsius: number): Promise<any> {
  const isSafe = evaluateSafetyZone(temperatureCelsius);
  const ts = nowUtc();
  const row = await one(
    `INSERT INTO temperature_records (batch_id, device_id, sensor_type, temperature_celsius, is_safe_zone, timestamp, is_simulated)
     VALUES ($1,$2,'DS18B20_PROBE',$3,$4,$5,true) RETURNING *`,
    [batchId, deviceId || "IOT-AA-01", temperatureCelsius, isSafe, ts]
  );

  const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batchId]);
  if (batch && temperatureCelsius < 58.0) {
    await exec(`UPDATE food_batches SET urgency='CRITICAL', safety_status='REQUIRES_REVIEW', safety_notes=$1 WHERE id=$2`, [
      `Notice: Temperature dropped to ${temperatureCelsius}°C. Prioritize dispatch immediately.`,
      batchId,
    ]);
  }
  return row;
}

// Port of IoTTemperatureEngine.get_batch_telemetry
export async function getBatchTelemetry(batchId: string): Promise<any[]> {
  const cnt = await one(`SELECT count(*)::int AS n FROM temperature_records WHERE batch_id = $1`, [batchId]);
  if ((cnt?.n ?? 0) === 0) {
    await seedSimulatedReadings(batchId);
  }
  const records = await q(`SELECT * FROM temperature_records WHERE batch_id = $1 ORDER BY timestamp ASC`, [batchId]);
  return records.map((r: any) => ({
    id: r.id,
    batch_id: r.batch_id,
    device_id: r.device_id,
    temperature_celsius: r.temperature_celsius,
    is_safe_zone: r.is_safe_zone,
    timestamp: r.timestamp,
    status_label: getStatusLabel(r.temperature_celsius),
    is_simulated: true,
  }));
}

const FALLBACK_DEVICES = [
  {
    device_id: "IOT-AA-001",
    hardware_model: "Smart IoT Node + DS18B20 + HX711 Load Cell",
    venue_name: "Grand Crystal Banquet (South Delhi)",
    venue_id: "ven-01",
    organization_name: "Grand Crystal Banquet & Convention",
    city: "New Delhi",
    state: "Delhi",
    status: "ONLINE",
    temperature_celsius: 58.4,
    measured_weight_kg: 8.4,
    equivalent_meals: 52,
    battery_level_pct: 98,
    power_source: "AC Mains (UPS Backup)",
    wifi_rssi_dbm: -58,
    sensor_health: "OPTIMAL",
    monitored_batch_id: "AA-2026-00081",
    last_sync: "1 min ago",
    telemetry_source: "Demo Sensor (Simulated)",
    is_simulated: true,
    active_alerts: ["TEMPERATURE_DROPPING_WARNING: 58.4°C is below 60°C hot-holding limit"],
  },
];

// Port of IoTTemperatureEngine.get_all_devices
export async function getAllDevices(): Promise<any[]> {
  const batches = await q(`SELECT * FROM food_batches`);
  if (batches.length === 0) return FALLBACK_DEVICES;

  const devices: any[] = [];
  let idx = 0;
  for (const b of batches) {
    idx += 1;
    await seedSimulatedReadings(b.id);
    const latestRec = await one(
      `SELECT * FROM temperature_records WHERE batch_id = $1 ORDER BY timestamp DESC LIMIT 1`,
      [b.id]
    );

    const temp = latestRec ? latestRec.temperature_celsius : 62.4;
    const donor = await one(`SELECT * FROM organizations WHERE id = $1`, [b.donor_id]);

    const isUttarakhand = Boolean(donor && donor.state && donor.state.includes("Uttarakhand")) || b.id.includes("UK");
    const prefix = isUttarakhand ? "IOT-UK" : "IOT-DL";
    const deviceId = `${prefix}-${b.id.replace("AA-2026-", "").slice(0, 6)}`;

    const weightKg = round(b.estimated_meals * 0.28, 1);
    const alerts: string[] = [];
    if (temp < HOT_HOLDING_THRESHOLD_C) {
      alerts.push(`TEMPERATURE_DROPPING_WARNING: ${temp}°C is below FSSAI 60°C hot-holding limit`);
    }

    devices.push({
      device_id: deviceId,
      hardware_model: "Smart IoT Node + DS18B20 Waterproof Probe + HX711 Load Cell",
      venue_name: donor ? donor.name : "Banquet Partner Venue",
      venue_id: donor ? donor.id : `ven-${String(idx).padStart(2, "0")}`,
      organization_name: donor ? donor.name : "Banquet & Hospitality Partner",
      city: donor ? donor.city : isUttarakhand ? "Haldwani" : "New Delhi",
      state: donor ? donor.state : isUttarakhand ? "Uttarakhand" : "Delhi",
      address: donor ? donor.address : "",
      status: "ONLINE",
      temperature_celsius: temp,
      measured_weight_kg: weightKg,
      equivalent_meals: b.estimated_meals,
      food_name: b.food_name,
      battery_level_pct: 94 + (idx % 6),
      power_source: isUttarakhand ? "LiFePO4 Solar / Battery (Mountain Station)" : "AC Mains (UPS Backup)",
      wifi_rssi_dbm: -52 - (idx % 12),
      sensor_health: "OPTIMAL",
      monitored_batch_id: b.id,
      batch_status: b.status,
      last_sync: "1 min ago",
      telemetry_source: "Demo Sensor (Simulated)",
      is_simulated: true,
      active_alerts: alerts,
    });
  }
  return devices;
}
