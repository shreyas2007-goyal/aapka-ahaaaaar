"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Package,
  Download,
  RefreshCw,
  SearchX,
  PackageX,
  ArrowRight,
  QrCode,
  GitMerge,
  Truck,
  UtensilsCrossed,
  ChevronRight,
  MoreHorizontal,
  AlertTriangle,
  Route,
  Thermometer,
  ScanEye,
} from "lucide-react";
import { fetchBatches } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import {
  PageHeader,
  SummaryStrip,
  Badge,
  EmptyState,
  DetailList,
  SearchInput,
  FilterPopover,
  ActionMenu,
  type BadgeTone,
} from "./ui";

interface BatchListProps {
  onSelectBatchForAction?: (batchId: string, actionType: string) => void;
  onReportSurplus?: () => void;
  language?: Language;
  selectedLocation?: any;
}

const STATUS_FILTERS = ["REPORTED", "MATCHED", "DISPATCHED", "DELIVERED"];

/** Semantic dot colors (spec §G): matching=neutral, matched=green, transit=blue, reported=amber */
function statusDotColor(status: string): string {
  switch (status) {
    case "MATCHED":
    case "DELIVERED":
      return "#18764b";
    case "DISPATCHED":
    case "IN_TRANSIT":
      return "#295487";
    case "REPORTED":
      return "#b45309";
    case "REJECTED":
    case "CANCELLED":
      return "#b42332";
    default:
      return "#8b8581"; // MATCHING and unknown = neutral gray
  }
}

function statusTone(status: string): BadgeTone {
  switch (status) {
    case "DELIVERED":
      return "success";
    case "DISPATCHED":
    case "IN_TRANSIT":
      return "warning";
    case "MATCHED":
    case "MATCHING":
      return "progress";
    case "REPORTED":
      return "info";
    case "REJECTED":
    case "CANCELLED":
      return "danger";
    default:
      return "neutral";
  }
}

