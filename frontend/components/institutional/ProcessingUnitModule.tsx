"use client";

import React, { useState } from "react";
import { useLanguage } from "../../lib/i18n";
import {
  Factory,
  Zap,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  BarChart2,
  RotateCcw,
  Sliders,
  ShieldCheck,
} from "lucide-react";

interface ProcessingLine {
  id: string;
  name: string;
  rawInputKg: number;
  finishedOutputKg: number;
  byproductKg: number;
  yieldPct: number;
  targetYieldPct: number;
  status: "OPTIMAL" | "ATTENTION_REQUIRED";
}

interface EquipmentItem {
  id: string;
  name: string;
  type: string;
  status: "RUNNING" | "ANOMALY_WARNING" | "MAINTENANCE" | "IDLE";
  powerKw: number;
  dailyEnergyKwh: number;
  runtimeHours: number;
  downtimeMins: number;
  anomalyNote?: string;
}

export const ProcessingUnitModule: React.FC = () => {
  const { language } = useLanguage();
  const hi = language === "hi";
  const [activeTab, setActiveTab] = useState<"YIELD" | "EQUIPMENT" | "ENERGY">("YIELD");

  const lines: ProcessingLine[] = [
    {
      id: "LINE-01",
      name: "Line A: Grain Milling & Atta Sifting",
      rawInputKg: 500,
      finishedOutputKg: 462,
      byproductKg: 38, // Bran / husk diverted to cattle feed
      yieldPct: 92.4,
      targetYieldPct: 92.0,
      status: "OPTIMAL",
    },
    {
      id: "LINE-02",
      name: "Line B: Retort Pouching & Ready-to-Eat (RTE)",
      rawInputKg: 320,
      finishedOutputKg: 301,
      byproductKg: 19, // Trimmings
      yieldPct: 94.1,
      targetYieldPct: 95.0,
      status: "ATTENTION_REQUIRED",
    },
    {
      id: "LINE-03",
      name: "Line C: Vegetable Dehydration & Processing",
      rawInputKg: 200,
      finishedOutputKg: 184,
      byproductKg: 16,
      yieldPct: 92.0,
      targetYieldPct: 90.0,
      status: "OPTIMAL",
    },
  ];

  const equipment: EquipmentItem[] = [
    {
      id: "EQ-01",
      name: "Cryogenic Blast Chiller #01",
      type: "Refrigeration",
      status: "RUNNING",
      powerKw: 4.8,
      dailyEnergyKwh: 38.4,
      runtimeHours: 8.0,
      downtimeMins: 0,
    },
    {
      id: "EQ-02",
      name: "Walk-in Cold Storage Bay #02",
      type: "Refrigeration",
      status: "ANOMALY_WARNING",
      powerKw: 6.2,
      dailyEnergyKwh: 49.6,
      runtimeHours: 8.0,
      downtimeMins: 0,
      anomalyNote: "Compressor cycling 6x/hr (Baseline 2x/hr) — Potential door gasket seal breach",
    },
    {
      id: "EQ-03",
      name: "Commercial Convection Oven (500L)",
      type: "Thermal Cooking",
      status: "RUNNING",
      powerKw: 11.5,
      dailyEnergyKwh: 57.5,
      runtimeHours: 5.0,
      downtimeMins: 15,
    },
    {
      id: "EQ-04",
      name: "Modified Atmosphere Packaging (MAP) Station",
      type: "Packaging",
      status: "RUNNING",
      powerKw: 2.2,
      dailyEnergyKwh: 13.2,
      runtimeHours: 6.0,
      downtimeMins: 0,
    },
    {
      id: "EQ-05",
      name: "Industrial Spiral Kneader & Dough Mixer",
      type: "Mechanical",
      status: "MAINTENANCE",
      powerKw: 0.0,
      dailyEnergyKwh: 12.0,
      runtimeHours: 3.5,
      downtimeMins: 45,
      anomalyNote: "Scheduled preventative bearing lubrication and hygiene sanitization",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                {hi ? "मॉड्यूल: खाद्य प्रसंस्करण इकाई (FPU) संचालन" : "MODULE: FOOD PROCESSING UNIT (FPU) OPERATIONS"}
              </span>
              <span className="text-xs text-slate-500 font-mono">SCADA & IOT TELEMETRY INTERFACE</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {hi ? "प्रसंस्करण दक्षता, उपकरण डाउनटाइम एवं उप-मीटर ऊर्जा" : "Processing Yield, Equipment Downtime & Sub-Metered Energy"}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              {hi
                ? "उत्पादन लाइन दक्षता की निगरानी करें, मोटर/कंप्रेसर कंपन विसंगतियों का पता लगाएं और ऊर्जा ट्रैक करें।"
                : "Monitor production line mass-yield efficiency, detect motor/compressor vibration anomalies, and track sub-metered energy."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("YIELD")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "YIELD" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {hi ? "लाइन उत्पादन दक्षता" : "Line Yield Efficiency"}
            </button>
            <button
              onClick={() => setActiveTab("EQUIPMENT")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "EQUIPMENT" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {hi ? "उपकरण एवं डाउनटाइम" : "Equipment & Downtime"}
            </button>
            <button
              onClick={() => setActiveTab("ENERGY")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "ENERGY" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {hi ? "उप-मीटर ऊर्जा (kWh)" : "Sub-Metered Energy (kWh)"}
            </button>
          </div>
        </div>
      </div>

      {/* Top 3 Metric Strip for FPU */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
            <span>Overall Facility Yield</span>
            <Factory className="w-4 h-4 text-blue-800" />
          </div>
          <div className="text-2xl font-bold text-slate-900">93.1%</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">
            ✓ Exceeds 92.0% benchmark target
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
            <span>Byproducts Upcycled</span>
            <Layers className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">73.0 <span className="text-xs font-normal text-slate-500">kg</span></div>
          <div className="text-[11px] text-slate-600 mt-1">
            100% diverted to animal feed & compost
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
            <span>Equipment Availability (OEE)</span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">97.4%</div>
          <div className="text-[11px] text-slate-600 mt-1">
            45 mins planned maintenance today
          </div>
        </div>
      </div>

      {/* Tab 1: Line Yield Efficiency Table */}
      {activeTab === "YIELD" && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Production Line Mass Balance & Extraction Yield
              </h2>
              <p className="text-xs text-slate-500">Raw material infeed vs finished packaged goods vs recoverable byproducts</p>
            </div>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-800">
              Shift-01 & Shift-02 Audited
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                  <th className="py-2.5 px-3">Production Line</th>
                  <th className="py-2.5 px-3 text-right">Raw Input</th>
                  <th className="py-2.5 px-3 text-right">Finished Output</th>
                  <th className="py-2.5 px-3 text-right">Byproduct Diverted</th>
                  <th className="py-2.5 px-3 text-right">Net Yield %</th>
                  <th className="py-2.5 px-3 text-right">Target Yield</th>
                  <th className="py-2.5 px-3 text-center">Operational Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{l.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{l.id}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700">{l.rawInputKg} kg</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">{l.finishedOutputKg} kg</td>
                    <td className="py-3 px-3 text-right font-mono text-amber-800">{l.byproductKg} kg</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-blue-900 text-sm">{l.yieldPct}%</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-500">{l.targetYieldPct}%</td>
                    <td className="py-3 px-3 text-center">
                      {l.status === "OPTIMAL" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          OPTIMAL
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          <AlertTriangle className="w-3 h-3" />
                          ATTENTION REQUIRED
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Equipment Status & Downtime Table */}
      {activeTab === "EQUIPMENT" && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Critical Unit Machinery & Downtime Telemetry
              </h2>
              <p className="text-xs text-slate-500">Real-time status, motor power draw, and predictive anomaly warnings</p>
            </div>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-800">
              5 Connected Machines
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                  <th className="py-2.5 px-3">Equipment Asset</th>
                  <th className="py-2.5 px-3">Classification</th>
                  <th className="py-2.5 px-3 text-center">Operating Status</th>
                  <th className="py-2.5 px-3 text-right">Power Draw</th>
                  <th className="py-2.5 px-3 text-right">Runtime</th>
                  <th className="py-2.5 px-3 text-right">Downtime</th>
                  <th className="py-2.5 px-3">Diagnostic Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {equipment.map((eq) => (
                  <tr key={eq.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{eq.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{eq.id}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{eq.type}</td>
                    <td className="py-3 px-3 text-center">
                      {eq.status === "RUNNING" && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          RUNNING
                        </span>
                      )}
                      {eq.status === "ANOMALY_WARNING" && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          ANOMALY WARNING
                        </span>
                      )}
                      {eq.status === "MAINTENANCE" && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                          MAINTENANCE
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-medium text-slate-800">{eq.powerKw} kW</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700">{eq.runtimeHours} hrs</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700">{eq.downtimeMins} mins</td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs">
                      {eq.anomalyNote || "All operating vibration and thermography within normal parameters."}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Sub-Metered Energy (kWh) */}
      {activeTab === "ENERGY" && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Sub-Metered Electrical Load & Unit Cost Telemetry
              </h2>
              <p className="text-xs text-slate-500">Hourly energy monitoring to prevent thermal runaway and excess utility expense</p>
            </div>
            <span className="text-xs font-mono font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
              Total Today: 170.7 kWh (~₹1,365.60 @ ₹8/kWh)
            </span>
          </div>

          <div className="space-y-3">
            {equipment.map((eq) => {
              const pct = Math.min(100, Math.round((eq.dailyEnergyKwh / 60) * 100));
              return (
                <div key={eq.id} className="p-3 rounded border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="sm:w-1/3">
                    <div className="font-semibold text-slate-900">{eq.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono">Continuous Power Draw: {eq.powerKw} kW</div>
                  </div>
                  <div className="sm:w-1/3">
                    <div className="flex justify-between text-slate-700 mb-1">
                      <span>Consumed Today:</span>
                      <span className="font-mono font-bold">{eq.dailyEnergyKwh} kWh</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-amber-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="sm:w-1/4 text-right">
                    <div className="font-mono font-bold text-slate-900">₹{(eq.dailyEnergyKwh * 8).toFixed(2)}</div>
                    <div className="text-[10px] text-slate-500">Electricity tariff allocation</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
