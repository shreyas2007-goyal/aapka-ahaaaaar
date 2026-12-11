import { round } from "./util";

const MOCK_EQUIPMENT = [
  {
    machine_id: "EQ-CHILL-01",
    machine_name: "Commercial Blast Chiller #1",
    line_name: "Ready-To-Eat (RTE) Line A",
    status: "OPERATIONAL",
    uptime_percentage: 98.4,
    current_temp_c: 3.2,
    power_draw_kwh: 4.8,
    last_service: "2026-08-20",
    spoilage_risk_alert: null,
  },
  {
    machine_id: "EQ-CHILL-02",
    machine_name: "Cold Storage Walk-In Unit B",
    line_name: "Raw Dairy & Gravy Buffer",
    status: "WARNING",
    uptime_percentage: 91.2,
    current_temp_c: 7.8,
    power_draw_kwh: 6.9,
    last_service: "2026-07-15",
    spoilage_risk_alert: "Door gasket seal leak detected. Internal temp rising (+2.1°C/hr). Risk to 240kg dairy base.",
  },
  {
    machine_id: "EQ-OVEN-01",
    machine_name: "Continuous Rotary Convection Oven",
    line_name: "Bakery & Flatbread Unit",
    status: "OPERATIONAL",
    uptime_percentage: 99.1,
    current_temp_c: 195.0,
    power_draw_kwh: 14.2,
    last_service: "2026-08-05",
    spoilage_risk_alert: null,
  },
  {
    machine_id: "EQ-PKG-01",
    machine_name: "Modified Atmosphere Packaging (MAP) Station",
    line_name: "Institutional Meal Trays",
    status: "DOWNTIME",
    uptime_percentage: 82.0,
    current_temp_c: null,
    power_draw_kwh: 0.4,
    last_service: "2026-08-12",
    spoilage_risk_alert: "Vacuum pump jam: 35 minutes offline. 180 hot trays buffering without sealing.",
  },
];

const MOCK_BATCHES: any[] = [
  {
    batch_id: "BATCH-FPU-801",
    product_name: "Institutional Dal Fry Concentrate",
    raw_material_input_kg: 450.0,
    finished_output_kg: 418.0,
    yield_percentage: 92.89,
    material_loss_kg: 32.0,
    material_loss_percentage: 7.11,
    status: "OPTIMAL",
    timestamp: "2026-09-08 14:30",
  },
  {
    batch_id: "BATCH-FPU-802",
    product_name: "Cooked Paneer Makhani Base",
    raw_material_input_kg: 320.0,
    finished_output_kg: 272.0,
    yield_percentage: 85.0,
    material_loss_kg: 48.0,
    material_loss_percentage: 15.0,
    status: "HIGH_LOSS",
    timestamp: "2026-09-08 16:15",
  },
  {
    batch_id: "BATCH-FPU-803",
    product_name: "Steamed Sona Masoori Rice (Institutional)",
    raw_material_input_kg: 500.0,
    finished_output_kg: 485.0,
    yield_percentage: 97.0,
    material_loss_kg: 15.0,
    material_loss_percentage: 3.0,
    status: "OPTIMAL",
    timestamp: "2026-09-08 18:45",
  },
];

export function getFpuDashboard() {
  const totalRaw = MOCK_BATCHES.reduce((s, b) => s + b.raw_material_input_kg, 0);
  const totalFinished = MOCK_BATCHES.reduce((s, b) => s + b.finished_output_kg, 0);
  const totalLoss = MOCK_BATCHES.reduce((s, b) => s + b.material_loss_kg, 0);
  const overallYield = totalRaw > 0 ? round((totalFinished / totalRaw) * 100.0, 2) : 91.5;

  const downtimes = MOCK_EQUIPMENT.filter((eq) => eq.status === "DOWNTIME" || eq.status === "WARNING").length;

  const anomalies = [
    {
      sensor_id: "PWR-COLD-B",
      location: "Cold Storage Unit B Compressor",
      expected_kwh: 4.2,
      actual_kwh: 6.9,
      variance_percentage: 64.29,
      anomaly_severity: "CRITICAL",
      cause_inference: "Compressor continuous duty cycle exceeding thermal set-point. Door gasket leaking or icing on evaporator coils.",
    },
    {
      sensor_id: "PWR-OVEN-01",
      location: "Convection Oven Zone 2",
      expected_kwh: 14.0,
      actual_kwh: 14.2,
      variance_percentage: 1.43,
      anomaly_severity: "NORMAL",
      cause_inference: "Operating within calibrated thermal envelope.",
    },
  ];

  return {
    overall_yield_efficiency: overallYield,
    total_raw_processed_today_kg: round(totalRaw, 1),
    total_finished_yield_today_kg: round(totalFinished, 1),
    total_waste_loss_today_kg: round(totalLoss, 1),
    active_lines_count: 4,
    active_downtime_alerts: downtimes,
    overproduction_alert_count: 1,
    equipment_statuses: MOCK_EQUIPMENT,
    recent_batch_yields: MOCK_BATCHES,
    energy_anomalies: anomalies,
  };
}

export function logFpuBatch(
  productName: string,
  rawMaterialInputKg: number,
  finishedOutputKg: number
) {
  const lossKg = Math.max(0.0, rawMaterialInputKg - finishedOutputKg);
  const lossPct = rawMaterialInputKg > 0 ? round((lossKg / rawMaterialInputKg) * 100.0, 2) : 0.0;
  const yieldPct = rawMaterialInputKg > 0 ? round((finishedOutputKg / rawMaterialInputKg) * 100.0, 2) : 0.0;

  let status: string;
  if (lossPct <= 5.0) status = "OPTIMAL";
  else if (lossPct <= 10.0) status = "ACCEPTABLE";
  else if (lossPct <= 18.0) status = "HIGH_LOSS";
  else status = "CRITICAL_TRIM";

  const d = new Date();
  const timestamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

  const newRecord = {
    batch_id: `BATCH-FPU-${MOCK_BATCHES.length + 801}`,
    product_name: productName,
    raw_material_input_kg: rawMaterialInputKg,
    finished_output_kg: finishedOutputKg,
    yield_percentage: yieldPct,
    material_loss_kg: round(lossKg, 2),
    material_loss_percentage: lossPct,
    status,
    timestamp,
  };
  MOCK_BATCHES.unshift(newRecord);
  return newRecord;
}
