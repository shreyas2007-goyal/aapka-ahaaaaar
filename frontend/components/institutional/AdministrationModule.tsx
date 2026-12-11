"use client";

import React, { useState } from "react";
import { useLanguage } from "../../lib/i18n";
import {
  ShieldCheck,
  Building2,
  Users,
  Key,
  Server,
  FileCheck,
  Activity,
  Sliders,
  CheckCircle2,
  Lock,
} from "lucide-react";

interface AdministrationModuleProps {
  currentUser?: any;
  onSwitchRole?: (role: string) => void;
}

export const AdministrationModule: React.FC<AdministrationModuleProps> = ({
  currentUser,
  onSwitchRole,
}) => {
  const { language } = useLanguage();
  const hi = language === "hi";
  const [activeTab, setActiveTab] = useState<"FACILITY" | "ROLES" | "AUDIT">("FACILITY");

  const roles = [
    {
      role: "KITCHEN_MANAGER",
      title: "Institution / Kitchen Operations Manager",
      description: "Oversees daily demand forecasting, recipe BOM scaling, hot/cold holding line compliance, and discard authorizations.",
      permissions: ["Plan Production", "Scale Recipe BOM", "Log Discards", "Dispatch Surplus"],
    },
    {
      role: "FPU_MANAGER",
      title: "Food Processing Unit (FPU) Manager",
      description: "Monitors processing line mass yield %, byproduct diversion, machine vibration telemetry, and sub-metered energy.",
      permissions: ["Track Line Yield", "Monitor Equipment OEE", "Log Byproducts", "Energy Diagnostics"],
    },
    {
      role: "RECEIVER_NGO",
      title: "Receiver / NGO Logistics Coordinator",
      description: "Declares daily beneficiary demand, verifies cold-chain receipt of surplus, and signs digital food passports.",
      permissions: ["Declare Demand", "Accept Surplus Allocations", "Scan QR Milestones", "Confirm Consumption"],
    },
    {
      role: "ADMIN",
      title: "System Administrator & Audit Officer",
      description: "Controls institutional parameters, manages user credentials, configures IoT thresholds, and exports regulatory audit logs.",
      permissions: ["Full System Access", "Calibrate IoT Offsets", "Export Statutory BRSR", "User Role Provisioning"],
    },
  ];

  const auditEvents = [
    {
      id: "LOG-891",
      timestamp: "14:22 Today",
      user: "Dr. M. P. Joshi (QA Officer)",
      action: "SURPLUS_QUALITY_CLEARED",
      detail: "Batch AA-2026-081 (45 kg Steamed Rice) certified safe under FSSAI Schedule 4",
    },
    {
      id: "LOG-890",
      timestamp: "13:40 Today",
      user: "R. Sharma (Kitchen Supervisor)",
      action: "PRODUCTION_PLAN_LOCKED",
      detail: "Lunch service plan locked at 875 meals based on AI Prophet ensemble prediction",
    },
    {
      id: "LOG-889",
      timestamp: "11:15 Today",
      user: "S. Joshi (Quality Insp)",
      action: "WASTE_DISCARD_RECORDED",
      detail: "8.0 kg spoiled curd batch destroyed in Tier-3 Biogas Digester (Cold Chain Anomaly)",
    },
    {
      id: "LOG-888",
      timestamp: "09:00 Today",
      user: "System Daemon",
      action: "IOT_CALIBRATION_CHECK",
      detail: "ESP32 Gateway node telemetry synchronized with local MQTT broker (0 drift)",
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
                {hi ? "मॉड्यूल: प्रशासन एवं सुविधा सेटिंग्स" : "MODULE: ADMINISTRATION & FACILITY SETTINGS"}
              </span>
              <span className="text-xs text-slate-500 font-mono">ROLE-BASED ACCESS CONTROL (RBAC)</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {hi ? "सुविधा विन्यास, भूमिका शासन एवं ऑडिट ट्रेल" : "Facility Configuration, Role Governance & Audit Trail"}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              {hi
                ? "केंद्रीय रसोई मापदंडों का प्रबंधन करें, 4 संस्थागत भूमिकाओं में अनुमतियाँ सौंपें और सुरक्षित लॉग देखें।"
                : "Manage central dining parameters, assign permissions across the 4 institutional roles, and review tamper-evident logs."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("FACILITY")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "FACILITY" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {hi ? "सुविधा प्रोफ़ाइल" : "Facility Profile"}
            </button>
            <button
              onClick={() => setActiveTab("ROLES")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "ROLES" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {hi ? `संस्थागत भूमिकाएं (${roles.length})` : `Institutional Roles (${roles.length})`}
            </button>
            <button
              onClick={() => setActiveTab("AUDIT")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "AUDIT" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {hi ? "अपरिवर्तनीय ऑडिट लॉग" : "Immutable Audit Logs"}
            </button>
          </div>
        </div>
      </div>

      {/* Tab 1: Facility Profile */}
      {activeTab === "FACILITY" && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                {hi ? "संस्थागत सुविधा प्रोफ़ाइल एवं वैधानिक लाइसेंस" : "Institutional Facility Profile & Statutory Licenses"}
              </h2>
              <p className="text-xs text-slate-500">{hi ? "केंद्रीय संस्थागत रसोई एवं प्रसंस्करण कार्यों के आधिकारिक पंजीकरण" : "Official registrations for central institutional kitchen & processing operations"}</p>
            </div>
            <span className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {hi ? "लाइसेंस प्राप्त एवं अनुपालन" : "LICENSED & COMPLIANT"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="font-bold text-slate-900 uppercase text-[11px]">Primary Institution Metadata</div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Facility Name:</span>
                <span className="font-semibold text-slate-900">AIIMS Central Dining Complex & Kitchen</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Institution Category:</span>
                <span className="font-medium text-slate-800">Autonomous Institute / University Hospital</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Geographic Jurisdiction:</span>
                <span className="font-medium text-slate-800">Haldwani / Nainital, Uttarakhand (PIN: 263139)</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Daily Meal Production Capacity:</span>
                <span className="font-mono font-bold text-blue-900">5,000 meals / day (3 Kettles, 1 Rotary Oven)</span>
              </div>
            </div>

            <div className="p-4 rounded border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="font-bold text-slate-900 uppercase text-[11px]">Statutory & Regulatory Credentials</div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">FSSAI State Food License:</span>
                <span className="font-mono font-bold text-slate-900">10022011000843 (Valid till 2028)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">GSTIN / Tax Identification:</span>
                <span className="font-mono text-slate-800">05AAACA1234D1Z5</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">CPCB Bio-Waste Authorization:</span>
                <span className="font-mono text-slate-800">CPCB/BMW/UK-2024/771</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Designated Food Safety Officer:</span>
                <span className="font-semibold text-slate-900">Dr. M. P. Joshi (MBBS, PGDHHM)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Institutional Roles & Switcher */}
      {activeTab === "ROLES" && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                4 Primary Institutional Roles (Role-Based Access Control)
              </h2>
              <p className="text-xs text-slate-500">Switch personas directly to test role-specific workflows and operational views</p>
            </div>
            <span className="text-xs text-slate-500">
              Active: <strong className="font-mono text-blue-900">{currentUser?.role || "ADMIN"}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {roles.map((r) => {
              const isActive = (currentUser?.role || "ADMIN") === r.role || (r.role === "ADMIN" && currentUser?.role === "ADMIN");

              return (
                <div
                  key={r.role}
                  className={`p-4 rounded-lg border transition-all flex flex-col justify-between ${
                    isActive
                      ? "border-blue-900 bg-blue-50/50 shadow-sm"
                      : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-slate-900 text-sm">{r.title}</span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-900 text-white">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600 text-xs leading-relaxed mb-3">
                      {r.description}
                    </p>
                    <div className="space-y-1">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">Core Entitlements:</div>
                      <div className="flex flex-wrap gap-1">
                        {r.permissions.map((p) => (
                          <span key={p} className="px-2 py-0.5 rounded text-[10px] font-mono bg-white border border-slate-200 text-slate-700">
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/80 flex justify-end">
                    <button
                      onClick={() => onSwitchRole?.(r.role)}
                      disabled={isActive}
                      className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                        isActive
                          ? "bg-slate-200 text-slate-500 cursor-default"
                          : "bg-blue-900 text-white hover:bg-blue-800 shadow-sm"
                      }`}
                    >
                      {isActive ? "Currently Active" : `Switch to ${r.role}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Immutable Audit Logs */}
      {activeTab === "AUDIT" && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Statutory Immutable Audit Trail
              </h2>
              <p className="text-xs text-slate-500">Every operational authorization cryptographically logged and non-repudiable</p>
            </div>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-800">
              SHA-256 Ledger
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                  <th className="py-2.5 px-3">Log ID & Timestamp</th>
                  <th className="py-2.5 px-3">Authorized Actor</th>
                  <th className="py-2.5 px-3">Action Event</th>
                  <th className="py-2.5 px-3">Event Detail & Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditEvents.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-mono">
                      <div className="font-bold text-slate-900">{log.id}</div>
                      <div className="text-[10px] text-slate-400">{log.timestamp}</div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900">{log.user}</td>
                    <td className="py-3 px-3 font-mono text-blue-900 font-semibold">{log.action}</td>
                    <td className="py-3 px-3 text-slate-600">{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
