"use client";

import React, { useState, useEffect } from "react";
import {
  Layers,
  Sparkles,
  CheckCircle2,
  Building,
  MapPin,
  ArrowRight,
  Shield,
  HelpCircle,
  Truck,
  Check,
  AlertCircle,
  ChefHat,
  Plus,
  RotateCw,
  ChevronDown,
} from "lucide-react";
import { fetchMatches, executeAllocation, fetchBatches, createDispatch } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import { PageHeader } from "./ui";

interface MatchingViewProps {
  batchId?: string;
  onAllocationConfirmed?: () => void;
  language?: Language;
  onNavigateTab?: (tab: string) => void;
}

export const MatchingView: React.FC<MatchingViewProps> = ({
  batchId: propBatchId = "AA-2026-00081",
  onAllocationConfirmed,
  language: propLanguage,
  onNavigateTab,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const [selectedBatchId, setSelectedBatchId] = useState<string>(propBatchId);
  const [availableBatches, setAvailableBatches] = useState<any[]>([]);
  const [matchData, setMatchData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedExplanation, setExpandedExplanation] = useState<string | null>(null);
  const [isAllocating, setIsAllocating] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [addedTopUpMeals, setAddedTopUpMeals] = useState<number>(0);
  const [activeTopUpLabel, setActiveTopUpLabel] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<"PLATFORM_DELIVERY" | "NGO_SELF_PICKUP" | "THIRD_PARTY_PICKUP">("PLATFORM_DELIVERY");

  useEffect(() => {
    fetchBatches()
      .then((data) => {
        if (Array.isArray(data)) setAvailableBatches(data);
      })
      .catch((e) => console.error("Could not load batch options:", e));
  }, []);

  useEffect(() => {
    if (propBatchId) {
      setSelectedBatchId(propBatchId);
    }
  }, [propBatchId]);

  const loadMatches = async (targetId = selectedBatchId) => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const data = await fetchMatches(targetId);
      setMatchData(data);
    } catch (e: any) {
      const msg = e.message || "";
      if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
        setErrorMessage(
          language === "hi"
            ? "सर्वर से संपर्क नहीं हो सका (Backend Server Disconnected)। बैकएंड रीस्टार्ट होने के कारण कनेक्शन कट गया था।"
            : "Unable to connect to backend server. The server was restarting or disconnected."
        );
      } else {
        setErrorMessage(msg || (language === "hi" ? "प्राप्तकर्ता मिलान गणना विफल" : "Failed to calculate receiver matches"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMatches(selectedBatchId);
  }, [selectedBatchId]);

  const handleConfirmAllocation = async () => {
    if (!matchData) return;
    try {
      setIsAllocating(true);
      setErrorMessage(null);

      const items = matchData.matches
        .filter((m: any) => m.suggested_allocation_meals > 0)
        .map((m: any) => ({
          receiver_id: m.receiver_id,
          meals: m.suggested_allocation_meals,
        }));

      await executeAllocation(selectedBatchId, items);
      try {
        await createDispatch(selectedBatchId, "vol-01", deliveryMode);
      } catch (dispErr) {
        // Handled gracefully if dispatch task exists
      }

      const modeLabel =
        deliveryMode === "PLATFORM_DELIVERY"
          ? (language === "hi" ? "हमारे द्वारा डिलीवरी (शुल्क लागू)" : "Delivery by Us (Charges Apply)")
          : deliveryMode === "NGO_SELF_PICKUP"
          ? (language === "hi" ? "एनजीओ स्वयं पिकअप (मुफ्त)" : "NGO Self Pick-up (Free)")
          : (language === "hi" ? "थर्ड-पार्टी कूरियर" : "Third-Party Courier");

      setSuccessBanner(
        language === "hi"
          ? `आवंटन सफल! ${items.length} आश्रयों में भोजन आवंटित किया गया। डिलीवरी मोड: ${modeLabel}।`
          : `Allocation confirmed! Portioned across ${items.length} receivers. Delivery Mode: ${modeLabel}. Ready for dispatch.`
      );
      if (onAllocationConfirmed) onAllocationConfirmed();
    } catch (e: any) {
      const msg = e.message || "";
      if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
        setErrorMessage(
          language === "hi"
            ? "सर्वर से संपर्क नहीं हो सका (Backend Server Disconnected)। कृपया पुनः प्रयास करें।"
            : "Unable to reach server. Please ensure backend is running and retry."
        );
      } else {
        setErrorMessage(msg || (language === "hi" ? "आवंटन पुष्टि विफल" : "Failed to confirm allocation"));
      }
    } finally {
      setIsAllocating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={language === "hi" ? "रिसीवर मैचिंग एवं आवंटन" : "Matching & allocation"}
        description={
          language === "hi"
            ? "बैच के लिए सबसे उपयुक्त रिसीवर चुनें — दूरी, मांग, क्षमता और वाहन उपलब्धता के आधार पर।"
            : "Choose the best-suited receivers for a batch, ranked by demand, distance, capacity, and vehicle availability. Confirm an allocation to move it to dispatch."
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {onNavigateTab && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateTab("cvrp")}
                  className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
                >
                  {language === "hi" ? "CVRP रूट" : "CVRP Route"}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("dispatch")}
                  className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
                >
                  {language === "hi" ? "डिस्पैच" : "Dispatch"}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("iot")}
                  className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
                >
                  {language === "hi" ? "IoT टेलीमेट्री" : "IoT Sensor"}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("batches")}
                  className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
                >
                  {language === "hi" ? "बैच सूची" : "Batches"}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => loadMatches(selectedBatchId)}
              disabled={isLoading}
              className="ui-btn ui-btn-secondary"
            >
              <RotateCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              <span>{isLoading ? t.reScoring : t.reRun7Factor}</span>
            </button>
          </div>
        }
      />

      <div className="ui-card p-5">
        {/* Batch Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
          <div>
            <label htmlFor="matching-batch-select" className="ui-meta block mb-1">
              {t.activeBatchIdLabel}
            </label>
            <div className="relative">
              <select
                id="matching-batch-select"
                value={selectedBatchId}
                onChange={(e) => {
                  setSelectedBatchId(e.target.value);
                  setSuccessBanner(null);
                  setErrorMessage(null);
                }}
                className="w-full appearance-none pr-8 pl-3 py-1.5 bg-[var(--aa-white)] border border-[var(--aa-line)] hover:border-[var(--aa-input-line)] focus:border-[var(--aa-pink)] focus:ring-1 focus:ring-[var(--aa-pink)] rounded-lg text-xs font-semibold text-[var(--aa-ink)] truncate cursor-pointer transition-colors"
                title="Select Food Surplus Batch to Match"
              >
                {availableBatches.length > 0 ? (
                  availableBatches.map((b) => (
                    <option key={b.id} value={b.id} className="bg-[var(--aa-white)] text-[var(--aa-ink)]">
                      {b.id} — {b.food_name ? b.food_name.slice(0, 32) : b.donor_name || "Surplus"} ({b.estimated_meals}m)
                    </option>
                  ))
                ) : (
                  <option value={selectedBatchId}>{selectedBatchId}</option>
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--aa-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
          <div>
            <span className="ui-meta block">{t.availableMealsLabel}</span>
            <span className="text-[var(--text-main)] font-semibold ui-numeric">
              {matchData?.available_meals ?? 80} {t.mealsCountLabel}
            </span>
          </div>
          <div>
            <span className="ui-meta block">{t.matchedAllocationLabel}</span>
            <span className="text-[#15803d] dark:text-[#34d399] font-semibold ui-numeric">
              {matchData?.suggested_total_allocated ?? 80} {t.mealsCountLabel} (100%)
            </span>
          </div>
          <div>
            <span className="ui-meta block">{t.unallocatedSurplusLabel}</span>
            <span className="text-[var(--text-main)] font-semibold ui-numeric">
              {matchData?.unallocated_meals ?? 0} {t.mealsCountLabel}
            </span>
          </div>
        </div>

        {/* Multi-Donor Top-Up & Cloud Kitchen Co-Collection Tool */}
        <div className="mt-4 pt-3 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="flex items-center space-x-2">
            <ChefHat className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <span>
              <b>{t.multiDonorTopUpTitle}</b> {t.multiDonorTopUpDesc}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                if (addedTopUpMeals === 35) {
                  setAddedTopUpMeals(0);
                  setActiveTopUpLabel(null);
                } else {
                  setAddedTopUpMeals(35);
                  setActiveTopUpLabel(language === "hi" ? "रेबेल क्लाउड हब (+35 भोजन - बिरयानी एवं रोल)" : "Rebel Foods Cloud Hub (+35 Meals - Biryani & Wraps)");
                }
              }}
              className={`px-2.5 py-1 rounded border text-xs font-bold transition-all flex items-center space-x-1 ${ addedTopUpMeals === 35 ? "bg-emerald-600 text-white border-emerald-500" : "bg-surfaceHover hover:bg-darkBorder text-emerald-400 border-emerald-500/40" }`}
            >
              <Plus className="w-3 h-3" />
              <span>{addedTopUpMeals === 35 ? `${t.topUpAppliedBadge} (+35)` : t.topUpRebelBtn}</span>
            </button>

            <button
              onClick={() => {
                if (addedTopUpMeals === 25) {
                  setAddedTopUpMeals(0);
                  setActiveTopUpLabel(null);
                } else {
                  setAddedTopUpMeals(25);
                  setActiveTopUpLabel(language === "hi" ? "सैफ्रन बिस्ट्रो (+25 भोजन - पनीर एवं रोटियां)" : "The Saffron Bistro (+25 Meals - Paneer & Rotis)");
                }
              }}
              className={`px-2.5 py-1 rounded border text-xs font-bold transition-all flex items-center space-x-1 ${ addedTopUpMeals === 25 ? "bg-emerald-600 text-white border-emerald-500" : "bg-surfaceHover hover:bg-darkBorder text-amber-400 border-amber-500/40" }`}
            >
              <Plus className="w-3 h-3" />
              <span>{addedTopUpMeals === 25 ? `${t.topUpAppliedBadge} (+25)` : t.topUpSaffronBtn}</span>
            </button>
          </div>
        </div>

        {activeTopUpLabel && (
          <div className="mt-2 p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center justify-between">
            <span>
              ✓ <b>{t.multiDonorRouteActive}</b> {(matchData?.available_meals ?? 80) + addedTopUpMeals} {t.mealsCountLabel}.
            </span>
            <span className="text-[12px] font-bold bg-emerald-500/20 px-2 py-0.5 rounded">
              {t.coCollectionOptimized}
            </span>
          </div>
        )}
      </div>

      {successBanner && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/25 text-xs text-emerald-800 dark:text-emerald-300 flex items-center space-x-2 animate-fadeIn shadow-xs">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-50/80 dark:bg-rose-950/25 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => loadMatches(selectedBatchId)}
            className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/50 dark:hover:bg-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold rounded-lg transition-colors flex-shrink-0"
          >
            {language === "hi" ? "पुनः प्रयास करें" : "Retry"}
          </button>
        </div>
      )}

      {/* Ranked Receivers Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-textMuted">
          {t.rankedReceiversTitle}
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {matchData?.matches?.map((match: any, idx: number) => {
            const isExpanded = expandedExplanation === match.receiver_id;
            const isAllocated = match.suggested_allocation_meals > 0;

            return (
              <div
                key={match.receiver_id}
                className={`px-4 py-3.5 border-b border-[var(--aa-line)] last:border-b-0 transition-colors ${ isAllocated ? "bg-[var(--aa-white)]" : "opacity-75" }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  {/* Left Column: Organization Details */}
                  <div className="space-y-1.5 flex-1 min-w-[240px]">
                    <div className="flex items-center space-x-2">
                      <span className="w-6 h-6 rounded-none bg-surfaceHover border border-darkBorder flex items-center justify-center text-xs font-bold text-textPrimary">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h4 className="font-sans font-bold text-base text-textPrimary">
                        {match.receiver_name}
                      </h4>
                      <span className="ui-meta">{match.organization_type}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-textMuted pt-1">
                      <span className="flex items-center space-x-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span className="text-textSecondary">{match.distance_km} {t.kmAwayLabel}</span>
                      </span>
                      <span className="text-darkBorder">|</span>
                      <span>{t.demandLabel} <b className="text-textPrimary">{match.demand_meals} {t.mealsCountLabel}</b></span>
                      <span className="text-darkBorder">|</span>
                      <span>{t.capacityLabel} <b className="text-textPrimary">{match.capacity_meals}</b></span>
                      <span className="text-darkBorder">|</span>
                      <span className="flex items-center space-x-1 text-statusGreen">
                        <Truck className="w-3.5 h-3.5" />
                        <span>{match.has_vehicle ? t.vehicleReadyLabel : t.volunteerNeededLabel}</span>
                      </span>
                    </div>
                  </div>

                  {/* Middle Column: Suggested Multi-Receiver Allocation */}
                  <div className="text-right min-w-[130px]">
                    <span className="ui-meta block">
                      {t.suggestedAllocationLabel}
                    </span>
                    <span className="text-[20px] leading-7 font-bold text-[var(--aa-ink)] ui-numeric">
                      {match.suggested_allocation_meals} <span className="text-[12px] font-semibold text-[var(--aa-muted)]">{t.mealsCountLabel}</span>
                    </span>
                    <span className="ui-meta block">
                      {Math.round((match.suggested_allocation_meals / (matchData.available_meals || 80)) * 100)}% {t.pctOfTotalLabel}
                    </span>
                  </div>

                  {/* Right Column: Match Score & Explainability Toggle */}
                  <div className="flex flex-col items-end justify-between">
                    <div className="text-right">
                      <span className="text-[12px] text-textMuted block">{t.matchScoreLabel}</span>
                      <span className="text-[20px] leading-7 font-bold text-[var(--aa-ink)] ui-numeric">
                        {match.match_score}
                        <span className="text-xs text-textMuted"> / 100</span>
                      </span>
                    </div>

                    <button
                      onClick={() =>
                        setExpandedExplanation(isExpanded ? null : match.receiver_id)
                      }
                      className="mt-2 text-xs text-[var(--text-secondary)] hover:text-[var(--aa-ink)] dark:hover:text-white hover:underline flex items-center space-x-1"
                    >
                      <HelpCircle className="w-3 h-3" />
                      <span>{isExpanded ? t.hideBreakdownBtn : t.whyThisMatchBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Explainability Scoring Radar / Breakdown Panel */}
                {isExpanded && (
                  <div className="mt-4 pt-3 border-t border-darkBorder bg-[var(--aa-panel)]/70 border border-[var(--aa-line)] rounded-xl p-3 animate-fadeIn">
                    <div className="text-xs font-bold text-[var(--text-secondary)] mb-2">
                      {t.whyThisMatchHeader}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
                      {Object.entries(match.score_breakdown).map(([label, val]: any) => (
                        <div key={label} className="bg-surface p-2 border border-darkBorder">
                          <span className="text-[12px] text-textMuted block truncate">{label}</span>
                          <span className="text-sm font-bold text-textPrimary">{val} / 100</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Delivery Mode Selection: Delivery by us (charges apply), NGO self pickup, Third party pickup */}
      <div className="ui-card p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--aa-line)]/50 pb-2.5">
          <div>
            <h3 className="text-sm font-bold text-[var(--aa-ink)] flex items-center gap-2">
              <span>🚚 {language === "hi" ? "डिलीवरी एवं परिवहन विकल्प चुनें" : "Select Delivery & Transport Method"}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200">
                {language === "hi" ? "3 विकल्प" : "3 Options"}
              </span>
            </h3>
            <p className="text-xs text-[var(--aa-muted)] mt-0.5">
              {language === "hi"
                ? "भोजन प्रेषण हेतु अपना पसंदीदा डिलीवरी विकल्प चुनें:"
                : "Choose how the rescued food should be transported to recipient shelters:"}
            </p>
          </div>
          <div className="text-xs font-semibold text-[var(--aa-ink)]">
            {deliveryMode === "PLATFORM_DELIVERY" && (language === "hi" ? "शुल्क: ₹75 (हमारे द्वारा डिलीवरी - चार्ज लागू)" : "Fee: ₹75 (Delivery by Us - Charges Apply)")}
            {deliveryMode === "NGO_SELF_PICKUP" && (language === "hi" ? "शुल्क: ₹0 (मुफ्त - एनजीओ स्वयं पिकअप)" : "Fee: ₹0 (Free - NGO Self Pick-up)")}
            {deliveryMode === "THIRD_PARTY_PICKUP" && (language === "hi" ? "शुल्क: ~₹140 (थर्ड पार्टी कूरियर)" : "Fee: ~₹140 (Third-Party Courier)")}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Option 1: Delivery by Us */}
          <button
            type="button"
            onClick={() => setDeliveryMode("PLATFORM_DELIVERY")}
            className={`p-3.5 rounded-xl border-2 transition-all text-left flex flex-col justify-between gap-2 cursor-pointer ${
              deliveryMode === "PLATFORM_DELIVERY"
                ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 shadow-xs"
                : "border-[var(--aa-line)] hover:border-blue-300 bg-[var(--aa-workspace)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                {language === "hi" ? "हमारे द्वारा डिलीवरी" : "Delivery by Us"}
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200">
                {language === "hi" ? "चार्ज लागू (₹75)" : "Charges Apply (₹75)"}
              </span>
            </div>
            <p className="text-xs text-[var(--aa-muted)]">
              {language === "hi"
                ? "समर्पित टाटा ऐस ईवी फ्लीट, कैम्ब्रो इंसुलेटेड तापमान निगरानी।"
                : "Dedicated Tata Ace EV fleet with monitored Cambro insulated boxes."}
            </p>
          </button>

          {/* Option 2: NGO Self Pickup */}
          <button
            type="button"
            onClick={() => setDeliveryMode("NGO_SELF_PICKUP")}
            className={`p-3.5 rounded-xl border-2 transition-all text-left flex flex-col justify-between gap-2 cursor-pointer ${
              deliveryMode === "NGO_SELF_PICKUP"
                ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-xs"
                : "border-[var(--aa-line)] hover:border-emerald-300 bg-[var(--aa-workspace)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {language === "hi" ? "एनजीओ स्वयं पिकअप" : "NGO Self Pick-up"}
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">
                {language === "hi" ? "मुफ्त (Free)" : "Free (₹0)"}
              </span>
            </div>
            <p className="text-xs text-[var(--aa-muted)]">
              {language === "hi"
                ? "आश्रय का अपना वाहन/स्वयंसेवक दाता के पते से सीधे भोजन प्राप्त करता है।"
                : "Shelter dispatches their own volunteer or vehicle to donor venue."}
            </p>
          </button>

          {/* Option 3: Third Party Pickup */}
          <button
            type="button"
            onClick={() => setDeliveryMode("THIRD_PARTY_PICKUP")}
            className={`p-3.5 rounded-xl border-2 transition-all text-left flex flex-col justify-between gap-2 cursor-pointer ${
              deliveryMode === "THIRD_PARTY_PICKUP"
                ? "border-purple-600 bg-purple-50/70 dark:bg-purple-950/40 shadow-xs"
                : "border-[var(--aa-line)] hover:border-purple-300 bg-[var(--aa-workspace)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
                {language === "hi" ? "थर्ड-पार्टी पिकअप" : "Third-Party Pick-up"}
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200">
                ~₹140
              </span>
            </div>
            <p className="text-xs text-[var(--aa-muted)]">
              {language === "hi"
                ? "डनजो / पोर्टर / स्विगी कूरियर ऑन-डिमांड एपीआई द्वारा 15 मिनट में।"
                : "Dunzo / Porter / Swiggy on-demand courier dispatch via API."}
            </p>
          </button>
        </div>
      </div>

      {/* Suggested Allocation Summary & Confirmation */}
      <div className="ui-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-blue-400 font-bold mb-1">
            {t.confirmAllocationTitle}
          </div>
          <div className="text-sm text-textPrimary">
            {t.allocationDescription}
          </div>
          <div className="text-[12px] text-textMuted mt-0.5">
            {t.allocationCapacityMet}
          </div>
        </div>

        <button
          onClick={handleConfirmAllocation}
          disabled={isAllocating}
          className="ui-btn ui-btn-primary"
        >
          <Check className="w-4 h-4" />
          <span>{isAllocating ? t.lockingAllocation : t.confirmAllocationBtn}</span>
        </button>
      </div>
    </div>
  );
};
