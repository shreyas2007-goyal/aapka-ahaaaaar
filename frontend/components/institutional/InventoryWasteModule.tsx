"use client";

import { useLanguage } from '../../lib/i18n';
import React, { useState } from "react";
import {
  Layers,
  AlertTriangle,
  CheckCircle2,
  Scale,
  Plus,
  Filter,
  FileDown,
  Trash2,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  openingKg: number;
  issuedKg: number;
  expectedConsumptionKg: number;
  actualStockCountKg: number;
  unit: string;
  tolerancePct: number;
}

export const InventoryWasteModule: React.FC = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);

  // Raw Material Inventory State
  const [inventory, setInventory] = useState<InventoryItem[]>([
    {
      id: "inv-01",
      name: "Sona Masuri Raw Rice (A-Grade)",
      category: "Grains",
      openingKg: 500,
      issuedKg: 70,
      expectedConsumptionKg: 70,
      actualStockCountKg: 425.5, // 500 - 70 = 430 expected. 425.5 is -4.5 kg variance (6.4% loss)
      unit: "kg",
      tolerancePct: 3.0,
    },
    {
      id: "inv-02",
      name: "Toor Dal (Yellow Arhar)",
      category: "Pulses",
      openingKg: 200,
      issuedKg: 39,
      expectedConsumptionKg: 39,
      actualStockCountKg: 161.2,
      unit: "kg",
      tolerancePct: 2.5,
    },
    {
      id: "inv-03",
      name: "Refined Sunflower Oil (15L Tins)",
      category: "Oils",
      openingKg: 150,
      issuedKg: 12,
      expectedConsumptionKg: 12,
      actualStockCountKg: 138.0,
      unit: "L",
      tolerancePct: 1.5,
    },
    {
      id: "inv-04",
      name: "Assorted Fresh Vegetables (Potato, Cauliflower, Carrot)",
      category: "Vegetables",
      openingKg: 300,
      issuedKg: 122,
      expectedConsumptionKg: 122,
      actualStockCountKg: 175.0,
      unit: "kg",
      tolerancePct: 5.0,
    },
    {
      id: "inv-05",
      name: "Whole Wheat Chakki Atta",
      category: "Grains",
      openingKg: 400,
      issuedKg: 52,
      expectedConsumptionKg: 52,
      actualStockCountKg: 348.0,
      unit: "kg",
      tolerancePct: 2.0,
    },
    {
      id: "inv-06",
      name: "Fresh Paneer (Dairy Bay)",
      category: "Dairy",
      openingKg: 80,
      issuedKg: 35,
      expectedConsumptionKg: 35,
      actualStockCountKg: 44.8,
      unit: "kg",
      tolerancePct: 2.0,
    },
  ]);

  // Waste Logs (5-Tier Standard)
  const [wasteLogs, setWasteLogs] = useState([
    {
      id: "WST-2026-041",
      tier: "Edible Surplus",
      item: "Prepared Steamed Rice & Dal Tadka",
      weightKg: 45.0,
      loggedBy: "Chef M. Negi",
      timestamp: "14:15 Today",
      reason: "Dining Hall Attendance Variance (-42 students)",
      destination: "Tier-1 Human Redistribution (Robin Hood Army)",
      status: "STAGED",
    },
    {
      id: "WST-2026-040",
      tier: "Kitchen Preparation Waste",
      item: "Potato, Onion & Cauliflower Peels/Stalks",
      weightKg: 28.5,
      loggedBy: "Prep Hand R. Kumar",
      timestamp: "10:30 Today",
      reason: "Unavoidable raw vegetable trimming",
      destination: "Tier-2 Goshala / Animal Feed (Shri Krishna Gaushala)",
      status: "DISPATCHED",
    },
    {
      id: "WST-2026-039",
      tier: "Spoiled / Temperature Abused",
      item: "Raw Curd Batch 04B",
      weightKg: 8.0,
      loggedBy: "Quality Insp. S. Joshi",
      timestamp: "08:45 Today",
      reason: "Sensor flagged holding temp 14.8°C > 2 hrs (Cold Chain Failure)",
      destination: "Tier-3 Institutional Biogas Digester",
      status: "DESTROYED",
    },
    {
      id: "WST-2026-038",
      tier: "Processing Unit Byproduct",
      item: "Wheat Bran / Husk from Sifting Line",
      weightKg: 14.0,
      loggedBy: "FPU Operator A. Verma",
      timestamp: "Yesterday",
      reason: "Flour milling extraction byproduct",
      destination: "Tier-2 Cattle Feed Formulation",
      status: "COLLECTED",
    },
  ]);

  // Discard Form State
  const [newDiscard, setNewDiscard] = useState({
    tier: "Spoiled / Temperature Abused",
    item: "",
    weightKg: "",
    reason: "Holding time exceeded without refrigeration",
    destination: "Tier-3 Institutional Biogas Digester",
  });

  const handleCreateDiscard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDiscard.item || !newDiscard.weightKg) return;

    const entry = {
      id: `WST-2026-0${wasteLogs.length + 42}`,
      tier: newDiscard.tier,
      item: newDiscard.item,
      weightKg: parseFloat(newDiscard.weightKg),
      loggedBy: "Supervisor (Shift-02)",
      timestamp: "Just Now",
      reason: newDiscard.reason,
      destination: newDiscard.destination,
      status: "LOGGED",
    };

    setWasteLogs([entry, ...wasteLogs]);
    setIsDiscardModalOpen(false);
    setNewDiscard({
      tier: "Spoiled / Temperature Abused",
      item: "",
      weightKg: "",
      reason: "Holding time exceeded without refrigeration",
      destination: "Tier-3 Institutional Biogas Digester",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                {hi ? 'इन्वेंट्री एवं अपशिष्ट ऑडिट' : 'MODULE: INVENTORY & WASTE'}
              </span>
              <span className="text-xs text-slate-500 font-mono">STANDARDS: MoFPI & CPCB 5-TIER</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {hi ? 'कच्चा माल भिन्नता और 5-स्तरीय अपशिष्ट वर्गीकरण ऑडिट' : 'Raw Material Variance & 5-Tier Waste Classification Audit'}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Reconcile physical storeroom inventory against cooked recipe outputs and trace every kilogram of kitchen byproduct.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsDiscardModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-red-800 text-white hover:bg-red-700 shadow-sm transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Log Waste / Discard Event
            </button>
          </div>
        </div>
      </div>

      {/* Section 1: Raw Material Inventory Reconciliation & Loss Detection */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              1. Storeroom Raw Material Reconciliation
            </h2>
            <p className="text-xs text-slate-500">Automated flag when physical inventory variance exceeds recipe BOM tolerance</p>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              <option value="Grains">Grains & Cereals</option>
              <option value="Pulses">Pulses & Lentils</option>
              <option value="Vegetables">Vegetables</option>
              <option value="Dairy">Dairy</option>
              <option value="Oils">Oils & Fats</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                <th className="py-2.5 px-3">Raw Material Item</th>
                <th className="py-2.5 px-3">Opening Stock</th>
                <th className="py-2.5 px-3 text-right">Recipe Issued</th>
                <th className="py-2.5 px-3 text-right">Expected Balance</th>
                <th className="py-2.5 px-3 text-right">Physical Audited Count</th>
                <th className="py-2.5 px-3 text-right">Variance</th>
                <th className="py-2.5 px-3 text-center">Monitoring Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory
                .filter((item) => filterCategory === "ALL" || item.category === filterCategory)
                .map((item) => {
                  const expected = item.openingKg - item.issuedKg;
                  const varianceKg = item.actualStockCountKg - expected;
                  const variancePct = ((Math.abs(varianceKg) / item.issuedKg) * 100).toFixed(1);
                  const isAnomaly = parseFloat(variancePct) > item.tolerancePct;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{item.id} · {item.category}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700">
                        {item.openingKg} {item.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-700">
                        {item.issuedKg} {item.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium text-slate-700">
                        {expected.toFixed(1)} {item.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        {item.actualStockCountKg.toFixed(1)} {item.unit}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span
                          className={`font-mono font-bold ${
                            isAnomaly ? "text-red-700" : "text-slate-700"
                          }`}
                        >
                          {varianceKg > 0 ? `+${varianceKg.toFixed(1)}` : varianceKg.toFixed(1)} {item.unit} ({variancePct}%)
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {isAnomaly ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                            <AlertTriangle className="w-3 h-3" />
                            REQUIRES REVIEW
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            NORMAL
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

      {/* Section 2: 5-Tier Waste Classification Matrix & Action Log */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              2. 5-Tier Waste Stream Audit Log
            </h2>
            <p className="text-xs text-slate-500">Every discard action categorized by safety level, diversion route, and handling protocol</p>
          </div>
          <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
            {wasteLogs.length} Events Logged Today
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                <th className="py-2.5 px-3">Log ID & Time</th>
                <th className="py-2.5 px-3">Waste Tier</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3 text-right">Net Weight</th>
                <th className="py-2.5 px-3">Primary Root Cause</th>
                <th className="py-2.5 px-3">Authorized Destination</th>
                <th className="py-2.5 px-3 text-center">Handling Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {wasteLogs.map((log) => {
                let badgeStyle = "bg-slate-100 text-slate-700 border-slate-200";
                if (log.tier.includes("Edible Surplus")) badgeStyle = "bg-emerald-100 text-emerald-800 border-emerald-200";
                else if (log.tier.includes("Preparation Waste")) badgeStyle = "bg-amber-100 text-amber-800 border-amber-200";
                else if (log.tier.includes("Spoiled")) badgeStyle = "bg-red-100 text-red-800 border-red-200";
                else if (log.tier.includes("Processing")) badgeStyle = "bg-blue-100 text-blue-800 border-blue-200";

                return (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-mono font-bold text-slate-900">{log.id}</div>
                      <div className="text-[10px] text-slate-400">{log.timestamp} · {log.loggedBy}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badgeStyle}`}>
                        {log.tier}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900">{log.item}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                      {log.weightKg} kg
                    </td>
                    <td className="py-3 px-3 text-slate-600">{log.reason}</td>
                    <td className="py-3 px-3 text-slate-700 font-medium">{log.destination}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                        {log.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Discard Logging Modal */}
      {isDiscardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg border border-slate-300 shadow-xl max-w-lg w-full p-5 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-700" />
                <h3 className="text-sm font-bold text-slate-900 uppercase">
                  Log Institutional Waste / Discard Event
                </h3>
              </div>
              <button
                onClick={() => setIsDiscardModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateDiscard} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  5-Tier Classification Level
                </label>
                <select
                  value={newDiscard.tier}
                  onChange={(e) => setNewDiscard({ ...newDiscard, tier: e.target.value })}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white text-slate-900"
                >
                  <option value="Tier-1 Edible Prepared Surplus">Tier 1: Edible Prepared Surplus (Safe for human consumption)</option>
                  <option value="Tier-2 Kitchen Preparation Waste">Tier 2: Kitchen Preparation Waste (Peels/Trimmings/Stalks)</option>
                  <option value="Tier-3 Spoiled / Temperature Abused">Tier 3: Spoiled / Temperature Abused / Expired Food</option>
                  <option value="Tier-4 Processing Unit Byproduct">Tier 4: Food Processing Unit (FPU) Byproduct</option>
                  <option value="Tier-5 Contaminated / Non-recoverable">Tier 5: Contaminated / Non-recoverable Waste</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Food Item / Material Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Boiled Rice & Sambar (Batch 09)"
                  value={newDiscard.item}
                  onChange={(e) => setNewDiscard({ ...newDiscard, item: e.target.value })}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Net Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="e.g. 15.5"
                    value={newDiscard.weightKg}
                    onChange={(e) => setNewDiscard({ ...newDiscard, weightKg: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Destination Stream
                  </label>
                  <input
                    type="text"
                    required
                    value={newDiscard.destination}
                    onChange={(e) => setNewDiscard({ ...newDiscard, destination: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Root Cause / Justification
                </label>
                <input
                  type="text"
                  required
                  value={newDiscard.reason}
                  onChange={(e) => setNewDiscard({ ...newDiscard, reason: e.target.value })}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsDiscardModalOpen(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-red-800 text-white rounded font-semibold hover:bg-red-700 shadow-sm"
                >
                  Record Discard Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