function statusLabel(status: string, t: any): string {
  if (status === "DISPATCHED" || status === "IN_TRANSIT") return t.statusInTransit || "In transit";
  if (status === "DELIVERED") return t.statusDelivered || "Delivered";
  if (status === "REPORTED") return "Reported";
  if (status === "MATCHED") return "Matched";
  if (status === "MATCHING") return "Matching";
    const words = status.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function humanizeEnum(value: string | null | undefined): string {
  if (!value) return "Not recorded";
  const map: Record<string, string> = {
    ELIGIBLE_FOR_RESCUE: "Eligible for rescue",
    SAFE_FOR_DISTRIBUTION: "Safe for distribution",
    NEEDS_REVIEW: "Needs review",
    UNSAFE: "Unsafe",
  };
  if (map[value]) return map[value];
  const words = value.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function fmtDateTime(iso: string | null | undefined, language: string): string {
  if (!iso) return language === "hi" ? "दर्ज नहीं" : "Not recorded";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return language === "hi" ? "दर्ज नहीं" : "Not recorded";
  return d.toLocaleString(language === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Honest remaining window: derived from the recorded deadline, never fabricated. */
function windowRemaining(b: any, language: string): string {
  if (b.status === "DELIVERED") return language === "hi" ? "पहुँच गया" : "Delivered";
  if (!b.rescue_deadline) return language === "hi" ? "दर्ज नहीं" : "Not recorded";
  const remainingMin = Math.round((new Date(b.rescue_deadline).getTime() - Date.now()) / 60000);
  if (remainingMin <= 0) return language === "hi" ? "समय बीत गया" : "Window passed";
  const h = Math.floor(remainingMin / 60);
  const m = remainingMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export const BatchList: React.FC<BatchListProps> = ({
  onSelectBatchForAction,
  onReportSurplus,
  language: propLanguage,
  selectedLocation,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const hi = language === "hi";

  const [batches, setBatches] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string[]>([]);

  const loadBatches = async (geoId?: string, city?: string) => {
    try {
      setIsLoading(true);
      setLoadError(false);
      const savedGeo = typeof window !== "undefined" ? localStorage.getItem("aapka_aahar_region") : undefined;
      const effectiveGeo = geoId || selectedLocation?.id || savedGeo || undefined;
      const effectiveCity = city || selectedLocation?.city || undefined;
      const data = await fetchBatches(undefined, effectiveGeo, effectiveCity);
      setBatches(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.error(e);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedLocation) {
      loadBatches(selectedLocation.id, selectedLocation.city);
    } else {
      loadBatches();
    }
    const handleRegionEvent = (e: any) => {
      const gId = e?.detail?.location?.id || e?.detail?.region;
      const c = e?.detail?.location?.city;
      loadBatches(gId, c);
    };
    window.addEventListener("regionChanged", handleRegionEvent);
    return () => window.removeEventListener("regionChanged", handleRegionEvent);
  }, [selectedLocation]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (statusFilter.length && !statusFilter.includes(b.status)) return false;
      if (!q) return true;
      return (
        String(b.id || "").toLowerCase().includes(q) ||
        String(b.food_name || "").toLowerCase().includes(q) ||
        String(b.donor_name || "").toLowerCase().includes(q)
      );
    });
  }, [batches, search, statusFilter]);

  const selected = useMemo(
    () => filtered.find((b) => b.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  const summary = useMemo(() => {
    const active = batches.filter((b) => ["REPORTED", "MATCHED", "DISPATCHED"].includes(b.status));
    const meals = active.reduce((s, b) => s + (b.estimated_meals || 0), 0);
    const delivered = batches.filter((b) => b.status === "DELIVERED").length;
    return { total: batches.length, active: active.length, meals, delivered };
  }, [batches]);

  const exportCsv = () => {
    const header = ["Batch ID", "Source", "Food item", "Quantity (meals)", "Status", "Reported", "Deadline"];
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((b) =>
      [b.id, b.donor_name, b.food_name, b.estimated_meals, b.status, b.reported_at, b.rescue_deadline]
        .map(esc)
        .join(",")
    );
    const blob = new Blob([[header.map(esc).join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aapka-aahar-batches.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const nextAction = (b: any) => {
    if (!b) return null;
    if (b.status === "REPORTED")
      return {
        label: t.matchBtn || "Match receivers",
        icon: GitMerge,
        run: () => onSelectBatchForAction?.(b.id, "matching"),
      };
    if (b.status === "MATCHED")
      return {
        label: t.dispatchCta || "Dispatch",
        icon: Truck,
        run: () => onSelectBatchForAction?.(b.id, "dispatch"),
      };
    if (b.status === "MATCHING")
      return {
        label: hi ? "मिलान देखें" : "View matching",
        icon: GitMerge,
        run: () => onSelectBatchForAction?.(b.id, "matching"),
      };
    return {
      label: t.passportBtn || "Food passport",
      icon: QrCode,
      run: () => onSelectBatchForAction?.(b.id, "passport"),
    };
  };

  const action = nextAction(selected);

  return (
    <div className="mt-8">
      {/* 1. Page title, context, primary action */}
      <PageHeader
        title={t.batchRegistryTitle || "Food batches"}
        description={
          language === "hi"
            ? "सभी बचाए गए भोजन के बैच — स्थिति, मात्रा और अगला कदम।"
            : "Every surplus food batch with its current status, quantity, and the next step to move it forward."
        }
        actions={
          <div className="flex items-center gap-2">
            <button type="button" className="ui-btn ui-btn-secondary" onClick={exportCsv} disabled={!filtered.length}>
              <Download className="w-4 h-4" />
              {language === "hi" ? "CSV निर्यात" : "Export CSV"}
            </button>
            {onReportSurplus ? (
              <button type="button" className="ui-btn ui-btn-primary" onClick={onReportSurplus}>
                {t.reportBtn || "Report surplus"}
              </button>
            ) : null}
          </div>
        }
      />

      {/* 2. Summary strip — 20-24px before metrics */}
      {!isLoading && !loadError && batches.length > 0 ? (
        <div className="mt-5">
          <SummaryStrip
            items={[
              { label: language === "hi" ? "कुल बैच" : "Total batches", value: summary.total },
              { label: language === "hi" ? "सक्रिय" : "Active", value: summary.active },
              {
                label: language === "hi" ? "पाइपलाइन में भोजन" : "Meals in pipeline",
                value: summary.meals.toLocaleString(),
              },
              { label: language === "hi" ? "पहुँचाए गए" : "Delivered", value: summary.delivered },
            ]}
          />
        </div>
      ) : null}

      {/* 3. Unified toolbar — 20-24px between metrics and toolbar */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={language === "hi" ? "बैच, भोजन या दाता खोजें…" : "Search batch, food, or donor…"}
          label={language === "hi" ? "बैच खोजें" : "Search batches"}
          className="w-full sm:w-80"
        />
        <FilterPopover
          label={language === "hi" ? "स्थिति" : "Status"}
          options={STATUS_FILTERS.map((s) => ({ value: s, label: statusLabel(s, t) }))}
          selected={statusFilter}
          onChange={setStatusFilter}
        />
        <button
          type="button"
          className="ui-btn ui-btn-secondary !min-h-[44px] !w-[44px] !px-0"
          onClick={() => loadBatches()}
          aria-label={t.refreshRegistry || "Refresh"}
          title={t.refreshRegistry || "Refresh"}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
        </button>
        {(search || statusFilter.length > 0) && (
          <button
            type="button"
            className="ui-btn ui-btn-ghost ui-btn-sm"
            onClick={() => {
              setSearch("");
              setStatusFilter([]);
            }}
          >
            {language === "hi" ? "फ़िल्टर हटाएँ" : "Reset"}
          </button>
        )}
      </div>

      {/* 4 + 5. Table and selected-batch detail — 16px between toolbar and table */}
      <div className="mt-4 flex flex-col xl:flex-row xl:items-start gap-6">
        <div className="min-w-0 flex-1">
          {isLoading ? (
            <div className="rounded-[16px] border border-[var(--aa-border)] bg-[var(--aa-surface)] p-4" aria-busy="true" aria-label="Loading batches">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-14 flex items-center px-3">
                  <div className="h-3.5 rounded bg-[var(--aa-hover)] animate-pulse" style={{ width: `${38 + (i % 3) * 14}%` }} />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-[16px] border border-[var(--aa-border)] bg-[var(--aa-surface)] p-4">
              <EmptyState
                icon={PackageX}
                title={language === "hi" ? "बैच लोड नहीं हो सके" : "Batches could not be loaded"}
                body={
                  language === "hi"
                    ? "सर्वर से संपर्क नहीं हो सका। दोबारा प्रयास करें।"
                    : "The server did not respond. Check the backend connection and try again."
                }
                action={
                  <button type="button" className="ui-btn ui-btn-secondary" onClick={() => loadBatches()}>
                    <RefreshCw className="w-4 h-4" />
                    {language === "hi" ? "पुनः प्रयास" : "Retry"}
                  </button>
                }
              />
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-[16px] border border-[var(--aa-border)] bg-[var(--aa-surface)] p-6">
              {batches.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title={language === "hi" ? "अभी कोई बैच नहीं" : "No food batches yet"}
                  body={
                    language === "hi"
                      ? "जब कोई अतिरिक्त भोजन रिपोर्ट किया जाएगा, तो वह यहाँ दिखेगा।"
                      : "When surplus food is reported it will appear here with its rescue window."
                  }
                  action={
                    onReportSurplus ? (
                      <button type="button" className="ui-btn ui-btn-primary" onClick={onReportSurplus}>
                        {t.reportBtn || "Report surplus"}
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <EmptyState
                  icon={SearchX}
                  title={language === "hi" ? "कोई मेल नहीं" : "No batches match"}
                  body={
                    language === "hi"
                      ? "खोज या स्थिति फ़िल्टर बदलकर देखें।"
                      : "Try a different search term or clear the status filters."
                  }
                  action={
                    <button
                      type="button"
                      className="ui-btn ui-btn-secondary"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter([]);
                      }}
                    >
                      {language === "hi" ? "फ़िल्टर हटाएँ" : "Clear filters"}
                    </button>
                  }
                />
              )}
            </div>
          ) : (
            <>
              {/* Desktop table — single surface, subtle outer border, 16px radius, continuous rows */}
              <div className="hidden md:block rounded-[16px] border border-[var(--aa-border)] bg-[var(--aa-surface)] overflow-x-auto shadow-none max-w-full">
                <table className="w-full min-w-[540px] border-collapse" style={{ fontFamily: "var(--font-ui), sans-serif" }}>
                  <colgroup>
                    <col style={{ width: "32%" }} />
                    <col style={{ width: "24%" }} />
                    <col style={{ width: "16%" }} />
                    <col style={{ width: "20%" }} />
                    <col style={{ width: "48px" }} />
                  </colgroup>
                  <thead>
                    <tr className="h-[40px] border-b border-[var(--aa-border)] bg-transparent">
                      <th
                        scope="col"
                        className="text-[12px] font-medium text-[var(--aa-text-secondary)] text-left px-4"
                      >
                        {language === "hi" ? "बैच" : "Batch"}
                      </th>
                      <th
                        scope="col"
                        className="text-[12px] font-medium text-[var(--aa-text-secondary)] text-left px-4"
                      >
                        {language === "hi" ? "स्रोत" : "Source"}
                      </th>
                      <th
                        scope="col"
                        className="text-[12px] font-medium text-[var(--aa-text-secondary)] text-right px-4"
                      >
                        {language === "hi" ? "मात्रा" : "Quantity"}
                      </th>
                      <th
                        scope="col"
                        className="text-[12px] font-medium text-[var(--aa-text-secondary)] text-left px-4"
                      >
                        {language === "hi" ? "स्थिति" : "Status"}
                      </th>
                      <th scope="col" className="w-[48px] min-w-[48px] px-2 text-right sticky right-0 bg-[var(--aa-surface)] z-10">
                        <span className="sr-only">{language === "hi" ? "विवरण" : "Details"}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((b) => {
                      const isSelected = selected?.id === b.id;
                      return (
                        <tr
                          key={b.id}
                          tabIndex={0}
                          aria-selected={isSelected}
                          onClick={() => setSelectedId(b.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedId(b.id);
                            }
                          }}
                          className={`cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--aa-accent)] -outline-offset-2 transition-colors duration-100 h-[64px] border-b border-[var(--aa-border)] last:border-b-0 ${
                            isSelected ? "bg-[var(--aa-selected)]" : "hover:bg-[var(--aa-hover)]"
                          }`}
                          style={isSelected ? { boxShadow: "inset 2px 0 0 var(--aa-accent)" } : undefined}
                        >
                          {/* Batch: Food name on top (medium weight), Batch ID underneath (smaller, muted) */}
                          <td className="px-4 py-2 align-middle">
                            <div className="flex items-center gap-1.5 max-w-[200px] lg:max-w-[260px]">
                              <span className="text-[14px] leading-5 font-medium text-[var(--aa-text-primary)] truncate">
                                {b.food_name}
                              </span>
                              {b.source_channel === "IVR_PHONE_CALL" && (
                                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300 shrink-0" title="Reported via IVR telephone intake">
                                  📞 IVR
                                </span>
                              )}
                            </div>
                            <div className="text-[12px] leading-[18px] font-normal text-[var(--aa-text-secondary)] mt-0.5">
                              {b.id}
                            </div>
                          </td>

                          {/* Source: Venue first, Diet underneath as ordinary secondary text */}
                          <td className="px-4 py-2 align-middle">
                            <div className="text-[14px] leading-5 font-normal text-[var(--aa-text-primary)] truncate max-w-[160px] lg:max-w-[220px]">
                              {b.donor_name || "—"}
                            </div>
                            <div className="text-[12px] leading-[18px] font-normal text-[var(--aa-text-secondary)] mt-0.5">
                              {b.vegetarian ? (language === "hi" ? "शाकाहारी" : "Vegetarian") : (language === "hi" ? "माँसाहारी" : "Non-vegetarian")}
                            </div>
                          </td>

                          {/* Quantity: Right-aligned tabular numerals on one line */}
                          <td className="px-4 py-2 align-middle text-right whitespace-nowrap">
                            <span className="text-[14px] leading-5 font-medium tabular-nums text-[var(--aa-text-primary)]">
                              {(b.estimated_meals ?? 0).toLocaleString()} {language === "hi" ? "भोजन" : "meals"}
                            </span>
                          </td>

                          {/* Status: Small semantic dot + readable status, optional secondary deadline */}
                          <td className="px-4 py-2 align-middle">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ background: statusDotColor(b.status) }}
                                aria-hidden="true"
                              />
                              <span className="text-[13px] leading-5 font-normal text-[var(--aa-text-primary)] whitespace-nowrap">
                                {statusLabel(b.status, t)}
                              </span>
                            </div>
                            <div className="text-[12px] leading-[18px] text-[var(--aa-text-secondary)] whitespace-nowrap mt-0.5">
                              {windowRemaining(b, language)}
                            </div>
                          </td>

                          {/* Action: Reserved 48px column with quiet chevron, pinned right so never hidden at 100% zoom */}
                          <td
                            className={`w-[48px] min-w-[48px] px-2 align-middle text-right sticky right-0 z-10 transition-colors ${
                              isSelected ? "bg-[var(--aa-selected)]" : "bg-[var(--aa-surface)]"
                            }`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--aa-text-secondary)] hover:text-[var(--aa-text-primary)] hover:bg-[var(--aa-hover)] transition-colors cursor-pointer"
                              onClick={() => setSelectedId(b.id)}
                              aria-label={`${language === "hi" ? "विवरण देखें" : "Open details for"} ${b.id}`}
                            >
                              <ChevronRight className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile list */}
              <div className="md:hidden rounded-[16px] border border-[var(--aa-border)] bg-[var(--aa-surface)] p-3 space-y-2">
                {filtered.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedId(b.id)}
                    className={`w-full text-left px-4 py-3 border-b border-[var(--aa-border)] last:border-b-0 transition-colors ${
                      selected?.id === b.id ? "bg-[var(--aa-selected)] shadow-[inset_2px_0_0_var(--aa-accent)]" : "hover:bg-[var(--aa-hover)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12px] text-[var(--aa-text-secondary)]">{b.id}</span>
                        {b.source_channel === "IVR_PHONE_CALL" && (
                          <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300">
                            📞 IVR
                          </span>
                        )}
                      </div>
                      <Badge tone={statusTone(b.status)} dot>
                        {statusLabel(b.status, t)}
                      </Badge>
                    </div>
                    <div className="text-[14px] font-medium text-[var(--aa-text-primary)] mt-1 truncate">
                      {b.food_name}
                    </div>
                    <div className="text-[12px] text-[var(--aa-text-secondary)] truncate mt-0.5">
                      {b.donor_name || "—"} · {(b.estimated_meals ?? 0).toLocaleString()} {t.mealsCountLabel || "meals"} ·{" "}
                      {windowRemaining(b, language)}
                    </div>
                  </button>
                ))}
              </div>

              {/* Selected batch detail — below the list on small screens */}
              {selected ? (
                <div className="xl:hidden mt-6">
                  <BatchDetail
                    batch={selected}
                    language={language}
                    t={t}
                    action={action}
                    onSelectBatchForAction={onSelectBatchForAction}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* Selected batch detail — 320px panel on desktop */}
        {selected ? (
          <aside className="hidden xl:block w-full xl:w-[320px] xl:max-w-[320px] shrink-0 min-w-0">
            <div className="sticky top-20">
              <BatchDetail
                batch={selected}
                language={language}
                t={t}
                action={action}
                onSelectBatchForAction={onSelectBatchForAction}
              />
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const WORKFLOW: { key: string; label: string; labelHi: string }[] = [
  { key: "REPORTED", label: "Reported", labelHi: "रिपोर्ट" },
  { key: "MATCHING", label: "Matching", labelHi: "मिलान" },
  { key: "MATCHED", label: "Matched", labelHi: "मेल" },
  { key: "DISPATCHED", label: "In transit", labelHi: "रास्ते में" },
  { key: "DELIVERED", label: "Delivered", labelHi: "पहुँच गया" },
];

function workflowIndex(status: string): number {
  const i = WORKFLOW.findIndex((w) => w.key === status);
  return i === -1 ? 0 : i;
}

const BatchDetail: React.FC<{
  batch: any;
  language: string;
  t: any;
  action: { label: string; icon: React.ComponentType<{ className?: string }>; run: () => void } | null;
  onSelectBatchForAction?: (batchId: string, actionType: string) => void;
}> = ({ batch: b, language, t, action, onSelectBatchForAction }) => {
  const hi = language === "hi";
  const Icon = action?.icon;
  const wfIdx = workflowIndex(b.status);
  const expired =
    b.status !== "DELIVERED" &&
    b.rescue_deadline &&
    new Date(b.rescue_deadline).getTime() < Date.now();

  return (
    <section
      aria-label={hi ? "बैच विवरण" : "Batch details"}
      className="rounded-[16px] border border-[var(--aa-line)] bg-[var(--aa-surface)] p-6"
      style={{ fontFamily: "var(--font-ui), var(--font-manrope), sans-serif" }}
    >
      {/* Top: batch ID + overflow menu */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-mono text-[var(--aa-muted)]">{b.id}</span>
        <ActionMenu
          triggerLabel={(hi ? "क्रियाएँ" : "Actions for") + " " + b.id}
          buttonClassName="ui-btn ui-btn-ghost ui-btn-sm"
          items={[
            {
              label: hi ? "रिसीवर मैच करें" : "Match receivers",
              icon: GitMerge,
              disabled: !["REPORTED", "MATCHED"].includes(b.status),
              onSelect: () => onSelectBatchForAction?.(b.id, "matching"),
            },
            {
              label: hi ? "CVRP मल्टी-ड्रॉप रूट" : "CVRP Multi-Drop Route",
              icon: Route,
              onSelect: () => onSelectBatchForAction?.(b.id, "cvrp"),
            },
            {
              label: hi ? "डिस्पैच करें" : "Dispatch Courier",
              icon: Truck,
              disabled: b.status !== "MATCHED",
              onSelect: () => onSelectBatchForAction?.(b.id, "dispatch"),
            },
            {
              label: hi ? "IoT कोल्ड चेन टेलीमेट्री" : "IoT Sensor Telemetry",
              icon: Thermometer,
              onSelect: () => onSelectBatchForAction?.(b.id, "iot"),
            },
            {
              label: hi ? "विज़न क्यूसी स्कैन" : "Vision QC Freshness Scan",
              icon: ScanEye,
              onSelect: () => onSelectBatchForAction?.(b.id, "vision"),
            },
            { type: "separator" },
            {
              label: hi ? "फूड पासपोर्ट (QR)" : "Food Passport (QR)",
              icon: QrCode,
              onSelect: () => onSelectBatchForAction?.(b.id, "passport"),
            },
          ]}
        />
      </div>

      {/* Main title + venue + diet text (not badge) */}
      <h3 className="text-[22px] leading-[29px] font-bold text-[var(--aa-ink)] font-heading mt-2">
        {b.food_name}
      </h3>
      <p className="text-[14px] leading-5 text-[var(--text-secondary)] mt-1">
        {b.donor_name || (hi ? "स्थान दर्ज नहीं" : "Venue not recorded")}
      </p>
      <p className="text-[13px] leading-5 text-[var(--aa-muted)] mt-0.5">
        {b.vegetarian ? (t.vegLabel || "Vegetarian") : (t.nonVegLabel || "Non-vegetarian")}
      </p>

      {/* Quantity group */}
      <div className="mt-5">
        <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--aa-muted)]">
          {hi ? "मात्रा" : "Quantity"}
        </div>
        <div className="flex items-baseline gap-2 mt-0.5">
          <span className="text-[36px] leading-[44px] font-bold text-[var(--aa-ink)] font-heading tracking-tight">
            {(b.estimated_meals ?? 0).toLocaleString()}
          </span>
          <span className="text-[14px] text-[var(--aa-muted)]">{t.mealsCountLabel || "meals"}</span>
        </div>
      </div>

      {/* Current status block */}
      <div className="mt-4 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: statusDotColor(b.status) }} aria-hidden />
        <span className="text-[13px] font-semibold text-[var(--aa-ink)]">{statusLabel(b.status, t)}</span>
        <span className="text-[12px] text-[var(--aa-muted)]">· {windowRemaining(b, language)}</span>
      </div>

      {/* Workflow tracker — real states only */}
      <ol className="mt-5 space-y-0">
        {WORKFLOW.map((w, i) => {
          const done = i < wfIdx;
          const current = i === wfIdx;
          return (
            <li key={w.key} className="flex items-stretch gap-3" aria-current={current ? "step" : undefined}>
              <div className="flex flex-col items-center pt-0.5" aria-hidden>
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center text-[9px] font-bold ${
                    done
                      ? "bg-[var(--aa-accent)] border-[var(--aa-accent)] text-black"
                      : current
                      ? "border-[var(--aa-accent)] text-[var(--aa-accent)]"
                      : "border-[var(--border-color-light)] text-[var(--aa-muted)]"
                  }`}
                >
                  {done ? "✓" : ""}
                </span>
                {i < WORKFLOW.length - 1 ? (
                  <span
                    className={`w-px flex-1 min-h-[16px] my-0.5 ${done ? "bg-[var(--aa-accent)]" : "bg-[var(--aa-line)]"}`}
                  />
                ) : null}
              </div>
              <span
                className={`text-[12px] leading-5 pb-3 ${
                  current ? "font-semibold text-[var(--aa-ink)]" : done ? "text-[var(--text-secondary)]" : "text-[var(--aa-muted)]"
                }`}
              >
                {hi ? w.labelHi : w.label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Contextual warning — quiet, factual */}
      {expired ? (
        <div className="mt-2 rounded-xl border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.06)] px-4 py-3" role="status">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--aa-red)]">
            <AlertTriangle className="w-4 h-4" aria-hidden />
            {hi ? "समय-सीमा समाप्त" : "Window passed"}
          </div>
          <p className="text-[12px] leading-[18px] text-[var(--text-secondary)] mt-1">
            {hi
              ? "इस बैच के लिए पिकअप/डिलीवरी विंडो समाप्त हो गई है।"
              : "The pickup/delivery window has passed for this batch."}
          </p>
        </div>
      ) : null}

      {/* Actions: content-width pill primary + quiet secondary links */}
      <div className="mt-6 flex flex-col items-start gap-3 w-full">
        {action ? (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold bg-[var(--aa-btn-bg)] text-[var(--aa-btn-text)] hover:opacity-90 active:scale-[0.98] transition-all shadow-sm w-full"
            onClick={action.run}
          >
            {Icon ? <Icon className="w-4 h-4" /> : null}
            <span>{action.label}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden />
          </button>
        ) : null}

        {/* Quick Cross-Navigation Grid */}
        <div className="w-full pt-2 border-t border-[var(--aa-line)]">
          <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--aa-muted)] mb-2">
            {hi ? "संबंधित मॉड्यूल में देखें" : "Related Modules"}
          </div>
          <div className="grid grid-cols-2 gap-1.5 w-full">
            <button
              type="button"
              className="px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--aa-ink)] hover:bg-[var(--aa-hover)] rounded-lg border border-[var(--aa-line)] transition-colors flex items-center gap-1.5 truncate cursor-pointer"
              onClick={() => onSelectBatchForAction?.(b.id, "matching")}
            >
              <GitMerge className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span className="truncate">{hi ? "स्मार्ट मिलान" : "Smart Matching"}</span>
            </button>
            <button
              type="button"
              className="px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--aa-ink)] hover:bg-[var(--aa-hover)] rounded-lg border border-[var(--aa-line)] transition-colors flex items-center gap-1.5 truncate cursor-pointer"
              onClick={() => onSelectBatchForAction?.(b.id, "cvrp")}
            >
              <Route className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="truncate">{hi ? "CVRP रूट" : "CVRP Route"}</span>
            </button>
            <button
              type="button"
              className="px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--aa-ink)] hover:bg-[var(--aa-hover)] rounded-lg border border-[var(--aa-line)] transition-colors flex items-center gap-1.5 truncate cursor-pointer"
              onClick={() => onSelectBatchForAction?.(b.id, "dispatch")}
            >
              <Truck className="w-3.5 h-3.5 text-purple-500 shrink-0" />
              <span className="truncate">{hi ? "कूरियर ट्रैकर" : "Courier Dispatch"}</span>
            </button>
            <button
              type="button"
              className="px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--aa-ink)] hover:bg-[var(--aa-hover)] rounded-lg border border-[var(--aa-line)] transition-colors flex items-center gap-1.5 truncate cursor-pointer"
              onClick={() => onSelectBatchForAction?.(b.id, "iot")}
            >
              <Thermometer className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">{hi ? "IoT टेलीमेट्री" : "IoT Sensor Probe"}</span>
            </button>
            <button
              type="button"
              className="px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--aa-ink)] hover:bg-[var(--aa-hover)] rounded-lg border border-[var(--aa-line)] transition-colors flex items-center gap-1.5 truncate cursor-pointer"
              onClick={() => onSelectBatchForAction?.(b.id, "vision")}
            >
              <ScanEye className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
              <span className="truncate">{hi ? "विज़न क्यूसी" : "Vision QC Freshness"}</span>
            </button>
            <button
              type="button"
              className="px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--aa-ink)] hover:bg-[var(--aa-hover)] rounded-lg border border-[var(--aa-line)] transition-colors flex items-center gap-1.5 truncate cursor-pointer"
              onClick={() => onSelectBatchForAction?.(b.id, "passport")}
            >
              <QrCode className="w-3.5 h-3.5 text-pink-500 shrink-0" />
              <span className="truncate">{hi ? "फूड पासपोर्ट" : "Food Passport QR"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Facts footnote */}
      <p className="text-[11px] leading-[16px] text-[var(--aa-muted)] mt-5">
        {hi
          ? "आहार, सुरक्षा, चैनल और एआई विश्वास मिलान व फूड पासपोर्ट में उपलब्ध हैं।"
          : "Diet, safety, channel, and AI confidence are available in Matching and the Food passport."}
      </p>
    </section>
  );
};
