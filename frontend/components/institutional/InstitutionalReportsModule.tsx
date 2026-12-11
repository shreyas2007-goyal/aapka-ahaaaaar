"use client";

import { useLanguage } from '../../lib/i18n';
import React, { useState } from "react";
import {
  FileText,
  Printer,
  Download,
  Calendar,
  CheckCircle2,
  Building2,
  ShieldCheck,
  Award,
  Filter,
} from "lucide-react";

export const InstitutionalReportsModule: React.FC = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const [selectedReport, setSelectedReport] = useState<"DAILY" | "WEEKLY" | "MONTHLY" | "FSSAI">("DAILY");
  const [reportDate, setReportDate] = useState("2026-09-16");

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Control Bar (Hidden on print) */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                {hi ? 'संस्थागत ऑडिट एवं अनुपालन रिपोर्ट' : 'MODULE: INSTITUTIONAL AUDIT & COMPLIANCE REPORTS'}
              </span>
              <span className="text-xs text-slate-500 font-mono">STATUTORY AUDIT READY</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {hi ? 'आधिकारिक खाद्य संचालन, मास बैलेंस और सुरक्षा रिपोर्ट' : 'Official Food Operations, Mass Balance & Safety Reports'}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Generate standardized printable audit sheets for government inspection, institutional trustees, and FSSAI audits.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded bg-blue-900 text-white hover:bg-blue-800 shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Official Report
            </button>
          </div>
        </div>

        {/* Report Selector Pills */}
        <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
          <span className="font-semibold text-slate-600 uppercase text-[11px]">Select Document:</span>
          {[
            { id: "DAILY", label: "Daily Mass Balance & Surplus Sheet" },
            { id: "WEEKLY", label: "Weekly Raw Material Loss & Inventory Variance" },
            { id: "MONTHLY", label: "Monthly ESG Carbon & Landfill Diversion Audit" },
            { id: "FSSAI", label: "FSSAI Schedule 4 Holding Temp & Quality Log" },
          ].map((rep) => (
            <button
              key={rep.id}
              onClick={() => setSelectedReport(rep.id as any)}
              className={`px-3 py-1.5 rounded font-medium transition-colors ${
                selectedReport === rep.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {rep.label}
            </button>
          ))}
        </div>
      </div>

      {/* PRINTABLE OFFICIAL AUDIT DOCUMENT CONTAINER */}
      <div className="bg-white border border-slate-300 rounded-lg p-8 shadow-sm print:border-none print:shadow-none print:p-0 max-w-4xl mx-auto text-slate-900">
        {/* Document Formal Header */}
        <div className="border-b-2 border-slate-900 pb-4 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-slate-500">
                GOVERNMENT OF INDIA / STATE OF UTTARAKHAND
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                AIIMS CENTRAL DINING COMPLEX & CATERING FACILITY
              </h2>
              <div className="text-xs text-slate-600 font-mono mt-1">
                INSTITUTION CODE: AIIMS-KITCHEN-01 · FSSAI LICENSE NO: 10022011000843
              </div>
              <div className="text-xs text-slate-600">
                Campus Location: Block 4, Central Campus, Haldwani / Nainital, Uttarakhand 263139
              </div>
            </div>
            <div className="text-right font-mono text-xs text-slate-600">
              <div className="font-bold text-slate-900">DOCUMENT ID</div>
              <div className="text-blue-900 font-bold">RPT-2026-{selectedReport}-0916</div>
              <div className="mt-1">Date: {reportDate}</div>
              <div>Shift: ALL SERVICES (B/L/D)</div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center text-xs">
            <span className="font-bold uppercase tracking-wider text-slate-800">
              {selectedReport === "DAILY" && "OFFICIAL DAILY FOOD PRODUCTION, CONSUMPTION & REDISTRIBUTION SHEET"}
              {selectedReport === "WEEKLY" && "WEEKLY INVENTORY RECONCILIATION & VARIANCE LOSS AUDIT"}
              {selectedReport === "MONTHLY" && "MONTHLY ESG SUSTAINABILITY & METHANE AVOIDANCE STATEMENT"}
              {selectedReport === "FSSAI" && "FSSAI SCHEDULE 4 TEMPERATURE CHAIN & ORGANOLEPTIC LOG"}
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-[10px] border border-emerald-300">
              VERIFIED & AUDITED
            </span>
          </div>
        </div>

        {/* Section 1: Key Audited Figures */}
        <div className="mb-6">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
            1. Audited Daily Key Performance Indicators
          </h3>
          <div className="grid grid-cols-4 gap-3 border border-slate-300 p-3 rounded bg-slate-50/50 text-xs font-mono">
            <div>
              <div className="text-slate-500 text-[10px] uppercase font-sans">Total Cooked</div>
              <div className="text-base font-bold text-slate-900">1,420.0 kg</div>
              <div className="text-[10px] text-slate-600 font-sans">3,550 planned meals</div>
            </div>
            <div>
              <div className="text-slate-500 text-[10px] uppercase font-sans">Dining Consumed</div>
              <div className="text-base font-bold text-slate-900">1,210.0 kg</div>
              <div className="text-[10px] text-slate-600 font-sans">85.2% consumption</div>
            </div>
            <div>
              <div className="text-slate-500 text-[10px] uppercase font-sans">Surplus Rescued</div>
              <div className="text-base font-bold text-emerald-800">155.0 kg</div>
              <div className="text-[10px] text-slate-600 font-sans">388 meals to NGOs</div>
            </div>
            <div>
              <div className="text-slate-500 text-[10px] uppercase font-sans">Landfill Diverted</div>
              <div className="text-base font-bold text-blue-900">96.8%</div>
              <div className="text-[10px] text-slate-600 font-sans">MoEFCC compliant</div>
            </div>
          </div>
        </div>

        {/* Section 2: Tabular Breakdown */}
        <div className="mb-6">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
            2. Shift Service Breakdown & Mass Conservation Ledger
          </h3>
          <table className="w-full text-left text-xs border border-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px]">
                <th className="p-2 border-r border-slate-300">Shift Service</th>
                <th className="p-2 border-r border-slate-300 text-right">Planned Headcount</th>
                <th className="p-2 border-r border-slate-300 text-right">Actual Attendance</th>
                <th className="p-2 border-r border-slate-300 text-right">Prepared (kg)</th>
                <th className="p-2 border-r border-slate-300 text-right">Consumed (kg)</th>
                <th className="p-2 border-r border-slate-300 text-right">Surplus Staged (kg)</th>
                <th className="p-2 text-right">Unaccounted (kg)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
              <tr>
                <td className="p-2 border-r border-slate-300 font-sans font-semibold">Breakfast (07:30 - 09:30)</td>
                <td className="p-2 border-r border-slate-300 text-right">950</td>
                <td className="p-2 border-r border-slate-300 text-right">840</td>
                <td className="p-2 border-r border-slate-300 text-right">380.0</td>
                <td className="p-2 border-r border-slate-300 text-right">336.0</td>
                <td className="p-2 border-r border-slate-300 text-right">36.0</td>
                <td className="p-2 text-right text-emerald-800 font-bold">0.0</td>
              </tr>
              <tr className="bg-slate-50/50">
                <td className="p-2 border-r border-slate-300 font-sans font-semibold">Lunch Service (12:00 - 14:30)</td>
                <td className="p-2 border-r border-slate-300 text-right">1,650</td>
                <td className="p-2 border-r border-slate-300 text-right">1,420</td>
                <td className="p-2 border-r border-slate-300 text-right">660.0</td>
                <td className="p-2 border-r border-slate-300 text-right">568.0</td>
                <td className="p-2 border-r border-slate-300 text-right">78.0</td>
                <td className="p-2 text-right text-emerald-800 font-bold">0.0</td>
              </tr>
              <tr>
                <td className="p-2 border-r border-slate-300 font-sans font-semibold">Dinner Service (19:30 - 22:00)</td>
                <td className="p-2 border-r border-slate-300 text-right">950</td>
                <td className="p-2 border-r border-slate-300 text-right">765</td>
                <td className="p-2 border-r border-slate-300 text-right">380.0</td>
                <td className="p-2 border-r border-slate-300 text-right">306.0</td>
                <td className="p-2 border-r border-slate-300 text-right">51.0</td>
                <td className="p-2 text-right text-emerald-800 font-bold">0.0</td>
              </tr>
              <tr className="font-bold bg-slate-100 border-t-2 border-slate-300">
                <td className="p-2 border-r border-slate-300 font-sans">DAILY CUMULATIVE TOTAL</td>
                <td className="p-2 border-r border-slate-300 text-right">3,550</td>
                <td className="p-2 border-r border-slate-300 text-right">3,025</td>
                <td className="p-2 border-r border-slate-300 text-right">1,420.0</td>
                <td className="p-2 border-r border-slate-300 text-right">1,210.0</td>
                <td className="p-2 border-r border-slate-300 text-right">165.0</td>
                <td className="p-2 text-right text-emerald-800">0.0 kg (100%)</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Section 3: Statutory Certification & Regulatory Attestation */}
        <div className="border border-slate-300 p-4 rounded bg-slate-50/50 mb-8 text-xs leading-relaxed text-slate-700">
          <div className="font-bold text-slate-900 mb-1">STATUTORY COMPLIANCE & SAFETY ATTESTATION</div>
          <p>
            This document certifies that all edible surplus batches reported herein were held strictly within mandatory temperature thresholds (&gt; 60°C hot holding, &lt; 5°C refrigeration) in accordance with Section 16 of the Food Safety and Standards Act 2006. All 155 kg dispatched to partner NGOs was transported in food-grade insulated containers with verified digital QR chain-of-custody tracking.
          </p>
        </div>

        {/* Section 4: Formal 3-Tier Institutional Signature Blocks */}
        <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-slate-900 text-xs">
          <div>
            <div className="h-12 border-b border-dashed border-slate-400 mb-2 flex items-end">
              <span className="font-mono text-[11px] text-blue-900 italic font-semibold">R. Sharma (Sign)</span>
            </div>
            <div className="font-bold text-slate-900">PREPARED BY</div>
            <div className="text-slate-600">Shift Kitchen Supervisor</div>
            <div className="text-[10px] text-slate-400 font-mono">Badge: KITCHEN-SUP-04</div>
          </div>

          <div>
            <div className="h-12 border-b border-dashed border-slate-400 mb-2 flex items-end">
              <span className="font-mono text-[11px] text-emerald-900 italic font-semibold">Dr. M. P. Joshi (Sign)</span>
            </div>
            <div className="font-bold text-slate-900">INSPECTED & AUDITED BY</div>
            <div className="text-slate-600">Food Safety & QA Officer</div>
            <div className="text-[10px] text-slate-400 font-mono">FSSAI Lic: 10022011000843</div>
          </div>

          <div>
            <div className="h-12 border-b border-dashed border-slate-400 mb-2 flex items-end">
              <span className="font-mono text-[11px] text-slate-900 italic font-semibold">Prof. S. C. Pant (Sign)</span>
            </div>
            <div className="font-bold text-slate-900">APPROVED BY</div>
            <div className="text-slate-600">Director / Estate Comptroller</div>
            <div className="text-[10px] text-slate-400 font-mono">AIIMS Executive Council</div>
          </div>
        </div>
      </div>
    </div>
  );
};
