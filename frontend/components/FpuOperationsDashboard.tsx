"use client";

import React, { useState, useEffect } from "react";
import { RotateCw, Plus, Activity, Zap, AlertTriangle, ShieldAlert } from "lucide-react";
import { fetchFpuDashboard, logFpuBatch } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import { PageHeader, SummaryStrip, Badge, EmptyState } from "./ui";

interface FpuOperationsDashboardProps {
  language?: Language;
}

function statusTone(status: string): "success" | "warning" | "danger" {
  if (status === "OPERATIONAL") return "success";
  if (status === "WARNING") return "warning";
  return "danger";
}

export const FpuOperationsDashboard: React.FC<FpuOperationsDashboardProps> = ({ language: propLanguage }) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const hi = language === "hi";
  const t = getTranslation(language);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState(false);
  const [isLoggingBatch, setIsLoggingBatch] = useState<boolean>(false);
  const [productName, setProductName] = useState<string>("");
  const [rawInputKg, setRawInputKg] = useState<number>(300);
  const [finishedYieldKg, setFinishedYieldKg] = useState<number>(275);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const res = await fetchFpuDashboard();
      setData(res);
    } catch (e) {
      console.error("FPU fetch error:", e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (finishedYieldKg > rawInputKg) {
      setSubmitError(hi ? "तैयार यील्ड कच्चे इनपुट से अधिक नहीं हो सकती।" : "Finished yield cannot exceed raw input.");
      return;
    }
    try {
      setSubmitting(true);
      await logFpuBatch({
        product_name: productName || "Processed Curry Base Batch",
        raw_material_input_kg: Number(rawInputKg),
        finished_output_kg: Number(finishedYieldKg),
      });
      setIsLoggingBatch(false);
      setProductName("");
      loadData();
    } catch (e: any) {
      setSubmitError(hi ? `बैच लॉग विफल: ${e.message}` : `Failed to log batch: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.fpuConsoleTitle}
        description={t.fpuConsoleSubtitle}
        actions={
          <>
            <button type="button" onClick={loadData} className="ui-btn ui-btn-ghost" aria-label={hi ? "रिफ्रेश" : "Refresh"}>
              <RotateCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button type="button" onClick={() => setIsLoggingBatch(true)} className="ui-btn ui-btn-primary">
              <Plus className="w-4 h-4" />
              {t.logBatchYieldBtn}
            </button>
          </>
        }
      />

      {/* Measured production totals — one unboxed strip */}
      <SummaryStrip
        items={[
          {
            label: t.yieldEfficiencyLabel,
            value: data?.overall_yield_efficiency != null ? `${data.overall_yield_efficiency}%` : "—",
            hint: t.acrossKitchenLines,
          },
          {
            label: t.rawInputMassLabel,
            value: data?.total_raw_processed_today_kg != null ? `${data.total_raw_processed_today_kg} kg` : "—",
            hint: t.preppedToday,
          },
          {
            label: t.materialTrimLossLabel,
            value: data?.total_waste_loss_today_kg != null ? `${data.total_waste_loss_today_kg} kg` : "—",
            hint: t.divertedCompost,
          },
          {
            label: t.downtimeAlertsLabel,
            value: data?.active_downtime_alerts ?? "—",
            hint: t.equipmentWarnings,
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Equipment health: flat continuous rows (M07) */}
        <section aria-label={hi ? "उपकरण स्वास्थ्य" : "Equipment health"} className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="ui-card-title flex items-center gap-2">
              <Activity className="w-4 h-4 text-[var(--aa-muted)]" />
              {hi ? "उपकरण एवं कोल्ड-रूम स्वास्थ्य" : "Equipment & cold-room health"}
            </h2>
            <span className="ui-meta">{data?.equipment_statuses?.length ?? 0} {hi ? "नोड" : "nodes"}</span>
          </div>

          <div className="ui-framed !p-0 overflow-hidden">
            {loading && !data ? (
              <div className="p-4 space-y-2.5" aria-busy="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-md bg-[var(--aa-panel)] animate-pulse" style={{ width: `${95 - i * 8}%` }} />
                ))}
              </div>
            ) : loadError ? (
              <EmptyState
                title={hi ? "डेटा लोड नहीं हुआ" : "Could not load data"}
                body={hi ? "सर्वर से संपर्क नहीं हो सका।" : "The server did not respond."}
                action={
                  <button type="button" className="ui-btn ui-btn-secondary" onClick={loadData}>
                    {hi ? "पुनः प्रयास" : "Retry"}
                  </button>
                }
              />
            ) : !data?.equipment_statuses?.length ? (
              <EmptyState
                title={hi ? "कोई उपकरण पंजीकृत नहीं" : "No equipment registered"}
                body={hi ? "निगरानी के लिए कोई नोड उपलब्ध नहीं है।" : "No monitored nodes are available."}
              />
            ) : (
              data.equipment_statuses.map((eq: any) => (
                <div key={eq.machine_id} className="px-4 py-3 border-b border-[var(--aa-line)] last:border-b-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[var(--aa-ink)] leading-5">{eq.machine_name}</div>
                      <div className="ui-meta">{eq.line_name}</div>
                    </div>
                    <Badge tone={statusTone(eq.status)} dot>
                      {eq.status === "OPERATIONAL"
                        ? hi ? "चालू" : "Operational"
                        : eq.status === "WARNING"
                        ? hi ? "चेतावनी" : "Warning"
                        : hi ? "डाउन" : "Down"}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mt-2.5 pt-2.5 border-t border-[var(--aa-line)]">
                    <div>
                      <span className="text-[11px] text-[var(--aa-muted)] block">{hi ? "अपटाइम" : "Uptime"}</span>
                      <span className="text-xs font-semibold text-[var(--aa-ink)] tabular-nums">{eq.uptime_percentage}%</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[var(--aa-muted)] block">{hi ? "तापमान" : "Temperature"}</span>
                      <span className="text-xs font-semibold text-[var(--aa-ink)] tabular-nums">
                        {eq.current_temp_c !== null ? `${eq.current_temp_c}°C` : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[var(--aa-muted)] block">{hi ? "बिजली" : "Power draw"}</span>
                      <span className="text-xs font-semibold text-[var(--aa-ink)] tabular-nums">{eq.power_draw_kwh} kWh</span>
                    </div>
                  </div>

                  {eq.spoilage_risk_alert ? (
                    <div className="mt-2 flex items-start gap-2 rounded-lg border border-[rgba(180,35,50,0.35)] bg-[rgba(180,35,50,0.05)] px-3 py-2 text-[12px] leading-[18px] text-[var(--aa-red)]">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{eq.spoilage_risk_alert}</span>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </section>

        {/* Energy anomalies: flat rows with one meaningful alert each */}
        <section aria-label={hi ? "ऊर्जा विसंगतियाँ" : "Energy anomalies"} className="lg:col-span-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="ui-card-title flex items-center gap-2">
              <Zap className="w-4 h-4 text-[var(--aa-muted)]" />
              {hi ? "कोल्ड-रूम ऊर्जा विसंगतियाँ" : "Cold-room energy anomalies"}
            </h2>
          </div>

          <div className="ui-framed !p-0 overflow-hidden">
            {!data?.energy_anomalies?.length ? (
              <EmptyState
                title={hi ? "कोई विसंगति नहीं" : "No anomalies recorded"}
                body={hi ? "सभी नोड अपेक्षित ऊर्जा सीमा के भीतर हैं।" : "All nodes are within their expected energy range."}
              />
            ) : (
              data.energy_anomalies.map((an: any) => {
                const elevated = an.variance_percentage > 10;
                return (
                  <div key={an.sensor_id} className="px-4 py-3 border-b border-[var(--aa-line)] last:border-b-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[14px] font-semibold text-[var(--aa-ink)] leading-5">{an.location}</span>
                      <span className={`ui-meta flex items-center gap-1.5 ${elevated ? "text-[var(--aa-red)] font-semibold" : ""}`}>
                        {elevated ? <AlertTriangle className="w-3.5 h-3.5" /> : null}
                        <span className="ui-numeric">+{an.variance_percentage.toFixed(1)}%</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 mt-1 ui-meta ui-numeric">
                      <span>{hi ? "वास्तविक" : "Actual"}: {an.actual_kwh} kWh</span>
                      <span>{hi ? "अपेक्षित" : "Expected"}: {an.expected_kwh} kWh</span>
                    </div>
                    <p className="ui-meta mt-1.5">
                      <strong className="font-semibold text-[var(--text-secondary)]">{hi ? "निदान" : "Diagnostic"}:</strong>{" "}
                      {an.cause_inference}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Log yield dialog */}
      {isLoggingBatch ? (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={hi ? "उत्पादन बैच लॉग करें" : "Log production batch yield"}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsLoggingBatch(false);
          }}
        >
          <div className="ui-overlay !rounded-[9px] max-w-md w-full p-6 space-y-4">
            <h2 className="ui-section-title">{hi ? "उत्पादन बैच यील्ड लॉग करें" : "Log production batch yield"}</h2>
            <form onSubmit={handleCreateBatch} className="space-y-4">
              <div>
                <label className="ui-label" htmlFor="fpu-product">
                  {hi ? "उत्पाद का नाम" : "Product name"}
                </label>
                <input
                  id="fpu-product"
                  type="text"
                  required
                  className="ui-input"
                  placeholder={hi ? "जैसे: सोना मसूरी स्टीम्ड राइस" : "e.g. Sona Masoori steamed rice"}
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="ui-label" htmlFor="fpu-raw">
                    {hi ? "कच्चा इनपुट (किग्रा)" : "Raw input (kg)"}
                  </label>
                  <input
                    id="fpu-raw"
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    className="ui-input ui-numeric"
                    value={rawInputKg}
                    onChange={(e) => setRawInputKg(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="ui-label" htmlFor="fpu-yield">
                    {hi ? "तैयार यील्ड (किग्रा)" : "Finished yield (kg)"}
                  </label>
                  <input
                    id="fpu-yield"
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    className="ui-input ui-numeric"
                    value={finishedYieldKg}
                    onChange={(e) => setFinishedYieldKg(Number(e.target.value))}
                  />
                </div>
              </div>

              {submitError ? (
                <p className="ui-field-error" role="alert">{submitError}</p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--aa-line)]">
                <button type="button" onClick={() => setIsLoggingBatch(false)} className="ui-btn ui-btn-secondary">
                  {hi ? "रद्द करें" : "Cancel"}
                </button>
                <button type="submit" disabled={submitting} className="ui-btn ui-btn-primary">
                  {submitting ? (hi ? "लॉग हो रहा है…" : "Logging…") : hi ? "बैच सहेजें" : "Save batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
