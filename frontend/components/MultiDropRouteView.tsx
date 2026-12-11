"use client";

import React, { useState, useEffect } from "react";
import { Truck, MapPin, RotateCw, Navigation } from "lucide-react";
import { optimizeMultiDropRoute } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import { PageHeader, SummaryStrip, Badge, EmptyState } from "./ui";

interface MultiDropRouteViewProps {
  language?: Language;
  onNavigateTab?: (tab: string) => void;
}

const REGIONS = ["Delhi NCR", "Haldwani / Nainital"] as const;

export const MultiDropRouteView: React.FC<MultiDropRouteViewProps> = ({ language: propLanguage, onNavigateTab }) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const hi = language === "hi";
  const t = getTranslation(language);
  const [route, setRoute] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<string>("Delhi NCR");

  const loadRoute = async (region = selectedRegion) => {
    try {
      setLoading(true);
      setLoadError(false);
      const data = await optimizeMultiDropRoute({
        vehicle_id: region === "Delhi NCR" ? "VAN-NCR-04" : "VAN-UK-02",
        capacity_meals: region === "Delhi NCR" ? 600 : 450,
        include_secondary: true,
        region: region,
      });
      setRoute(data);
    } catch (e) {
      console.error(e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoute(selectedRegion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRegion]);

  const stopTone = (type: string) =>
    type === "PICKUP" ? "progress" : type === "DROP_NGO" ? "success" : "warning";

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.cvrpTitle}
        description={t.cvrpSubtitle}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {onNavigateTab && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateTab("dispatch")}
                  className="ui-btn ui-btn-primary ui-btn-sm text-xs"
                >
                  {language === "hi" ? "कूरियर डिस्पैच" : "Courier Dispatch"}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("matching")}
                  className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
                >
                  {language === "hi" ? "स्मार्ट मैचिंग" : "Smart Match"}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("clusters")}
                  className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
                >
                  {language === "hi" ? "क्लस्टर्स" : "Clusters"}
                </button>
              </>
            )}
            <div className="ui-segments">
              {REGIONS.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  className={`ui-tab ${selectedRegion === reg ? "is-active" : ""}`}
                  aria-pressed={selectedRegion === reg}
                  onClick={() => setSelectedRegion(reg)}
                >
                  {reg}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => loadRoute(selectedRegion)}
              className="ui-btn ui-btn-ghost"
              aria-label={hi ? "रिफ्रेश" : "Refresh"}
              title={hi ? "रिफ्रेश" : "Refresh"}
            >
              <RotateCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        }
      />

      {route ? (
        <SummaryStrip
          items={[
            { label: t.assignedFleet, value: route.vehicle_id, hint: `${t.fleetCapacity}: ${route.vehicle_capacity_meals} ${t.mealsCountLabel}` },
            {
              label: t.totalStopsDistance,
              value: `${route.total_stops} ${hi ? "ठहराव" : "stops"}`,
              hint: `${route.total_distance_km} ${hi ? "किमी" : "km"} · ${t.estimatedMinutes} ${route.total_duration_minutes} ${hi ? "मिनट" : "min"}`,
            },
            { label: t.fuelCo2Saved, value: `${route.co2_logistics_saved_kg} ${t.metricUnitsKg}`, hint: t.clusteredRouteOpt },
          ]}
        />
      ) : null}

      {/* Stop sequence — ordered list from the route API; schematic, not a map claim */}
      <section aria-label={t.waypointsSequenceTitle} className="space-y-3">
        <h2 className="ui-card-title flex items-center gap-2">
          <Navigation className="w-4 h-4 text-[var(--aa-muted)]" />
          {t.waypointsSequenceTitle}
        </h2>

        {loading && !route ? (
          <div className="ui-framed !p-4 space-y-2.5" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 rounded-md bg-[var(--aa-panel)] animate-pulse" style={{ width: `${94 - i * 8}%` }} />
            ))}
          </div>
        ) : loadError ? (
          <div className="ui-framed">
            <EmptyState
              title={hi ? "मार्ग उपलब्ध नहीं" : "Route unavailable"}
              body={hi ? "रूट इंजन से संपर्क नहीं हो सका। दोबारा प्रयास करें।" : "The route engine did not respond. Try again."}
              action={
                <button type="button" className="ui-btn ui-btn-secondary" onClick={() => loadRoute(selectedRegion)}>
                  {hi ? "पुनः प्रयास" : "Retry"}
                </button>
              }
            />
          </div>
        ) : !route?.stops?.length ? (
          <div className="ui-framed">
            <EmptyState
              title={hi ? "कोई स्टॉप नहीं" : "No stops in this region"}
              body={hi ? "इस क्षेत्र में कोई सक्रिय बैच नहीं है।" : "There are no active batches for the selected region."}
            />
          </div>
        ) : (
          <div className="ui-framed !p-0 overflow-hidden">
            {route.stops.map((stop: any) => (
              <div
                key={stop.stop_number}
                className="px-4 py-3.5 border-b border-[var(--aa-line)] last:border-b-0 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[12px] shrink-0 ${
                      stop.stop_type === "PICKUP"
                        ? "bg-[var(--aa-pink)] text-white"
                        : stop.stop_type === "DROP_NGO"
                        ? "bg-[var(--aa-green)] text-white"
                        : "bg-[var(--aa-amber)] text-white"
                    }`}
                    aria-hidden
                  >
                    {stop.stop_number}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--aa-ink)] text-[14px] leading-5">{stop.location_name}</span>
                      <Badge tone={stopTone(stop.stop_type)}>
                        {stop.stop_type === "PICKUP"
                          ? t.stopTypePickup
                          : stop.stop_type === "DROP_NGO"
                          ? t.stopTypeDropNgo
                          : t.stopTypeDropSecondary}
                      </Badge>
                    </div>
                    <div className="ui-meta mt-0.5 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3" /> {stop.address}
                    </div>
                    <div className="text-[13px] leading-5 text-[var(--text-secondary)] mt-1">{stop.instructions}</div>
                  </div>
                </div>

                <div className="flex items-center gap-5 text-right shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-[var(--aa-line)]">
                  <div>
                    <div className="ui-meta">{t.etaWindowLabel}</div>
                    <div className="text-[13px] font-semibold text-[var(--aa-ink)] ui-numeric">
                      {stop.estimated_arrival_time}{" "}
                      <span className="text-[var(--aa-muted)] font-medium">({stop.drive_time_minutes}{hi ? "मि" : "m"})</span>
                    </div>
                  </div>

                  <div>
                    <div className="ui-meta">{t.batchDeltaLabel}</div>
                    <div className={`text-[13px] font-semibold ui-numeric ${stop.meals_action > 0 ? "text-[var(--aa-pink)]" : "text-[var(--aa-green)]"}`}>
                      {stop.meals_action > 0 ? `+${stop.meals_action}` : stop.meals_action} {t.mealsCountLabel}
                    </div>
                  </div>

                  {/* Truthful payload meter: allocated quantity / vehicle capacity */}
                  <div className="hidden sm:block w-28">
                    <div className="ui-meta">{t.payloadLabel}</div>
                    <div className="text-[13px] font-semibold text-[var(--aa-ink)] ui-numeric">
                      {stop.cumulative_payload_meals} / {route.vehicle_capacity_meals}
                    </div>
                    <div className="aa-meter mt-1" role="progressbar" aria-label="Vehicle payload" aria-valuemin={0} aria-valuemax={route.vehicle_capacity_meals} aria-valuenow={stop.cumulative_payload_meals}>
                      <span
                        className="aa-meter-fill"
                        style={{ width: `${Math.min(100, Math.round((stop.cumulative_payload_meals / (route.vehicle_capacity_meals || 1)) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
