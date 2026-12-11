"use client";

import { useLanguage } from '../../lib/i18n';
import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Utensils,
  Leaf,
  Scale,
  Zap,
  Building2,
  ArrowUpRight,
  ArrowDownRight,
  FileSpreadsheet,
  RefreshCw,
  Truck,
  Flame,
} from "lucide-react";
import { fetchTopMetrics, fetchBatches } from "../../lib/api";

interface ExecutiveDashboardProps {
  onNavigateTab?: (tab: string) => void;
  userRole?: string;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  onNavigateTab,
  userRole = "ADMIN",
}) => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const [loading, setLoading] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<string>(new Date().toLocaleTimeString());
  const [selectedShift, setSelectedShift] = useState<"ALL" | "BREAKFAST" | "LUNCH" | "DINNER">("ALL");

  // Operational metrics state
  const [metrics, setMetrics] = useState({
    preparedMeals: 3550,
    preparedKg: 1420,
    consumedMeals: 3025,
    consumedKg: 1210,
    surplusMeals: 412,
    surplusKg: 165,
    prepWasteKg: 45,
    redistributedMeals: 388,
    redistributedKg: 155,
    costSavedInr: 28640,
    rawMaterialLossPct: 2.3,
    energyKwh: 184.2,
    landfillDiversionPct: 96.8,
  });

  const alerts = [
    {
      id: "alt-01",
      severity: "WARNING",
      type: "Quality Alert",
      text: "Cold Storage Bay-02 temperature at 4.4°C (Approaching 5.0°C FSSAI upper limit)",
      actionTab: "quality",
      actionText: "Inspect Holding Bay",
      time: "8 mins ago",
    },
    {
      id: "alt-02",
      severity: "INFO",
      type: "Surplus Redistribution",
      text: "Batch AA-2026-081 (45 kg Steamed Rice & Dal) staged at Bay A. Robin Hood Army ETA: 12 mins",
      actionTab: "redistribution",
      actionText: "Track Dispatch",
      time: "14 mins ago",
    },
    {
      id: "alt-03",
      severity: "CRITICAL",
      type: "Inventory Variance",
      text: "Raw Sonamasuri Rice variance +6.4% against recipe BOM in Shift-01 (Tolerance: ±3.0%)",
      actionTab: "inventory",
      actionText: "Reconcile Log",
      time: "32 mins ago",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner with Kitchen Operational Context */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                FACILITY STATUS: OPERATIONAL
              </span>
              <span className="text-xs text-slate-500 font-mono">FSSAI REG: 10022011000843</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Institutional Food Operations & Surplus Management Command
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Real-time balance of meal production, consumption audit, surplus recovery, and environmental safety.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-center">
            <div className="text-right text-xs">
              <div className="text-slate-500">Live Telemetry Sync</div>
              <div className="font-mono font-medium text-slate-800">{lastRefreshed}</div>
            </div>
            <button
              onClick={() => {
                setLoading(true);
                setTimeout(() => {
                  setLoading(false);
                  setLastRefreshed(new Date().toLocaleTimeString());
                }, 400);
              }}
              className="p-2 rounded border border-slate-300 hover:bg-slate-50 text-slate-700 transition-colors"
              title="Refresh Telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-blue-700" : ""}`} />
            </button>
            <button
              onClick={() => onNavigateTab?.("reports")}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-blue-900 text-white hover:bg-blue-800 shadow-sm transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Daily Audit Sheet
            </button>
          </div>
        </div>

        {/* Shift Filter Pill Selector */}
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-2">
            Service Shift:
          </span>
          {(["ALL", "BREAKFAST", "LUNCH", "DINNER"] as const).map((shift) => (
            <button
              key={shift}
              onClick={() => setSelectedShift(shift)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                selectedShift === shift
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {shift === "ALL" ? "Full Day (All Shifts)" : shift}
            </button>
          ))}
        </div>
      </div>

      {/* 9 Core Metric Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Metric 1 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Prepared Today</span>
            <Utensils className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.preparedKg.toLocaleString()} <span className="text-xs font-normal text-slate-500">kg</span></div>
          <div className="text-[11px] text-slate-600 mt-1 flex items-center justify-between">
            <span>{metrics.preparedMeals.toLocaleString()} meals planned</span>
            <span className="text-blue-700 font-medium">BOM 100%</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Consumed (Audited)</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.consumedKg.toLocaleString()} <span className="text-xs font-normal text-slate-500">kg</span></div>
          <div className="text-[11px] text-emerald-700 mt-1 font-medium flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" />
            <span>85.2% consumption rate</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Edible Surplus</span>
            <Scale className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-amber-700">{metrics.surplusKg.toLocaleString()} <span className="text-xs font-normal text-slate-500">kg</span></div>
          <div className="text-[11px] text-slate-600 mt-1 flex items-center justify-between">
            <span>{metrics.surplusMeals} portions staged</span>
            <span className="text-amber-700 font-medium">11.6% surplus</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Kitchen Prep Waste</span>
            <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="text-xl font-bold text-slate-800">{metrics.prepWasteKg} <span className="text-xs font-normal text-slate-500">kg</span></div>
          <div className="text-[11px] text-slate-600 mt-1">
            <span>3.1% unavoidable trimmings</span>
          </div>
        </div>

        {/* Metric 5 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Redistributed to NGOs</span>
            <Truck className="w-3.5 h-3.5 text-blue-700" />
          </div>
          <div className="text-xl font-bold text-blue-900">{metrics.redistributedKg} <span className="text-xs font-normal text-slate-500">kg</span></div>
          <div className="text-[11px] text-blue-700 mt-1 font-medium">
            <span>{metrics.redistributedMeals} meals dispatched</span>
          </div>
        </div>

        {/* Metric 6 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Value Retained</span>
            <span className="text-xs font-bold text-emerald-700">₹</span>
          </div>
          <div className="text-xl font-bold text-emerald-800">₹{metrics.costSavedInr.toLocaleString()}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            <span>₹4.82L saved MTD</span>
          </div>
        </div>

        {/* Metric 7 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Raw Mat. Variance</span>
            <Scale className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.rawMaterialLossPct}%</div>
          <div className="text-[11px] text-emerald-700 mt-1 font-medium">
            <span>Within ±5.0% tolerance</span>
          </div>
        </div>

        {/* Metric 8 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Facility Energy</span>
            <Zap className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.energyKwh} <span className="text-xs font-normal text-slate-500">kWh</span></div>
          <div className="text-[11px] text-slate-500 mt-1">
            <span>Sub-metering active (0 anomalies)</span>
          </div>
        </div>

        {/* Metric 9 */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm hover:border-slate-300 transition-all col-span-2 md:col-span-1 lg:col-span-2">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Net Landfill Diversion</span>
            <Leaf className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-800">{metrics.landfillDiversionPct}%</span>
            <span className="text-xs text-emerald-700 font-medium">Target: &gt;95.0%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden flex">
            <div className="bg-emerald-600 h-full" style={{ width: "94%" }} title="Human Redistribution (94%)" />
            <div className="bg-amber-500 h-full" style={{ width: "3%" }} title="Biogas / Compost (3%)" />
            <div className="bg-slate-300 h-full" style={{ width: "3%" }} title="Residual Landfill (3%)" />
          </div>
        </div>
      </div>

      {/* Operational Attention Alerts Banner */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Active Operational Alerts ({alerts.length})
            </span>
          </div>
          <span className="text-[11px] text-slate-500">Auto-resolved upon verification</span>
        </div>
        <div className="divide-y divide-slate-100">
          {alerts.map((alt) => (
            <div key={alt.id} className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    alt.severity === "CRITICAL"
                      ? "bg-red-100 text-red-800 border border-red-200"
                      : alt.severity === "WARNING"
                      ? "bg-amber-100 text-amber-800 border border-amber-200"
                      : "bg-blue-100 text-blue-800 border border-blue-200"
                  }`}
                >
                  {alt.severity}
                </span>
                <div>
                  <div className="text-xs font-semibold text-slate-900">{alt.type}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{alt.text}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                <span className="text-[11px] text-slate-400 font-mono">{alt.time}</span>
                <button
                  onClick={() => onNavigateTab?.(alt.actionTab)}
                  className="px-2.5 py-1 text-xs font-medium rounded border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 transition-colors"
                >
                  {alt.actionText} →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2-Column Food Flow & Recovery Hierarchy Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 1: Daily Food-Flow Mass Balance */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Daily Mass Balance Audit
              </h2>
              <p className="text-xs text-slate-500">Law of conservation of mass across food production</p>
            </div>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              Total Input: 1,420 kg
            </span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Stage 1 */}
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="font-semibold">1. Consumed in Dining Halls (Primary Target)</span>
                <span className="font-mono font-bold text-emerald-800">1,210 kg (85.2%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div className="bg-emerald-600 h-full rounded-full" style={{ width: "85.2%" }}></div>
              </div>
            </div>

            {/* Stage 2 */}
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="font-semibold">2. Edible Surplus Recovered & Staged</span>
                <span className="font-mono font-bold text-blue-800">165 kg (11.6%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full rounded-full" style={{ width: "11.6%" }}></div>
              </div>
            </div>

            {/* Stage 3 */}
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="font-semibold">3. Kitchen Trimmings & Preparation Waste</span>
                <span className="font-mono font-bold text-slate-700">45 kg (3.2%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full rounded-full" style={{ width: "3.2%" }}></div>
              </div>
            </div>
          </div>

          <div className="mt-5 p-3 rounded bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>Audited Unaccounted Loss:</span>
            <span className="font-mono font-bold text-emerald-700">0.0 kg (100% Accounted)</span>
          </div>
        </div>

        {/* Section 2: Destination Recovery Hierarchy (MoFPI & CPCB Hierarchy) */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Surplus Destination Hierarchy
              </h2>
              <p className="text-xs text-slate-500">Tier-1 human consumption prioritized over secondary diversion</p>
            </div>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
              Recovered: 165 kg
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Destination 1 */}
            <div className="p-2.5 rounded border border-emerald-200 bg-emerald-50/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                <div>
                  <div className="font-semibold text-slate-900">Tier 1: Human Redistribution (NGOs & Shelters)</div>
                  <div className="text-[11px] text-slate-500">Robin Hood Army, Ramleela Ground Shelter, Bal Ashram</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-emerald-800">155 kg</div>
                <div className="text-[10px] text-emerald-700 font-semibold">93.9% of surplus</div>
              </div>
            </div>

            {/* Destination 2 */}
            <div className="p-2.5 rounded border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <div>
                  <div className="font-semibold text-slate-900">Tier 2: Upcycled Animal Feed / Goshala</div>
                  <div className="text-[11px] text-slate-500">Shri Krishna Gaushala (Vegetable trimmings & bread crusts)</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-slate-800">10 kg</div>
                <div className="text-[10px] text-slate-500">6.1% of surplus</div>
              </div>
            </div>

            {/* Destination 3 */}
            <div className="p-2.5 rounded border border-slate-200 bg-slate-50 flex items-center justify-between opacity-60">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                <div>
                  <div className="font-semibold text-slate-900">Tier 3: Institutional Biogas Digester / Composting</div>
                  <div className="text-[11px] text-slate-500">In-vessel composter for unrecoverable kitchen organics</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-slate-800">0 kg</div>
                <div className="text-[10px] text-slate-500">0% required today</div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Redistribution Logistics Coordinator:</span>
            <button
              onClick={() => onNavigateTab?.("redistribution")}
              className="text-blue-700 font-medium hover:underline flex items-center gap-1"
            >
              Open Redistribution Console →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
