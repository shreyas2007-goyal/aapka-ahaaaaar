"use client";

import { useLanguage } from '../../lib/i18n';
import React, { useState } from "react";
import {
  Truck,
  Route,
  GitMerge,
  Building2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  ArrowRight,
  TrendingDown,
  ShieldCheck,
  MapPin,
  FileCheck,
} from "lucide-react";

interface ReceiverMatch {
  id: string;
  name: string;
  type: string;
  distanceKm: number;
  demandMeals: number;
  dietaryMatch: boolean;
  transitReadiness: "Self-Pickup" | "Pooled Transport Required";
  matchScore: number;
  explainableReason: string;
}

export const RedistributionLogisticsModule: React.FC = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const [selectedBatch, setSelectedBatch] = useState("AA-2026-081");
  const [activeSubTab, setActiveSubTab] = useState<"MATCHING" | "LOGISTICS" | "TRACEABILITY">("MATCHING");

  // Surplus Staging Data
  const batches = [
    {
      id: "AA-2026-081",
      item: "Steamed Rice & Yellow Dal Tadka",
      weightKg: 45.0,
      meals: 110,
      prepTime: "12:30 Today",
      expiryTime: "16:30 Today (2h 15m remaining)",
      storage: "Insulated Cambro Container #04 (62.4°C)",
      status: "READY_FOR_DISPATCH",
    },
    {
      id: "AA-2026-082",
      item: "Whole Wheat Phulka Roti & Mixed Veg Sabzi",
      weightKg: 32.0,
      meals: 80,
      prepTime: "13:00 Today",
      expiryTime: "17:00 Today (2h 45m remaining)",
      storage: "Thermal Holding Carts (65.0°C)",
      status: "MATCH_PENDING",
    },
  ];

  // Explainable Matching Table
  const receiverMatches: ReceiverMatch[] = [
    {
      id: "REC-01",
      name: "Robin Hood Army (Haldwani Chapter)",
      type: "NGO / Food Rescue",
      distanceKm: 2.8,
      demandMeals: 90,
      dietaryMatch: true,
      transitReadiness: "Pooled Transport Required",
      matchScore: 96,
      explainableReason: "Optimal distance (2.8km), immediate demand matches 82% of batch, verified cold/hot transport protocols",
    },
    {
      id: "REC-02",
      name: "Ramleela Ground Rain Basera (Night Shelter)",
      type: "Municipal Shelter",
      distanceKm: 4.1,
      demandMeals: 65,
      dietaryMatch: true,
      transitReadiness: "Pooled Transport Required",
      matchScore: 91,
      explainableReason: "High vulnerable population density, 100% capacity absorption within 35 minutes of dispatch",
    },
    {
      id: "REC-03",
      name: "Bal Kalyan Ashram (Orphanage & Day Care)",
      type: "Children's Home",
      distanceKm: 6.2,
      demandMeals: 40,
      dietaryMatch: true,
      transitReadiness: "Self-Pickup",
      matchScore: 84,
      explainableReason: "Smaller demand requirement, possesses dedicated EV pickup van",
    },
  ];

  // Pooled Logistics Route Stops
  const routeStops = [
    { seq: 1, type: "PICKUP", label: "AIIMS Kitchen Bay A", time: "14:30", load: "+190 meals", dist: "0.0 km" },
    { seq: 2, type: "DROP", label: "Robin Hood Army Distribution Center", time: "14:48", load: "-90 meals", dist: "2.8 km" },
    { seq: 3, type: "DROP", label: "Ramleela Rain Basera Shelter", time: "15:05", load: "-65 meals", dist: "1.9 km" },
    { seq: 4, type: "DROP", label: "Bal Kalyan Ashram", time: "15:22", load: "-35 meals", dist: "3.5 km" },
  ];

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                {hi ? 'पुनर्वितरण एवं रसद' : 'MODULE: SURPLUS REDISTRIBUTION & POOLED LOGISTICS'}
              </span>
              <span className="text-xs text-slate-500 font-mono">CVRPTW MULTI-DROP OPTIMIZATION</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {hi ? 'अधिशेष मिलान और लागत-जागरूक पूल्ड परिवहन रसद' : 'Surplus Matching & Cost-Aware Pooled Transport Logistics'}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Explainable recipient allocation algorithm and consolidated multi-stop routes to minimize vehicle transit expense.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSubTab("MATCHING")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeSubTab === "MATCHING" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Explainable Matching
            </button>
            <button
              onClick={() => setActiveSubTab("LOGISTICS")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeSubTab === "LOGISTICS" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Pooled Route Economics
            </button>
            <button
              onClick={() => setActiveSubTab("TRACEABILITY")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeSubTab === "TRACEABILITY" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              6-Step Traceability
            </button>
          </div>
        </div>
      </div>

      {/* Staged Surplus Batches Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {batches.map((b) => (
          <div
            key={b.id}
            onClick={() => setSelectedBatch(b.id)}
            className={`cursor-pointer p-4 rounded-lg border transition-all ${
              selectedBatch === b.id
                ? "border-blue-900 bg-blue-50/40 shadow-sm"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-slate-900">{b.id}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {b.status.replace("_", " ")}
              </span>
            </div>
            <div className="font-semibold text-slate-900 text-sm mt-1">{b.item}</div>
            <div className="flex items-center justify-between text-xs text-slate-600 mt-2">
              <span>{b.weightKg} kg ({b.meals} portions)</span>
              <span className="font-mono text-amber-700 font-semibold">{b.expiryTime}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Tab 1: Explainable Recipient Matching */}
      {activeSubTab === "MATCHING" && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Explainable Recipient Match Ranking (Batch {selectedBatch})
              </h2>
              <p className="text-xs text-slate-500">
                Transparent multi-criteria scoring: Distance (30%) + Capacity Fit (35%) + Dietary (15%) + Reliability (20%)
              </p>
            </div>
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-800">
              3 Eligible Verified Receivers Found
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                  <th className="py-2.5 px-3">Receiver Organization</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3 text-right">Distance</th>
                  <th className="py-2.5 px-3 text-right">Demand</th>
                  <th className="py-2.5 px-3 text-center">Dietary Match</th>
                  <th className="py-2.5 px-3 text-center">Match Score</th>
                  <th className="py-2.5 px-3">Decision Explanation</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receiverMatches.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{rec.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{rec.id} · {rec.transitReadiness}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{rec.type}</td>
                    <td className="py-3 px-3 text-right font-mono font-medium text-slate-800">{rec.distanceKm} km</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-blue-900">{rec.demandMeals} meals</td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        100% Veg
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200">
                        {rec.matchScore}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs">{rec.explainableReason}</td>
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => alert(`Surplus Batch ${selectedBatch} allocated to ${rec.name}. Dispatched to Pooled Logistics.`)}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-blue-900 text-white hover:bg-blue-800 shadow-sm"
                      >
                        Allocate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Cost-Aware Pooled Logistics Comparison */}
      {activeSubTab === "LOGISTICS" && (
        <div className="space-y-6">
          {/* Key Metric Comparison Card (Individual vs Pooled) */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  Transport Economics: Individual vs Pooled Consolidation
                </h2>
                <p className="text-xs text-slate-500">
                  Proof of cost-efficiency: Demonstrates how combining multiple nearby dropoffs saves NGO and kitchen funds
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                62.2% Cost Reduction
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Individual Route */}
              <div className="p-4 rounded border border-slate-200 bg-slate-50">
                <div className="text-slate-500 font-semibold uppercase text-[10px]">Model A: Disjoint Single Deliveries</div>
                <div className="text-2xl font-bold text-slate-700 mt-1">₹450 <span className="text-xs font-normal text-slate-500">total</span></div>
                <div className="mt-3 space-y-1 text-slate-600">
                  <div>• 3 separate auto/van trips (21.4 km total)</div>
                  <div>• Fuel & driver cost: ₹150 × 3 = ₹450</div>
                  <div>• Cost per meal redistributed: <strong>₹2.36 / meal</strong></div>
                  <div>• Carbon footprint: 4.8 kg CO2e</div>
                </div>
              </div>

              {/* Pooled Multi-Drop Route */}
              <div className="p-4 rounded border border-blue-300 bg-blue-50/40">
                <div className="text-blue-900 font-semibold uppercase text-[10px]">Model B: Consolidated Pooled Multi-Drop (Our AI)</div>
                <div className="text-2xl font-bold text-blue-950 mt-1">₹170 <span className="text-xs font-normal text-slate-500">total</span></div>
                <div className="mt-3 space-y-1 text-slate-700">
                  <div>• 1 single optimized loop (8.2 km total)</div>
                  <div>• Clustered multi-drop dispatch</div>
                  <div>• Cost per meal redistributed: <strong className="text-emerald-800">₹0.89 / meal</strong></div>
                  <div>• Carbon footprint: 1.8 kg CO2e</div>
                </div>
              </div>

              {/* Net Benefit Card */}
              <div className="p-4 rounded border border-emerald-300 bg-emerald-50/50 flex flex-col justify-between">
                <div>
                  <div className="text-emerald-900 font-semibold uppercase text-[10px]">Net Operational Savings</div>
                  <div className="text-2xl font-bold text-emerald-900 mt-1">₹280 Saved</div>
                  <div className="mt-2 text-slate-600 leading-relaxed">
                    Eliminates redundant vehicular trips through real-time geospatial demand clustering across Haldwani / Nainital receivers.
                  </div>
                </div>
                <div className="pt-2 border-t border-emerald-200 text-emerald-800 font-semibold text-[11px]">
                  ✓ Projected Monthly Savings: ₹33,600
                </div>
              </div>
            </div>
          </div>

          {/* Consolidated Stops Sequence */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-3">
              Optimized Multi-Drop Turn Sequence (Vehicle: Thermal EV-Van #02)
            </h3>
            <div className="space-y-2 text-xs">
              {routeStops.map((st) => (
                <div key={st.seq} className="p-3 rounded border border-slate-200 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-mono font-bold flex items-center justify-center text-xs">
                      {st.seq}
                    </span>
                    <div>
                      <div className="font-semibold text-slate-900">{st.label}</div>
                      <div className="text-[10px] text-slate-500 font-mono">Leg Distance: {st.dist} · Est. Arrival: {st.time}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-blue-900">{st.load}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: 6-Step QR Traceability */}
      {activeSubTab === "TRACEABILITY" && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                6-Step Immutable Traceability Passport (Batch {selectedBatch})
              </h2>
              <p className="text-xs text-slate-500">Every milestone timestamped with GPS coordinates and actor signatures</p>
            </div>
            <button
              onClick={() => alert("Digital Food Passport downloaded with verifiable cryptographic QR.")}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-slate-900 text-white hover:bg-slate-800"
            >
              <QrCode className="w-3.5 h-3.5" />
              Download QR Passport
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            {[
              { step: "1. Surplus Staged", time: "14:15", by: "Chef M. Negi", done: true },
              { step: "2. Quality Cleared", time: "14:22", by: "QA Officer Joshi", done: true },
              { step: "3. Loaded in EV Van", time: "14:35", by: "Driver R. Singh", done: true },
              { step: "4. In-Transit GPS", time: "14:45", by: "Automated Gateway", done: true },
              { step: "5. Receiver Scanned", time: "14:50", by: "Robin Hood Army", done: false },
              { step: "6. Consumption Done", time: "Pending", by: "Beneficiary Staff", done: false },
            ].map((st, idx) => (
              <div
                key={st.step}
                className={`p-3 rounded border ${
                  st.done
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-slate-200 bg-slate-50 opacity-60"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-[10px] text-slate-500">Step 0{idx + 1}</span>
                  {st.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
                <div className="font-bold text-slate-900 text-[11px]">{st.step}</div>
                <div className="mt-2 text-[10px] text-slate-500">
                  <div>{st.time}</div>
                  <div className="truncate">{st.by}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
