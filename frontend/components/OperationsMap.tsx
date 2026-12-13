"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  MapPin,
  Maximize2,
  Layers as LayersIcon,
  Navigation,
  Building,
  Users,
  Clock,
  ArrowRight,
  Shield,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Layers,
  Map as MapIcon,
  Compass,
  Flame,
  Truck,
  Check,
  Sparkles,
  PlusCircle,
  HelpCircle,
} from "lucide-react";
import { fetchGeoSummary, fetchOperationalMap } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import { GeoLocationItem, DEFAULT_LOCATIONS } from "./LocationPicker";

export type RegionKey = "haldwani" | "nainital" | "delhi" | "all";

interface MapEntity {
  id: string;
  name: string;
  type: "DONOR" | "RECEIVER" | "VOLUNTEER";
  address: string;
  locality?: string;
  lat: number;
  lng: number;
  status: string;
  meals?: number;
  detail: string;
  phone?: string;
  batch_id?: string | null;
}

interface MapCluster {
  id: string;
  name: string;
  lat: number;
  lng: number;
  active_rescues: number;
  meals: number;
  type: string;
}

interface OperationsMapProps {
  topMetrics?: any;
  activeBatch?: any;
  onSelectBatch?: (batchId: string) => void;
  theme?: "light" | "dark";
  selectedRegion?: RegionKey;
  selectedLocation?: GeoLocationItem | null;
  onRegionChange?: (region: RegionKey) => void;
  onLocationChange?: (location: GeoLocationItem) => void;
  onNavigateTab?: (tab: string) => void;
  language?: Language;
}

