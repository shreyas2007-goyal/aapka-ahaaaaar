"use client";

import { useLanguage } from '../../lib/i18n';
import React, { useState } from "react";
import {
  Leaf,
  FileText,
  Download,
  ShieldCheck,
  TrendingUp,
  BarChart3,
  Calendar,
  Globe,
  Droplets,
  Zap,
  Info,
} from "lucide-react";
import { getEsgExportUrl } from "../../lib/api";

export const SustainabilityModule: React.FC = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const [reportPeriod, setReportPeriod] = useState<"MONTH" | "QUARTER" | "ANNUAL">("MONTH");

  const esgStats = {
    wastePreventedKg: 480.0,
    mealsRedistributed: 1120,
    rawMaterialSavedKg: 310.0,
    energySavedKwh: 240.0,
    netCostSavedInr: 98400,
    landfillDiversionPct: 96.8,
    co2eAvoidedKg: 1200.0, // 480 kg * 2.5 kg CO2e/kg
    waterSavedLiters: 192000, // 400 L / kg food
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                {hi ? 'स्थिरता एवं ईएसजी प्रभाव' : 'MODULE: SUSTAINABILITY & ESG IMPACT'}
              </span>
              <span className="text-xs text-slate-500 font-mono">FRAMEWORK: SEBI BRSR CORE & GHG PROTOCOL</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {hi ? 'ईएसजी अनुपालन, उत्सर्जन बचाव और परिपत्र संसाधन ऑडिट' : 'ESG Compliance, Emissions Avoidance & Circular Resource Audit'}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Transparent sustainability accounting: trace methane diversion, water conservation, and social nutrition redistribution.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex rounded border border-slate-300 overflow-hidden text-xs">
              {(["MONTH", "QUARTER", "ANNUAL"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setReportPeriod(p)}
                  className={`px-3 py-1.5 font-medium transition-colors ${
                    reportPeriod === p ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <a
              href={getEsgExportUrl()}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-emerald-800 text-white hover:bg-emerald-700 shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export BRSR Form
            </a>
          </div>
        </div>
      </div>

      {/* 4 Big Impact Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>GHG Emissions Avoided</span>
            <Leaf className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {esgStats.co2eAvoidedKg.toLocaleString()} <span className="text-xs font-normal text-slate-500">kg CO2e</span>
          </div>
          <div className="text-[11px] text-emerald-700 mt-1 font-medium">
            1.20 Metric Tons CO2e MTD
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Human Meals Provided</span>
            <Globe className="w-4 h-4 text-blue-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {esgStats.mealsRedistributed.toLocaleString()} <span className="text-xs font-normal text-slate-500">meals</span>
          </div>
          <div className="text-[11px] text-blue-700 mt-1 font-medium">
            Direct nutrition to verified shelters
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Embedded Water Saved</span>
            <Droplets className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {(esgStats.waterSavedLiters / 1000).toFixed(0)}k <span className="text-xs font-normal text-slate-500">liters</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Virtual water footprint conservation
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Direct Economic Savings</span>
            <span className="font-bold text-xs text-emerald-700">₹</span>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ₹{esgStats.netCostSavedInr.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Raw material & disposal cost avoided
          </div>
        </div>
      </div>

      {/* Transparent Formula Citation & Methodology Box */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
          <Info className="w-4 h-4 text-blue-800" />
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
            Emissions Calculation Methodology & Environmental Citations
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed text-slate-700">
          <div className="space-y-2">
            <div className="font-bold text-slate-900 text-xs">Standard GHG Emission Avoidance Formula:</div>
            <div className="p-3 rounded bg-slate-50 border border-slate-200 font-mono text-xs text-slate-900">
              Avoided CO2e (kg) = Waste Diverted (kg) × 2.50 kg CO2e / kg
            </div>
            <p className="text-slate-600">
              When biodegradable food wastes enter anaerobic municipal landfills, they produce methane (\(CH_4\)), a potent greenhouse gas with 28x the global warming potential of carbon dioxide. Diverting edible food for immediate human consumption completely eliminates this anaerobic decomposition cycle.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-slate-900 text-xs">Official Statutory Data Citations:</div>
            <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
              <li>
                <strong>FAO Food Wastage Footprint:</strong> Global Food Loss and Waste Model (FLW Standard v2.1).
              </li>
              <li>
                <strong>MoEFCC & CPCB Guidelines:</strong> Solid Waste Management Rules 2016 for biodegradable resource recovery.
              </li>
              <li>
                <strong>SEBI BRSR Core:</strong> Principle 6 (Environment: Waste Management & GHG Scope-3 Footprint).
              </li>
              <li>
                <strong>Mid-Day Meal / PM POSHAN:</strong> Standard calorie conversion benchmark (400 grams = 1 wholesome balanced meal).
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Sustainable Development Goals (SDG) Alignment Matrix */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-3">
          United Nations Sustainable Development Goals (UN SDGs) Compliance
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded border border-amber-200 bg-amber-50/50">
            <div className="font-bold text-amber-900">SDG 2: Zero Hunger</div>
            <p className="text-slate-600 mt-1">1,120 surplus portions redistributed to local Haldwani shelters, preventing edible food destruction.</p>
          </div>
          <div className="p-3 rounded border border-blue-200 bg-blue-50/50">
            <div className="font-bold text-blue-900">SDG 12.3: Halve Food Waste</div>
            <p className="text-slate-600 mt-1">AI predictive production planning reduces kitchen overproduction by 480 kg per month.</p>
          </div>
          <div className="p-3 rounded border border-emerald-200 bg-emerald-50/50">
            <div className="font-bold text-emerald-900">SDG 13: Climate Action</div>
            <p className="text-slate-600 mt-1">1.2 Metric Tons of CO2e avoided from landfill diversion and consolidated pooled transit routes.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
