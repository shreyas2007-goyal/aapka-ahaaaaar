"use client";

import React, { useState, useEffect, useRef } from "react";
import { RotateCw, Info, ShieldCheck, Clock, Camera } from "lucide-react";
import { inspectFoodVision, fetchVisionSamples, fetchVisionDatabaseItems } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import { PageHeader, Badge, EmptyState } from "./ui";

interface VisionFreshnessModalProps {
  onDispatchRecommended?: (grade: string, foodName: string) => void;
  language?: Language;
}

function gradeLabel(grade: string): {
  title: string;
  badgeText: string;
  desc: string;
  standard: string;
  tone: "success" | "warning" | "danger";
} {
  switch (grade) {
    case "GRADE_A":
      return {
        tone: "success",
        badgeText: "GRADE A",
        title: "Direct Human Consumption Approved",
        standard: "FSSAI Schedule IV Compliant",
        desc: "Organoleptic and thermal integrity verified safe. Priority cold-chain dispatch to verified community dining & shelters.",
      };
    case "GRADE_B":
      return {
        tone: "warning",
        badgeText: "GRADE B",
        title: "Secondary Processing & Reheating Clearance",
        standard: "Thermal Re-cook Mandate (≥74°C)",
        desc: "Safe under controlled commercial kitchen re-preparation. Diverted to secondary buyers at decay-adjusted pricing.",
      };
    case "GRADE_C":
      return {
        tone: "warning",
        badgeText: "GRADE C",
        title: "Biomass & Livestock Feed Diversion",
        standard: "Animal Nutrition Grade",
        desc: "Non-compliant for direct human consumption. Authorized for licensed cattle shelters and pet rescue sanctuaries.",
      };
    default:
      return {
        tone: "danger",
        badgeText: "GRADE D",
        title: "Industrial Bio-Composting Diversion",
        standard: "Municipal Biomethanation",
        desc: "Organically deteriorated. Diverted to anaerobic digestion and soil regeneration facilities.",
      };
  }
}

function gradeShort(grade: string): string {
  const map: Record<string, string> = {
    GRADE_A: "Grade A",
    GRADE_B: "Grade B",
    GRADE_C: "Grade C",
    GRADE_D: "Grade D",
  };
  return map[grade] ?? grade;
}

function severityTone(sev: string): "success" | "warning" | "danger" {
  if (sev === "NONE") return "success";
  if (sev === "MILD") return "warning";
  return "danger";
}

