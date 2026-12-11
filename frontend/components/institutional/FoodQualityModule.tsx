"use client";

import { useLanguage } from '../../lib/i18n';
import React, { useState } from "react";
import {
  Thermometer,
  Clock,
  AlertTriangle,
  CheckCircle2,
  AlertOctagon,
  ShieldCheck,
  Eye,
  Info,
  RefreshCw,
  Search,
  Filter,
} from "lucide-react";

interface HoldingStation {
  id: string;
  name: string;
  foodType: string;
  storageType: "HOT_HOLDING" | "COLD_STORAGE" | "AMBIENT_STAGING";
  currentTempC: number;
  targetTempC: string;
  elapsedHoldingMins: number;
  maxSafeMins: number;
  sensorConnected: boolean;
  status: "NORMAL" | "WARNING" | "CRITICAL" | "MONITORING UNAVAILABLE";
  location: string;
}

export const FoodQualityModule: React.FC = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const [activeTab, setActiveTab] = useState<"HOLDING" | "INSPECTION">("HOLDING");
  const [selectedStation, setSelectedStation] = useState<string | null>("stn-01");

  const [stations, setStations] = useState<HoldingStation[]>([
    {
      id: "stn-01",
      name: "Bain-Marie Steam Table A",
      foodType: "Steamed Rice & Sambar",
      storageType: "HOT_HOLDING",
      currentTempC: 64.2,
      targetTempC: "> 60.0°C",
      elapsedHoldingMins: 45,
      maxSafeMins: 180,
      sensorConnected: true,
      status: "NORMAL",
      location: "Main Dining Hall Service Line 1",
    },
    {
      id: "stn-02",
      name: "Cold Holding Bay 02",
      foodType: "Fresh Curd / Paneer Prep",
      storageType: "COLD_STORAGE",
      currentTempC: 4.4,
      targetTempC: "< 5.0°C",
      elapsedHoldingMins: 90,
      maxSafeMins: 240,
      sensorConnected: true,
      status: "WARNING", // 4.4°C approaching 5.0°C
      location: "Dairy Walk-in Cold Room",
    },
    {
      id: "stn-03",
      name: "Surplus Insulated Cambro Box #4",
      foodType: "Dal Makhani (Staged for NGO)",
      storageType: "HOT_HOLDING",
      currentTempC: 58.1, // dropped below 60°C
      targetTempC: "> 60.0°C",
      elapsedHoldingMins: 110,
      maxSafeMins: 120,
      sensorConnected: true,
      status: "CRITICAL", // Danger zone breach
      location: "Dispatch Staging Bay A",
    },
    {
      id: "stn-04",
      name: "Dry Provisions Ambient Shelf 3",
      foodType: "Whole Wheat Atta (Milled)",
      storageType: "AMBIENT_STAGING",
      currentTempC: 24.1,
      targetTempC: "18 - 25°C",
      elapsedHoldingMins: 320,
      maxSafeMins: 720,
      sensorConnected: true,
      status: "NORMAL",
      location: "Dry Goods Storeroom",
    },
    {
      id: "stn-05",
      name: "Mobile Food Transit Box #8",
      foodType: "Packed Vegetable Khichdi",
      storageType: "HOT_HOLDING",
      currentTempC: 0.0,
      targetTempC: "> 60.0°C",
      elapsedHoldingMins: 0,
      maxSafeMins: 120,
      sensorConnected: false,
      status: "MONITORING UNAVAILABLE",
      location: "In-Transit (Vehicle UA-04)",
    },
  ]);

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                {hi ? 'खाद्य गुणवत्ता एवं एफएसएसएआई' : 'MODULE: FOOD QUALITY & HOLDING MONITOR'}
              </span>
              <span className="text-xs text-slate-500 font-mono">FSSAI SAFE-HOLDING DIRECTIVES (SCHEDULE 4)</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {hi ? 'पर्यावरण होल्डिंग शर्तें और सुरक्षित समय-विंडो टेलीमेट्री' : 'Environmental Holding Conditions & Safe Time-Window Telemetry'}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Continuous physical temperature monitoring, holding duration tracking, and organoleptic sensory verification.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("HOLDING")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "HOLDING" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Holding Telemetry
            </button>
            <button
              onClick={() => setActiveTab("INSPECTION")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "INSPECTION" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Organoleptic Inspection Log
            </button>
          </div>
        </div>

        {/* MANDATORY FSSAI QUALITY DISCLAIMER BOX */}
        <div className="mt-4 p-3.5 rounded border border-amber-200 bg-amber-50/70 text-xs text-amber-950 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="font-semibold text-amber-900">MANDATORY REGULATORY COMPLIANCE NOTICE:</strong> Environmental IoT sensors monitor physical holding conditions (temperature, humidity, elapsed holding duration) as operational risk indicators. Physical telemetry cannot detect microbiological pathogens, toxins, or chemical adulteration. Strict adherence to FSSAI Schedule 4 temperature protocols, organoleptic inspection, and supervisor sign-off is legally required before surplus food is released for human redistribution.
          </div>
        </div>
      </div>

      {activeTab === "HOLDING" ? (
        <div className="space-y-4">
          {/* Holding Bays Table */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  Active Environmental Holding Stations ({stations.length})
                </h2>
                <p className="text-xs text-slate-500">Real-time IoT thermistor and safe-time countdown</p>
              </div>
              <span className="text-xs text-slate-500 font-mono">Auto-refreshed every 15s</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                    <th className="py-2.5 px-3">Station & Location</th>
                    <th className="py-2.5 px-3">Food Staged</th>
                    <th className="py-2.5 px-3 text-center">Holding Regime</th>
                    <th className="py-2.5 px-3 text-right">Live Temp</th>
                    <th className="py-2.5 px-3 text-right">Target Range</th>
                    <th className="py-2.5 px-3 text-right">Elapsed / Limit</th>
                    <th className="py-2.5 px-3 text-center">Quality Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stations.map((stn) => {
                    const pctElapsed = Math.min(100, Math.round((stn.elapsedHoldingMins / stn.maxSafeMins) * 100));

                    return (
                      <tr key={stn.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{stn.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{stn.location}</div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800">{stn.foodType}</td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                            {stn.storageType.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {stn.sensorConnected ? `${stn.currentTempC.toFixed(1)}°C` : "—"}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-600">{stn.targetTempC}</td>
                        <td className="py-3 px-3 text-right">
                          <div className="font-mono text-slate-800">
                            {stn.elapsedHoldingMins} / {stn.maxSafeMins} min
                          </div>
                          <div className="w-24 bg-slate-100 h-1.5 rounded-full mt-1 ml-auto overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pctElapsed > 85 ? "bg-red-600" : pctElapsed > 65 ? "bg-amber-500" : "bg-emerald-600"
                              }`}
                              style={{ width: `${pctElapsed}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          {stn.status === "NORMAL" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              NORMAL
                            </span>
                          )}
                          {stn.status === "WARNING" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              <AlertTriangle className="w-3 h-3" />
                              WARNING
                            </span>
                          )}
                          {stn.status === "CRITICAL" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                              <AlertOctagon className="w-3 h-3" />
                              CRITICAL
                            </span>
                          )}
                          {stn.status === "MONITORING UNAVAILABLE" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                              MONITORING UNAVAILABLE
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Organoleptic Inspection View */
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Organoleptic Sensory Inspection Protocol (Mandatory Shift Checklist)
              </h2>
              <p className="text-xs text-slate-500">Manual sensory inspection required prior to dispatching any surplus batch to NGOs</p>
            </div>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
              Audit Standard: ISO 22000 / FSSAI
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded border border-slate-200 bg-slate-50/50 space-y-3">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-blue-700" />
                Physical Sensory Inspection Checkpoints
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-slate-700">
                  <input type="checkbox" defaultChecked className="accent-blue-900" />
                  <span>Visual Texture: No uncharacteristic separation, sliminess, or discoloration</span>
                </label>
                <label className="flex items-center gap-2 text-slate-700">
                  <input type="checkbox" defaultChecked className="accent-blue-900" />
                  <span>Olfactory Odor: Typical cooked aroma, completely free from sour or rancid notes</span>
                </label>
                <label className="flex items-center gap-2 text-slate-700">
                  <input type="checkbox" defaultChecked className="accent-blue-900" />
                  <span>Packaging Integrity: Food-grade stainless steel container sealed with tamper-evident seal</span>
                </label>
                <label className="flex items-center gap-2 text-slate-700">
                  <input type="checkbox" defaultChecked className="accent-blue-900" />
                  <span>Temperature Verification: Core probe thermometer read &gt; 60°C at dispatch release</span>
                </label>
              </div>
            </div>

            <div className="p-3.5 rounded border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
              <div>
                <div className="font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Designated Food Safety Officer Sign-Off
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  By signing, the officer certifies that the designated batch has been inspected organoleptically, fulfills hot/cold holding criteria, and is cleared for human redistribution under the Indian Food Safety and Standards Act.
                </p>
                <div className="mt-3 font-mono text-[11px] text-slate-700 space-y-1">
                  <div>Officer Name: Dr. M. P. Joshi (FSSAI Lic: 10022011000843)</div>
                  <div>Station: Central Kitchen QA Bay #1</div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end">
                <button
                  onClick={() => alert("Digital Quality Clearance Certificate Generated with SHA-256 Audit Seal.")}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded bg-emerald-800 text-white hover:bg-emerald-700 shadow-sm"
                >
                  Authorize Batch Quality Clearance
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