export const OperationsMap: React.FC<OperationsMapProps> = ({
  topMetrics,
  activeBatch: propActiveBatch,
  onSelectBatch,
  theme = "light",
  selectedRegion: propRegion,
  selectedLocation,
  onRegionChange,
  onLocationChange,
  onNavigateTab,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);

  // Active geographic target
  const activeGeo: GeoLocationItem =
    selectedLocation ||
    DEFAULT_LOCATIONS[propRegion || "haldwani"] ||
    DEFAULT_LOCATIONS.haldwani;

  const [mapData, setMapData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState<MapEntity | null>(null);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  // Map layer filter toggles
  const [layers, setLayers] = useState<Record<string, boolean>>({
    DONOR: true,
    VOLUNTEER: true,
    RECEIVER: true,
  });
  const [layersOpen, setLayersOpen] = useState(false);

  const mapNodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const tileRef = useRef<any>(null);
  const markerLayerRef = useRef<any>(null);
  const routeRef = useRef<any>(null);
  const lastTargetIdRef = useRef<string>("");

  // Fetch operational map data from backend
  const loadMapData = async (isManualChange = false) => {
    try {
      if (isManualChange) setIsLoading(true);
      const data = await fetchOperationalMap(
        activeGeo.id,
        activeGeo.city,
        activeGeo.state_name,
        activeGeo.zoom
      );
      setMapData(data);
    } catch (err) {
      console.error("Failed to load operational map data", err);
    } finally {
      if (isManualChange) setIsLoading(false);
    }
  };

  useEffect(() => {
    setSelectedEntity(null);
    loadMapData(true);
  }, [activeGeo.id, activeGeo.city, activeGeo.state_name]);

  // Periodic polling every 15s to keep live markers fresh
  useEffect(() => {
    const timer = setInterval(() => {
      loadMapData(false);
    }, 15000);
    return () => clearInterval(timer);
  }, [activeGeo.id]);

  // Handle map initialization and marker/tile updates
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !mapNodeRef.current) return;

      const centerCoord: [number, number] =
        (mapData?.center && Array.isArray(mapData.center) && mapData.center.length === 2)
          ? mapData.center
          : mapData?.region?.center || [activeGeo.latitude, activeGeo.longitude];
      const targetZoom = mapData?.zoom || mapData?.region?.zoom || activeGeo.zoom || 14;

      if (!mapRef.current) {
        if ((mapNodeRef.current as any)?._leaflet_id) {
          (mapNodeRef.current as any)._leaflet_id = undefined;
        }
        try {
          const map = L.map(mapNodeRef.current, {
            center: centerCoord,
            zoom: targetZoom,
            zoomControl: false,
            attributionControl: true,
          });
          mapRef.current = map;
        } catch (e) {
          console.warn("Leaflet container initialization caught:", e);
        }
      }
      const map = mapRef.current;
      if (!map) return;

      // Only re-center viewport when geographic selection changes
      if (lastTargetIdRef.current !== activeGeo.id) {
        lastTargetIdRef.current = activeGeo.id;
        map.setView(centerCoord, targetZoom, { animate: true });
      }

      // Keyless high-performance tiles: OSM standard (light) and Esri World Dark Gray (dark)
      const lightUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
      const darkUrl =
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";

      if (tileRef.current) tileRef.current.remove();
      tileRef.current =
        theme === "dark"
          ? L.tileLayer(darkUrl, {
              maxZoom: 19,
              attribution:
                "Tiles &copy; Esri — Source: USGS Intermap, GIS User Community",
            }).addTo(map)
          : L.tileLayer(lightUrl, {
              maxZoom: 19,
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            }).addTo(map);

      // Clear existing markers and routes
      if (markerLayerRef.current) markerLayerRef.current.remove();
      const group = L.layerGroup();

      const colors: Record<string, string> = {
        DONOR: "#C92F63",
        VOLUNTEER: "#0284C7",
        RECEIVER: "#18764B",
      };

      // 1. Render Macro Clusters if in cluster/national view
      if ((mapData?.is_clustered || mapData?.is_cluster_view) && Array.isArray(mapData.clusters)) {
        mapData.clusters.forEach((c: MapCluster) => {
          const clusterIcon = L.divIcon({
            className: "custom-cluster-badge",
            html: `
              <div style="
                background: linear-gradient(135deg, #C92F63, #A61B4D);
                color: #FFFFFF;
                border-radius: 20px;
                padding: 4px 10px;
                font-family: system-ui, -apple-system, sans-serif;
                font-size: 11px;
                font-weight: 600;
                display: flex;
                align-items: center;
                gap: 6px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.35);
                border: 2px solid #FFFFFF;
                cursor: pointer;
                white-space: nowrap;
              ">
                <span style="font-weight: 700;">${c.name}</span>
                <span style="background: rgba(255,255,255,0.25); border-radius: 12px; padding: 1px 6px; font-size: 10px;">
                  ${c.meals} meals
                </span>
              </div>
            `,
            iconAnchor: [45, 14],
          });

          const m = L.marker([c.lat, c.lng], { icon: clusterIcon });
          m.on("click", () => {
            const rawId = c.id.replace("hub-", "");
            if (DEFAULT_LOCATIONS[rawId] && onLocationChange) {
              onLocationChange(DEFAULT_LOCATIONS[rawId]);
            }
          });
          group.addLayer(m);
        });
      }

      // 2. Render Individual Entities (Donors, Shelters, Couriers)
      if (Array.isArray(mapData?.entities)) {
        mapData.entities
          .filter((e: MapEntity) => layers[e.type])
          .forEach((e: MapEntity) => {
            const markerColor = colors[e.type] ?? "#C92F63";
            const radius = e.type === "DONOR" ? 8 : 6.5;

            const m = L.circleMarker([e.lat, e.lng], {
              radius,
              color: "#FFFFFF",
              weight: 2,
              fillColor: markerColor,
              fillOpacity: 0.95,
            });

            m.bindTooltip(
              `<div style="font-family: system-ui; font-size: 12px; font-weight: 600; padding: 2px 4px;">
                ${e.name}
                ${e.locality ? `<div style="font-size: 10px; color: #666; font-weight: normal;">${e.locality}</div>` : ""}
              </div>`,
              { direction: "top", offset: [0, -8] }
            );

            m.on("click", () => setSelectedEntity(e));
            group.addLayer(m);
          });
      }

      group.addTo(map);
      markerLayerRef.current = group;

      // 3. Render Route Polylines (Authentic Road Geometry via OSRM)
      if (routeRef.current) {
        routeRef.current.remove();
        routeRef.current = null;
      }
      if (Array.isArray(mapData?.routes) && mapData.routes.length >= 2) {
        const waypoints = mapData.routes.map((p: any) => `${p.lng},${p.lat}`).join(";");
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${waypoints}?overview=full&geometries=geojson`;

        fetch(osrmUrl)
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (cancelled) return;
            const coords = data?.routes?.[0]?.geometry?.coordinates;
            if (Array.isArray(coords) && coords.length > 0) {
              const latLngs: [number, number][] = coords.map((c: [number, number]) => [c[1], c[0]]);
              if (routeRef.current) routeRef.current.remove();
              routeRef.current = L.polyline(latLngs, {
                color: theme === "dark" ? "#8B7CFF" : "#6554D8",
                weight: 3,
                opacity: 0.9,
                lineCap: "round",
                lineJoin: "round",
              }).addTo(map);
            }
          })
          .catch(() => {
            // When road routing service is unavailable, omit straight lines that pretend to be driving routes.
          });
      }

      map.invalidateSize();
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {}
        mapRef.current = null;
      }
    };
  }, [mapData, layers, theme]);

  // Fit route bounds
  const fitRoute = () => {
    const map = mapRef.current;
    if (!map) return;
    if (Array.isArray(mapData?.routes) && mapData.routes.length >= 2) {
      const pts: [number, number][] = mapData.routes.map((p: any) => [
        p.lat,
        p.lng,
      ]);
      map.fitBounds(
        [
          [
            Math.min(...pts.map((p) => p[0])),
            Math.min(...pts.map((p) => p[1])),
          ],
          [
            Math.max(...pts.map((p) => p[0])),
            Math.max(...pts.map((p) => p[1])),
          ],
        ],
        { padding: [50, 50] }
      );
    } else if (mapData?.center && Array.isArray(mapData.center) && mapData.center.length === 2) {
      map.setView(mapData.center, mapData.zoom || 14);
    } else if (mapData?.region?.center) {
      map.setView(mapData.region.center, mapData.region.zoom || 14);
    }
  };

  const entitiesList = Array.isArray(mapData?.entities) ? mapData.entities : [];
  const layerCounts: Record<string, number> = {
    DONOR: entitiesList.filter((e: any) => e.type === "DONOR").length,
    VOLUNTEER: entitiesList.filter((e: any) => e.type === "VOLUNTEER").length,
    RECEIVER: entitiesList.filter((e: any) => e.type === "RECEIVER").length,
  };

  const layerMeta: Record<string, { label: string; color: string }> = {
    DONOR: { label: language === "hi" ? "दाता" : "Donors", color: "#C92F63" },
    VOLUNTEER: {
      label: language === "hi" ? "कूरियर" : "Couriers",
      color: "#0284C7",
    },
    RECEIVER: {
      label: language === "hi" ? "आश्रय" : "Shelters",
      color: "#18764B",
    },
  };

  const activeBatchInfo = mapData?.active_batch;
  const hasCoverage = mapData?.has_operational_coverage !== false;

  return (
    <div className="space-y-4">
      {/* Location heading with contextual state & verified coverage badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-[8px] bg-[var(--aa-pink-tint)] flex items-center justify-center text-[var(--aa-pink)]">
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <div>
            <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--aa-ink)]">
              {mapData?.scope_name || mapData?.region?.name || activeGeo.name}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--text-muted)] mt-0.5">
              <span>{mapData?.subtitle || mapData?.region?.subtitle || activeGeo.secondary_text || "Geographic Operations"}</span>
            </div>
          </div>
        </div>

        {/* Operational Corridor Metrics summary */}
        {mapData?.metrics && (
          <div className="hidden sm:flex items-center gap-4 text-[12px] font-semibold text-[var(--aa-ink)]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--aa-pink)]" />
              <span>
                {mapData.metrics.active_rescues}{" "}
                <span className="text-[var(--text-muted)] font-normal">
                  active
                </span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {mapData.metrics.meals_being_rescued}{" "}
                <span className="text-[var(--text-muted)] font-normal">
                  meals
                </span>
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Map Canvas: 8 Cols Desktop */}
        <div className="lg:col-span-8 min-w-0">
          <div className="relative rounded-[20px] overflow-hidden border border-[var(--aa-line)] h-[420px] sm:h-[520px] shadow-sm isolate z-10">
            <div
              ref={mapNodeRef}
              className="w-full h-full bg-[var(--aa-panel)]"
            />

            {/* Layer Filter Popover (top-right, contained ~16px from map edges) */}
            <div className="absolute top-4 right-4 z-20">
              <button
                type="button"
                className="ui-btn ui-btn-secondary !min-h-[36px] !px-3 shadow-md"
                aria-expanded={layersOpen}
                aria-haspopup="dialog"
                onClick={() => setLayersOpen((o) => !o)}
              >
                <LayersIcon className="w-4 h-4" />
                {language === "hi" ? "परतें" : "Layers"}
              </button>
              {layersOpen && (
                <div
                  role="dialog"
                  aria-label={
                    language === "hi" ? "मानचित्र परतें" : "Map layers"
                  }
                  className="ui-overlay animate-fadeIn absolute right-0 top-[calc(100%+6px)] w-56 p-3 shadow-xl z-30"
                >
                  <div className="ui-meta mb-2">
                    {language === "hi"
                      ? "दिखाए जाने वाले स्थान"
                      : "Places shown on the map"}
                  </div>
                  {Object.keys(layerMeta).map((k) => (
                    <label
                      key={k}
                      className="flex items-center gap-2.5 py-1.5 px-1 rounded-md hover:bg-[var(--aa-panel)] cursor-pointer text-[13px] text-[var(--text-secondary)]"
                    >
                      <input
                        type="checkbox"
                        checked={!!layers[k]}
                        onChange={() =>
                          setLayers((l) => ({ ...l, [k]: !l[k] }))
                        }
                        className="w-4 h-4 accent-[var(--aa-pink)]"
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ background: layerMeta[k].color }}
                      />
                      <span className="flex-1">{layerMeta[k].label}</span>
                      <span className="ui-meta ui-numeric">
                        {layerCounts[k] || 0}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Clean Legend for marker categories */}
            <div className="absolute bottom-3 left-3 z-10 max-w-[calc(100%-64px)] bg-[var(--aa-surface)]/95 backdrop-blur-sm border border-[var(--aa-border)] rounded-[10px] px-2.5 py-1.5 shadow-md flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--aa-text-secondary)] font-medium">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C92F63]" />
                <span>{language === "hi" ? "पिकअप (दाता)" : "Pickup (Donor)"}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]" />
                <span>{language === "hi" ? "कूरियर" : "Courier"}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#18764B]" />
                <span>{language === "hi" ? "गंतव्य (आश्रय)" : "Destination"}</span>
              </div>
              {Array.isArray(mapData?.routes) && mapData.routes.length >= 2 && (
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-0.5 rounded-full bg-[#8B7CFF]" />
                  <span>{language === "hi" ? "सड़क मार्ग" : "Road Route"}</span>
                </div>
              )}
            </div>

            {/* Reset / Fit Route Button (bottom-right) */}
            <button
              type="button"
              onClick={fitRoute}
              title={language === "hi" ? "पूरा मार्ग दिखाएँ" : "Fit route"}
              aria-label={language === "hi" ? "पूरा मार्ग दिखाएँ" : "Fit route"}
              className="absolute bottom-4 right-4 z-20 ui-btn ui-btn-secondary !min-h-[36px] !w-9 !px-0 shadow-md"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Selected Entity / Active Rescue / Honest Empty State: 4 Cols Desktop */}
        <aside
          className="lg:col-span-4 min-w-0 w-full"
          aria-live="polite"
        >
          {selectedEntity ? (
            /* Selected Map Entity Card */
            <div className="ui-card space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="ui-meta">
                    {selectedEntity.type === "DONOR"
                      ? language === "hi"
                        ? "दाता (Donor)"
                        : "Donor Venue"
                      : selectedEntity.type === "VOLUNTEER"
                      ? language === "hi"
                        ? "कूरियर (Courier)"
                        : "Active Courier"
                      : language === "hi"
                      ? "आश्रय (Shelter)"
                      : "Receiving Shelter"}
                  </span>
                  <h3 className="ui-section-title mt-0.5">
                    {selectedEntity.name}
                  </h3>
                  {selectedEntity.locality && (
                    <span className="text-[11px] font-medium text-[var(--aa-pink)]">
                      Locality: {selectedEntity.locality}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="ui-btn ui-btn-ghost ui-btn-sm"
                  aria-label={language === "hi" ? "बंद करें" : "Close details"}
                  onClick={() => setSelectedEntity(null)}
                >
                  ✕
                </button>
              </div>

              <p className="text-[13px] leading-5 text-[var(--text-secondary)]">
                {selectedEntity.address}
              </p>
              <p className="text-[13px] leading-5 text-[var(--text-secondary)] bg-[var(--aa-offwhite)] dark:bg-[#202025] p-2 rounded-[8px]">
                {selectedEntity.detail}
              </p>

              {selectedEntity.phone && (
                <div className="text-[12px] text-[var(--text-muted)] font-mono">
                  Direct Line: {selectedEntity.phone}
                </div>
              )}

              <div className="ui-meta ui-id">
                {selectedEntity.lat.toFixed(4)}°N,{" "}
                {selectedEntity.lng.toFixed(4)}°E
              </div>

              <div className="space-y-2 pt-1">
                {selectedEntity.batch_id && onSelectBatch && (
                  <button
                    type="button"
                    className="ui-btn ui-btn-primary w-full"
                    onClick={() => {
                      onSelectBatch(selectedEntity.batch_id!);
                      onNavigateTab?.("batches");
                    }}
                  >
                    View Active Batch {selectedEntity.batch_id}
                  </button>
                )}
                {selectedEntity.type === "DONOR" && (
                  <button
                    type="button"
                    className="ui-btn ui-btn-secondary w-full"
                    onClick={() => onNavigateTab?.("report")}
                  >
                    {language === "hi" ? "अतिरिक्त भोजन रिपोर्ट करें" : "Report Surplus from Venue"}
                  </button>
                )}
                {selectedEntity.type === "RECEIVER" && (
                  <button
                    type="button"
                    className="ui-btn ui-btn-secondary w-full"
                    onClick={() => onNavigateTab?.("receivers")}
                  >
                    {language === "hi" ? "प्राप्तकर्ता मांग पोर्टल खोलें" : "Open Receiver Demand Portal"}
                  </button>
                )}
                {selectedEntity.type === "VOLUNTEER" && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      className="ui-btn ui-btn-primary w-full text-xs"
                      onClick={() => onNavigateTab?.("dispatch")}
                    >
                      {language === "hi" ? "डिस्पैच ट्रैक करें" : "Track Courier"}
                    </button>
                    <button
                      type="button"
                      className="ui-btn ui-btn-secondary w-full text-xs"
                      onClick={() => onNavigateTab?.("cvrp")}
                    >
                      {language === "hi" ? "CVRP रूट" : "CVRP Route"}
                    </button>
                  </div>
                )}
                <a
                  href={`https://www.google.com/maps?q=${selectedEntity.lat},${selectedEntity.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ui-btn ui-btn-secondary w-full flex items-center justify-center gap-1.5"
                >
                  {language === "hi" ? "मैप्स में खोलें" : "Open in Maps"}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : !hasCoverage ? (
            /* Honest Empty State for Unserved Regions */
            <div className="ui-card space-y-4 text-center py-6 px-4">
              <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[var(--aa-text-secondary)] flex items-center justify-center mx-auto">
                <Compass className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-[15px] font-bold text-[var(--aa-ink)]" style={{ fontFamily: "var(--font-heading)" }}>
                  No active rescues in {activeGeo.name}
                </h3>
                <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">
                  {mapData?.message || `${activeGeo.name} has no active emergency rescues or registered partner donors at this time.`}
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab?.("report")}
                  className="ui-btn ui-btn-primary w-full flex items-center justify-center gap-1.5 text-[13px]"
                >
                  <PlusCircle className="w-4 h-4" />
                  {language === "hi" ? "अतिरिक्त भोजन रिपोर्ट करें" : `Report surplus in ${activeGeo.name}`}
                </button>
              </div>
            </div>
          ) : (
            /* Selected Rescue Detail Panel - Adaptive Light / Dark Mode */
            <div
              className="rounded-[22px] p-5 sm:p-6 transition-all shadow-sm dark:shadow-xl border border-[var(--aa-line)] dark:border-white/10 bg-white dark:bg-[#1C1C1F] text-[var(--aa-ink)] dark:text-[#F4F4F5] relative"
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
              }}
            >
              {/* Batch ID */}
              <div className="text-[12px] font-medium text-[var(--aa-muted)] dark:text-[#8A8A93] tracking-normal mb-1">
                {activeBatchInfo?.batchId || "AA-2026-UK01"}
              </div>

              {/* Food Title */}
              <h3
                className="text-[17px] font-bold text-[var(--aa-ink)] dark:text-[#F4F4F5] leading-snug tracking-[-0.01em]"
                style={{ fontFamily: "var(--font-heading, Manrope), Inter, sans-serif" }}
              >
                {activeBatchInfo?.foodName || "Kumaoni Pulao, Dal Makhani, Paneer Gravy, Tandoori Roti"}
              </h3>

              {/* Donor Venue and Address */}
              <p className="text-[11.5px] text-[var(--aa-muted)] dark:text-[#8A8A93] mt-1 leading-normal">
                {activeBatchInfo?.donorVenue || activeBatchInfo?.donorName || "Grand Milan Banquet & Lawns"}
                {activeBatchInfo?.address
                  ? ` - ${activeBatchInfo.address}`
                  : activeBatchInfo?.donorLocation
                  ? ` - ${activeBatchInfo.donorLocation}`
                  : " - Nainital Road, Near Judge Farm, Haldwani"}
              </p>

              {/* Quantity Section */}
              <div className="mt-5">
                <div className="text-[12px] text-[var(--aa-muted)] dark:text-[#8A8A93] font-normal">
                  Quantity
                </div>
                <div className="text-[21px] sm:text-[22px] font-bold text-[var(--aa-ink)] dark:text-[#F4F4F5] tracking-tight mt-0.5">
                  {activeBatchInfo?.mealsCount || 120} Meals ({activeBatchInfo?.vegetarian !== false ? "Vegetarian" : "Non-Veg"})
                </div>
              </div>

              {/* Journey / Route Stops with Connected Timeline */}
              <div className="mt-5 relative pl-6">
                {/* Connecting vertical line and node indicators */}
                <div className="absolute left-[3px] top-1 bottom-1 flex flex-col items-center">
                  {/* Pink hollow circle */}
                  <span className="w-3 h-3 rounded-full border-2 border-[var(--aa-pink)] bg-transparent shrink-0" />
                  {/* Dotted vertical line */}
                  <span className="flex-1 w-0 border-l border-dotted border-[var(--aa-line)] dark:border-[#52525B] my-1" />
                  {/* Mint-teal solid dot */}
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] dark:bg-[#5EEAD4] shrink-0" />
                </div>

                {/* Stops text content */}
                <div className="space-y-3.5">
                  <div>
                    <div className="text-[11.5px] text-[var(--aa-muted)] dark:text-[#8A8A93] font-normal leading-tight">
                      Pickup
                    </div>
                    <div className="text-[13px] font-semibold text-[var(--aa-ink)] dark:text-[#F4F4F5] mt-1 leading-tight truncate">
                      {activeBatchInfo?.donorVenue || activeBatchInfo?.donorName || "Grand Milan Banquet & Lawns"}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11.5px] text-[var(--aa-muted)] dark:text-[#8A8A93] font-normal leading-tight">
                      Deliver to
                    </div>
                    <div className="text-[12.5px] font-semibold text-[var(--aa-ink)] dark:text-[#F4F4F5] mt-1 leading-snug">
                      {activeBatchInfo?.allocatedTo && !activeBatchInfo.allocatedTo.includes("Receiver not assigned")
                        ? activeBatchInfo.allocatedTo
                        : "Jan Seva Roti Bank (50) + Aasra Ashram (45)"}
                    </div>
                    <div className="text-[12.5px] font-semibold text-[var(--aa-ink)] dark:text-[#F4F4F5] mt-0.5 leading-snug">
                      + Buffer (25)
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Row */}
              <div className="mt-6 pt-1 space-y-2 text-[12px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[var(--aa-muted)] dark:text-[#8A8A93] font-normal shrink-0">Status</span>
                  <span className="text-[var(--aa-ink)] dark:text-[#E4E4E7] font-medium text-right truncate">
                    Pickup Window:: {activeBatchInfo?.eta || "9 min remaining"}
                  </span>
                </div>
              </div>

              {/* Primary Action & External Link */}
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => onSelectBatch?.(activeBatchInfo?.batchId || "AA-2026-UK01")}
                  className="w-full py-2.5 px-4 rounded-[12px] bg-[var(--aa-panel)] hover:bg-[var(--aa-hover)] text-[var(--aa-ink)] border border-[var(--aa-line)] dark:bg-[#2A2A2E] dark:hover:bg-[#323237] dark:text-[#F4F4F5] dark:border-white/10 font-semibold text-[13.5px] text-center transition-all shadow-xs active:scale-[0.98] cursor-pointer"
                >
                  {language === "hi" ? "बैच विवरण देखें" : "View batch details"}
                </button>

                <div>
                  {Array.isArray(mapData?.routes) && mapData.routes.length >= 2 ? (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&origin=${mapData.routes[0].lat},${mapData.routes[0].lng}&destination=${mapData.routes[mapData.routes.length - 1].lat},${mapData.routes[mapData.routes.length - 1].lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--aa-pink)] hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      <span>Open in Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        activeBatchInfo?.donorVenue || activeBatchInfo?.donorName || "Grand Milan Banquet & Lawns Haldwani"
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--aa-pink)] hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      <span>Open in Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Bottom Detail Sheet (<1024px) when a map entity is selected */}
      {selectedEntity ? (
        <div
          role="dialog"
          aria-label={selectedEntity.name}
          className={`lg:hidden fixed inset-x-0 bottom-[56px] z-30 bg-[var(--aa-surface)] border-t border-[var(--aa-line)] rounded-t-2xl shadow-2xl transition-all duration-180 pb-[env(safe-area-inset-bottom)] ${
            mobileSheetExpanded ? "max-h-[60dvh]" : "max-h-[112px]"
          } flex flex-col overflow-hidden`}
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 shrink-0 border-b border-[var(--aa-line)]/60">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-[var(--aa-muted)] truncate">
                {selectedEntity.type === "DONOR"
                  ? language === "hi" ? "दाता (Donor)" : "Donor Venue"
                  : selectedEntity.type === "VOLUNTEER"
                  ? language === "hi" ? "कूरियर (Courier)" : "Active Courier"
                  : language === "hi" ? "आश्रय (Shelter)" : "Receiving Shelter"}
              </div>
              <div className="text-[14px] font-bold text-[var(--aa-ink)] truncate">
                {selectedEntity.name}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSheetExpanded((v) => !v)}
                aria-expanded={mobileSheetExpanded}
                className="ui-btn ui-btn-secondary ui-btn-sm"
              >
                {mobileSheetExpanded ? (language === "hi" ? "कम करें" : "Collapse") : (language === "hi" ? "विवरण" : "Details")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedEntity(null);
                  setMobileSheetExpanded(false);
                }}
                aria-label={language === "hi" ? "बंद करें" : "Close details"}
                className="ui-btn ui-btn-ghost ui-btn-sm"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 text-[13px]">
            <p className="text-[var(--text-secondary)]">{selectedEntity.address}</p>
            <p className="text-[var(--text-secondary)] bg-[var(--aa-panel)] p-2.5 rounded-lg">
              {selectedEntity.detail}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {selectedEntity.batch_id && onSelectBatch && (
                <button
                  type="button"
                  className="ui-btn ui-btn-primary ui-btn-sm flex-1"
                  onClick={() => {
                    onSelectBatch(selectedEntity.batch_id!);
                    onNavigateTab?.("batches");
                  }}
                >
                  View Batch {selectedEntity.batch_id}
                </button>
              )}
              <a
                href={`https://www.google.com/maps?q=${selectedEntity.lat},${selectedEntity.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ui-btn ui-btn-secondary ui-btn-sm flex items-center gap-1.5"
              >
                <span>Open in Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