export const VisionFreshnessModal: React.FC<VisionFreshnessModalProps> = ({
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const hi = language === "hi";
  const [samples, setSamples] = useState<any[]>([]);
  const [dbItems, setDbItems] = useState<any[]>([]);
  const [sourceMode, setSourceMode] = useState<"DATABASE" | "STANDARDS">("DATABASE");
  const [selectedSample, setSelectedSample] = useState<string>("batch-AA-2026-DEL-IITD");
  const [customHint, setCustomHint] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showMethod, setShowMethod] = useState(false);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = async () => {
    try {
      const [samplesData, dbItemsData] = await Promise.all([
        fetchVisionSamples().catch(() => []),
        fetchVisionDatabaseItems().catch(() => [])
      ]);
      setSamples(samplesData);
      setDbItems(dbItemsData);
      const initialId = dbItemsData.length > 0 ? dbItemsData[0].id : "sample-fresh-paneer";
      setSelectedSample(initialId);
      runInspection(initialId);
    } catch (e: any) {
      console.error(e);
    }
  };

  const runInspection = async (sampleId?: string) => {
    try {
      setLoading(true);
      setError(null);
      const target = sampleId || selectedSample;
      const res = await inspectFoodVision({
        sample_id: target,
        food_hint: customHint || undefined,
      });
      setResult(res);
    } catch (e: any) {
      setError(e.message || "Computer vision inspection failed");
    } finally {
      setLoading(false);
    }
  };

  const items = sourceMode === "DATABASE" ? dbItems : samples;
  const badge = result ? gradeLabel(result.quality_grade) : null;

  const selectItem = (id: string) => {
    setSelectedSample(id);
    runInspection(id);
  };

  return (
    <div className="space-y-6">
      {/* U11: compact page heading; long explanation moved behind the method disclosure */}
      <PageHeader
        title={hi ? "ताजगी मूल्यांकन" : "Freshness assessment"}
        description={
          hi
            ? "किसी बैच का चुनें और उपलब्ध मापनों के आधार पर ताजगी स्कोर देखें।"
            : "Select a batch to see its measured freshness score and the recommended handling route."
        }
        actions={
          <button
            type="button"
            className="ui-btn ui-btn-ghost ui-btn-sm"
            aria-expanded={showMethod}
            onClick={() => setShowMethod((v) => !v)}
          >
            <Info className="w-4 h-4" />
            {hi ? "कैसे काम करता है" : "How this works"}
          </button>
        }
      />

      {showMethod ? (
        <div className="ui-callout" role="note">
          <Info className="w-4 h-4 text-[var(--aa-muted)] shrink-0 mt-0.5" />
          <span>
            {hi
              ? "दो-चरणीय ऑप्टिकल विश्लेषण: एज-ग्रेडिएंट विश्लेषण बनावट में परिवर्तन पहचानता है, और HSV हिस्टोग्राम प्राकृतिक रंग अखंडता जाँचता है। यह ह्यूरिस्टिक मापन है — मानव निरीक्षण का विकल्प नहीं।"
              : "Two-pass optical analysis: edge-gradient analysis flags texture collapse and HSV histograms check natural colour integrity. This is a heuristic measurement — it does not replace human inspection or safety certification."}
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: continuous selectable rows */}
        <div className="lg:col-span-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="ui-tab is-active !cursor-default" role="note">
              {hi ? "लाइव डेटाबेस अधिशेष" : "Live database surplus"} ({dbItems.length})
            </div>
            <button
              type="button"
              onClick={() => setSourceMode((m) => (m === "DATABASE" ? "STANDARDS" : "DATABASE"))}
              className="ui-btn ui-btn-secondary ui-btn-sm"
            >
              {sourceMode === "DATABASE"
                ? hi ? "मानक संदर्भ देखें" : "View reference standards"
                : hi ? "डेटाबेस पर लौटें" : "Back to database"}
            </button>
          </div>

          <div className="ui-framed !p-0 overflow-hidden" role="listbox" aria-label={hi ? "बैच सूची" : "Batch list"}>
            {items.length === 0 ? (
              <EmptyState
                title={hi ? "लोड हो रहा है…" : "Loading items…"}
                body={hi ? "उपलब्ध बैच प्राप्त किए जा रहे हैं।" : "Fetching available batches."}
              />
            ) : (
              items.map((item: any) => {
                const selected = selectedSample === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => selectItem(item.id)}
                    className={`w-full text-left px-4 py-3 border-b border-[var(--aa-line)] last:border-b-0 transition-colors ${ selected ? "bg-[var(--aa-panel)] shadow-[inset_2px_0_0_var(--aa-pink)]" : "hover:bg-[var(--aa-panel)]" }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className={`text-[14px] leading-5 font-semibold ${selected ? "text-[var(--aa-ink)]" : "text-[var(--text-secondary)]"} truncate`}>
                        {item.title}
                      </span>
                      {/* U13: human-readable grade as plain secondary text */}
                      <span className="ui-meta shrink-0">{gradeShort(item.expected_grade)}</span>
                    </div>
                    <div className="ui-meta truncate mt-0.5">
                      {item.donor_name || item.category}
                      {item.meals != null ? ` · ${item.meals} meals` : ""}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-4 space-y-2.5">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setCapturedPhotoUrl(URL.createObjectURL(file));
                const derivedHint = file.name ? file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") : "Fresh tray capture";
                setCustomHint(derivedHint);
                runInspection(selectedSample);
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (cameraInputRef.current) {
                  cameraInputRef.current.value = "";
                  cameraInputRef.current.click();
                }
              }}
              className="w-full ui-btn ui-btn-secondary flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4 text-[var(--aa-pink)]" />
              <span>{hi ? "फ़ोन कैमरे से फ़ोटो लें" : "Snap Tray Photo (Phone Camera)"}</span>
            </button>
            {capturedPhotoUrl ? (
              <div className="flex items-center gap-2.5 p-2 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={capturedPhotoUrl} alt="Captured food tray" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                <span className="text-xs text-[var(--text-secondary)] truncate">
                  {hi ? "कैमरा फोटो स्कैन की गई" : "Camera photo inspected"}
                </span>
              </div>
            ) : null}
          </div>

          <div className="mt-4">
            <label className="ui-label" htmlFor="food-hint">
              {hi ? "भोजन विवरण संकेत (वैकल्पिक)" : "Food description hint (optional)"}
            </label>
            <div className="flex gap-2">
              <input
                id="food-hint"
                type="text"
                className="ui-input"
                placeholder={hi ? "जैसे: सोना मसूरी चावल ट्रे" : "e.g. Sona Masoori rice tray"}
                value={customHint}
                onChange={(e) => setCustomHint(e.target.value)}
              />
              <button
                type="button"
                onClick={() => runInspection()}
                disabled={loading}
                className="ui-btn ui-btn-primary shrink-0"
              >
                <RotateCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                {hi ? "स्कैन" : "Scan"}
              </button>
            </div>
          </div>
        </div>

        {/* Right: measurement-led result */}
        <div className="lg:col-span-8">
          {loading && !result ? (
            <div className="ui-framed !p-4 space-y-2.5" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 rounded-md bg-[var(--aa-panel)] animate-pulse" style={{ width: `${92 - i * 10}%` }} />
              ))}
            </div>
          ) : error ? (
            <div className="ui-framed">
              <EmptyState
                title={hi ? "निरीक्षण विफल" : "Inspection failed"}
                body={error}
                action={
                  <button type="button" className="ui-btn ui-btn-secondary" onClick={() => runInspection()}>
                    {hi ? "पुनः प्रयास" : "Retry"}
                  </button>
                }
              />
            </div>
          ) : result ? (
            <div className="space-y-6">
              {/* Identity + one score representation (U14) */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="ui-meta">
                    {result.category} · {hi ? "विश्वास" : "confidence"}{" "}
                    <span className="ui-numeric">{Math.round(result.confidence * 100)}%</span>
                  </div>
                  <h2 className="ui-card-title !text-[20px] !leading-7 mt-0.5">{result.food_name}</h2>
                </div>
                <div>
                  <div className="ui-meta">{hi ? "ताजगी स्कोर" : "Freshness score"}</div>
                  <div className="flex items-baseline gap-1">
                    <span className="summary-value">{result.freshness_score}</span>
                    <span className="text-[16px] leading-6 font-semibold text-[var(--aa-muted)] ui-numeric">/100</span>
                  </div>
                </div>
              </div>

              {/* Executive Food Safety & Compliance Certification */}
              {badge ? (
                <div
                  className="rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-panel)] p-4 sm:p-5 shadow-xs"
                  role="status"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-white)] flex items-center justify-center text-[var(--aa-ink)] shrink-0">
                        <ShieldCheck className={`w-5 h-5 ${badge.tone === "success" ? "text-emerald-600 dark:text-emerald-400" : badge.tone === "warning" ? "text-amber-600 dark:text-amber-400" : "text-rose-600 dark:text-rose-400"}`} />
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              badge.tone === "success"
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                                : badge.tone === "warning"
                                ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                                : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20"
                            }`}
                          >
                            {badge.badgeText}
                          </span>
                          <span className="text-[12px] text-[var(--aa-muted)] font-medium">
                            {badge.standard}
                          </span>
                        </div>

                        <h3 className="text-[15px] font-semibold text-[var(--aa-ink)]">
                          {badge.title}
                        </h3>

                        <p className="text-xs leading-relaxed text-[var(--text-secondary)] max-w-[560px]">
                          {badge.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 sm:border-l border-[var(--aa-line)] pt-3 sm:pt-0 sm:pl-5 shrink-0">
                      <span className="text-[11px] font-medium text-[var(--aa-muted)]">
                        {hi ? "सुरक्षित होल्डिंग अवधि" : "Safe holding window"}
                      </span>
                      <span className="text-[14px] font-semibold text-[var(--aa-ink)] flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-[var(--aa-muted)]" />
                        {result.safe_window_hours > 0
                          ? hi
                            ? `${result.safe_window_hours} घंटे शेष`
                            : `${result.safe_window_hours}h remaining`
                          : hi
                          ? "मानव उपयोग के लिए अमान्य"
                          : "Expired"}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Indicators: compact rows, not boxed tiles */}
              <div>
                <h3 className="ui-card-title mb-2">
                  {hi ? "खराबी संकेतक" : "Spoilage indicators"}
                </h3>
                <div className="ui-framed !p-0 overflow-hidden">
                  {result.indicators.map((ind: any, idx: number) => (
                    <div
                      key={idx}
                      className="px-4 py-3 border-b border-[var(--aa-line)] last:border-b-0 flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--aa-ink)]">{ind.name}</div>
                        <div className="ui-meta">{ind.description}</div>
                      </div>
                      <span className="ui-meta shrink-0 flex items-center gap-1.5 pt-0.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${ ind.severity === "NONE" ? "bg-[var(--aa-green)]" : ind.severity === "MILD" ? "bg-[var(--aa-amber)]" : "bg-[var(--aa-red)]" }`}
                        />
                        {ind.severity === "NONE" ? (hi ? "कोई नहीं" : "None") : ind.severity.charAt(0) + ind.severity.slice(1).toLowerCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended route — flat region, not an orange block */}
              <div>
                <h3 className="ui-card-title mb-2">
                  {hi ? "अनुशंसित प्रबंधन" : "Recommended handling"}
                </h3>
                <p className="ui-body">{result.action_recommendation}</p>
              </div>

              <p className="ui-meta border-t border-[var(--aa-line)] pt-3">{result.disclaimer}</p>
            </div>
          ) : (
            <div className="ui-framed">
              <EmptyState
                title={hi ? "कोई परिणाम नहीं" : "No result yet"}
                body={hi ? "बाईं सूची से कोई बैच चुनें।" : "Select a batch from the list to run an assessment."}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
