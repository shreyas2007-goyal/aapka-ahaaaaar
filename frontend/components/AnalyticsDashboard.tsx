"use client";

import React, { useState, useEffect } from "react";
import { RefreshCw, FileSpreadsheet, Shield, ClipboardList } from "lucide-react";
import { fetchTopMetrics, fetchAuditLogs, fetchB2BInsights } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import { PageHeader, SummaryStrip, EmptyState } from "./ui";

interface AnalyticsDashboardProps {
  language?: Language;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ language: propLanguage }) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const [metrics, setMetrics] = useState<any | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [b2bInsights, setB2bInsights] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setLoadError(false);
      const [m, logs, insights] = await Promise.all([
        fetchTopMetrics(),
        fetchAuditLogs(),
        fetchB2BInsights()
      ]);
      setMetrics(m);
      setAuditLogs(Array.isArray(logs) ? logs : []);
      setB2bInsights(insights);
    } catch (e: any) {
      console.error(e);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleExportCSV = () => {
    if (!auditLogs || auditLogs.length === 0) return;
    const headers = "ID,Event Type,Actor,Entity Type,Entity ID,New State,Timestamp\n";
    const rows = auditLogs.map(log =>
      `"${log.id}","${log.event_type}","${log.actor_name}","${log.entity_type}","${log.entity_id}","${log.new_state || ''}","${log.timestamp}"`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `aapka_aahar_audit_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hi = language === "hi";
  const num = (v: any, suffix = "") =>
    v == null ? "—" : `${Number(v).toLocaleString()}${suffix}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={hi ? "रिपोर्ट एवं प्रभाव" : "Reports & impact"}
        description={
          hi
            ? "मापे गए परिणाम, लागत, और ऑडिट रिकॉर्ड। CSV निर्यात ऑडिट टाइमलाइन को शामिल करता है।"
            : "Measured outcomes from live operations, the cost per rescued meal, and the immutable audit record. CSV export covers the audit timeline only."
        }
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={!auditLogs.length}
              className="ui-btn ui-btn-secondary"
              title={hi ? "ऑडिट टाइमलाइन CSV डाउनलोड करें" : "Download the audit timeline as CSV"}
            >
              <FileSpreadsheet className="w-4 h-4" />
              {t.export80gCsvBtn || (hi ? "CSV निर्यात" : "Export CSV")}
            </button>
            <button type="button" onClick={loadData} className="ui-btn ui-btn-ghost">
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              {hi ? "रिफ्रेश" : "Refresh"}
            </button>
          </>
        }
      />

      {/* Measured outcomes — unboxed summary strip */}
      <SummaryStrip
        items={[
          { label: hi ? "आज बचाए गए भोजन" : "Meals rescued today", value: num(metrics?.total_meals_rescued_today) },
          { label: hi ? "बचाया गया भोजन (kg)" : "Food waste avoided", value: num(metrics?.food_waste_avoided_kg, " kg"), hint: hi ? "लैंडफिल से बचाया" : "Diverted from landfill" },
          { label: hi ? "औसत पिकअप समय" : "Avg pickup time", value: metrics?.average_pickup_time_minutes == null ? "—" : `${metrics.average_pickup_time_minutes} min` },
          { label: hi ? "ऑडिट घटनाएँ" : "Audit events", value: num(auditLogs.length) },
        ]}
      />

      {/* Cost per meal — from the live insights API only; nothing is hardcoded */}
      {b2bInsights?.social_impact_roi ? (
        <section aria-label={hi ? "लागत सारांश" : "Cost summary"} className="space-y-3">
          <h3 className="ui-section-title">{hi ? "प्रति भोजन लागत एवं कर लाभ" : "Cost per meal & tax deduction"}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="ui-stat">
              <div className="ui-stat-label">{hi ? "कुल लॉजिस्टिक्स खर्च" : "Total logistics spent"}</div>
              <div className="ui-stat-value">₹{Number(b2bInsights.social_impact_roi.logistics_cost_inr ?? 0).toLocaleString()}</div>
              <div className="ui-stat-hint">{hi ? "ईवी कूरियर ईंधन एवं भुगतान" : "EV courier fuel & payouts"}</div>
            </div>
            <div className="ui-stat">
              <div className="ui-stat-label">{hi ? "प्रति भोजन लागत" : "Cost per meal rescued"}</div>
              <div className="ui-stat-value">₹{b2bInsights.social_impact_roi.cost_per_meal_rescued_inr ?? "—"}</div>
              <div className="ui-stat-hint">{hi ? "मापा गया औसत" : "Measured average"}</div>
            </div>
            <div className="ui-stat">
              <div className="ui-stat-label">{hi ? "80G कर बचत" : "Section 80G tax shield"}</div>
              <div className="ui-stat-value">₹{Number(b2bInsights.social_impact_roi.section_80g_tax_shield_inr ?? 0).toLocaleString()}</div>
              <div className="ui-stat-hint">{hi ? "आयकर अधिनियम कटौती" : "Income Tax Act deduction"}</div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Immutable audit trail */}
      <section aria-label={hi ? "ऑडिट टाइमलाइन" : "Audit timeline"} className="ui-framed overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[var(--text-muted)]" />
            <h3 className="ui-card-title">{hi ? "आपरेशन ऑडिट टाइमलाइन" : "Operations audit timeline"}</h3>
          </div>
          <span className="ui-meta ui-numeric">
            {hi ? `${auditLogs.length} घटनाएँ` : `${auditLogs.length} events`}
          </span>
        </div>

        {isLoading && !auditLogs.length ? (
          <div className="p-4 space-y-2.5" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-8 rounded bg-[var(--bg-surface-hover)] animate-pulse" style={{ width: `${90 - i * 8}%` }} />
            ))}
          </div>
        ) : auditLogs.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={hi ? "कोई ऑडिट घटना नहीं" : "No audit events yet"}
            body={
              loadError
                ? hi ? "ऑडिट रिकॉर्ड लोड नहीं हो सका।" : "The audit record could not be loaded."
                : hi ? "जैसे ही बैच स्थिति बदलेगी, घटनाएँ यहाँ दिखेंगी।" : "Events appear here as batch statuses change."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>{hi ? "समय" : "Time"}</th>
                  <th>{hi ? "घटना" : "Event"}</th>
                  <th>{hi ? "अभिनेता" : "Actor"}</th>
                  <th>{hi ? "एंटिटी" : "Entity"}</th>
                  <th>{hi ? "पिछली स्थिति" : "Previous state"}</th>
                  <th>{hi ? "नई स्थिति" : "New state"}</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="ui-numeric whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString(hi ? "hi-IN" : "en-IN", {
                        day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                      })}
                    </td>
                    <td className="cell-main">{String(log.event_type || "").replace(/_/g, " ").toLowerCase()}</td>
                    <td>{log.actor_name || (hi ? "सिस्टम" : "System")}</td>
                    <td className="ui-id">{log.entity_id}</td>
                    <td>{log.previous_state ? String(log.previous_state).replace(/_/g, " ").toLowerCase() : "—"}</td>
                    <td className="cell-main">{String(log.new_state || "").replace(/_/g, " ").toLowerCase()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
