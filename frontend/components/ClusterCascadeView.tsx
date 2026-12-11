"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FastForward,
  Layers,
  MapPin,
  Minus,
  Phone,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  fetchWeddingClusters,
  calculateChainedAllocation,
  fetchTimeGatedCascade,
} from "../lib/api";

/* ------------------------------------------------------------------ */
/*  Types & constants                                                  */
/* ------------------------------------------------------------------ */

export interface ClusterCascadeViewProps {
  onDispatchTriggered?: () => void;
  theme?: "light" | "dark";
  language?: string;
  selectedLocation?: any;
}

interface ReceiverRow {
  id: string;
  name: string;
  distance_km: number;
  ring_tier: number;
  capacity: number | null;
  status: "awaiting" | "available" | "outside" | "accepted" | "declined";
  proposedMeals: number;
  lat: number;
  lng: number;
}

interface LocationConfig {
  origin: { lat: number; lng: number; name: string };
  receivers: ReceiverRow[];
}

export const LOCATION_CONFIGS: Record<string, LocationConfig> = {
  haldwani: {
    origin: { lat: 29.224, lng: 79.528, name: "Haldwani Mandi Surplus Hub, Tikonia" },
    receivers: [
      {
        id: "rec-hld-01",
        name: "Kumaon Jan Kalyan Shelter (Tikonia)",
        distance_km: 1.4,
        ring_tier: 1,
        capacity: 65,
        status: "awaiting",
        proposedMeals: 35,
        lat: 29.232,
        lng: 79.535,
      },
      {
        id: "rec-hld-02",
        name: "Kathgodam Food Relief Point",
        distance_km: 4.2,
        ring_tier: 1,
        capacity: 50,
        status: "available",
        proposedMeals: 0,
        lat: 29.259,
        lng: 79.542,
      },
      {
        id: "rec-hld-03",
        name: "Bareilly Road Community Center",
        distance_km: 6.8,
        ring_tier: 2,
        capacity: 90,
        status: "outside",
        proposedMeals: 0,
        lat: 29.185,
        lng: 79.515,
      },
      {
        id: "rec-hld-04",
        name: "Lalkuan Railway Station Shelter",
        distance_km: 14.5,
        ring_tier: 3,
        capacity: 120,
        status: "outside",
        proposedMeals: 0,
        lat: 29.082,
        lng: 79.518,
      },
    ],
  },
  nainital: {
    origin: { lat: 29.3919, lng: 79.4542, name: "Nainital Community Relief Center, Mallital" },
    receivers: [
      {
        id: "rec-ntl-01",
        name: "Tallital Hill Relief Society",
        distance_km: 1.6,
        ring_tier: 1,
        capacity: 45,
        status: "awaiting",
        proposedMeals: 30,
        lat: 29.382,
        lng: 79.463,
      },
      {
        id: "rec-ntl-02",
        name: "Sukhatal Shelter Trust",
        distance_km: 2.1,
        ring_tier: 1,
        capacity: 40,
        status: "available",
        proposedMeals: 0,
        lat: 29.399,
        lng: 79.447,
      },
      {
        id: "rec-ntl-03",
        name: "Bhowali Community Food Center",
        distance_km: 7.4,
        ring_tier: 2,
        capacity: 60,
        status: "outside",
        proposedMeals: 0,
        lat: 29.385,
        lng: 79.518,
      },
    ],
  },
  "delhi-ncr": {
    origin: { lat: 28.5685, lng: 77.2159, name: "Grand Crystal Banquet, South Extension" },
    receivers: [
      {
        id: "rec-ngo-01",
        name: "Aahar Mitra Foundation (Lajpat Nagar)",
        distance_km: 1.8,
        ring_tier: 1,
        capacity: 60,
        status: "awaiting",
        proposedMeals: 20,
        lat: 28.5795,
        lng: 77.2265,
      },
      {
        id: "rec-ngo-02",
        name: "Saket Shelter & Kitchen",
        distance_km: 3.2,
        ring_tier: 1,
        capacity: 40,
        status: "available",
        proposedMeals: 0,
        lat: 28.5535,
        lng: 77.2005,
      },
      {
        id: "rec-ngo-04",
        name: "Kalkaji Community Shelter",
        distance_km: 7.2,
        ring_tier: 2,
        capacity: 80,
        status: "outside",
        proposedMeals: 0,
        lat: 28.5385,
        lng: 77.2560,
      },
      {
        id: "rec-ngo-05",
        name: "Noida Sector 18 Community Kitchen",
        distance_km: 12.8,
        ring_tier: 3,
        capacity: 100,
        status: "outside",
        proposedMeals: 0,
        lat: 28.5700,
        lng: 77.3200,
      },
    ],
  },
};

const RADIUS_STAGES = [5, 10, 15, 20] as const;

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export const ClusterCascadeView: React.FC<ClusterCascadeViewProps> = ({
  onDispatchTriggered,
  theme = "dark",
  language = "en",
  selectedLocation,
}) => {
  const locId = (selectedLocation?.id || selectedLocation?.city || "").toLowerCase();
  const currentConfig =
    locId.includes("nainital")
      ? LOCATION_CONFIGS.nainital
      : locId.includes("delhi")
      ? LOCATION_CONFIGS["delhi-ncr"]
      : LOCATION_CONFIGS.haldwani;

  const currentOrigin = currentConfig.origin;

  /* ---- state ---- */
  const [receivers, setReceivers] = useState<ReceiverRow[]>(currentConfig.receivers);
  const [selectedReceiverId, setSelectedReceiverId] = useState<string | null>(
    currentConfig.receivers[0]?.id || null
  );
  const [activeRadiusKm, setActiveRadiusKm] = useState(5);
  const [totalMeals] = useState(100);
  const [foodName] = useState("Paneer Makhani");

  // Escalation
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [countdownSec, setCountdownSec] = useState(600);
  const [isEscalationHalted, setIsEscalationHalted] = useState(false);

  // Chained allocation
  const [chainedResult, setChainedResult] = useState<any | null>(null);

  // UI
  const [activityOpen, setActivityOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Map
  const mapNodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const tileRef = useRef<any>(null);
  const markersRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const originMarkerRef = useRef<any>(null);

  const isDark = theme === "dark";

  /* ---- derived ---- */
  const activeRingTier =
    elapsedMinutes < 10 ? 1 : elapsedMinutes < 20 ? 2 : elapsedMinutes < 30 ? 3 : 4;

  const totalProposed = receivers.reduce((s, r) => s + r.proposedMeals, 0);
  const totalAccepted = receivers.reduce(
    (s, r) => s + (r.status === "accepted" ? r.proposedMeals : 0),
    0
  );
  const remaining = totalMeals - totalProposed;

  const selectedReceiver = receivers.find((r) => r.id === selectedReceiverId) || null;

  const receiversInRadius = receivers.filter(
    (r) => r.distance_km <= activeRadiusKm
  ).length;

  /* ---- timer ---- */
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    if (isEscalationHalted || countdownSec <= 0) return;
    const interval = setInterval(() => {
      setCountdownSec((prev) => {
        if (prev <= 1) return 600;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isEscalationHalted, countdownSec]);

  /* ---- API ---- */
  useEffect(() => {
    (async () => {
      try {
        await fetchWeddingClusters();
      } catch (e) {
        /* silent */
      }
      try {
        const claims = receivers.map((r) => ({
          receiver_id: r.id,
          receiver_name: r.name,
          percentage: (r.proposedMeals / totalMeals) * 100 || 0,
          distance_km: r.distance_km,
        }));
        const res = await calculateChainedAllocation({
          total_surplus_meals: totalMeals,
          claims: claims.filter((c) => c.percentage > 0),
          auto_balance: true,
        });
        setChainedResult(res);
      } catch (e) {
        /* silent */
      }
    })();
  }, []);

  /* ---- map setup ---- */
  const accentColor = isDark ? "#8B7CFF" : "#6554D8";

  const updateMapMarkers = useCallback(
    async (selectedId: string | null) => {
      const L = (await import("leaflet")).default;
      const map = mapRef.current;
      if (!map) return;

      // Clear existing markers
      if (markersRef.current) markersRef.current.remove();
      const group = L.layerGroup();

      // Origin marker
      if (originMarkerRef.current) originMarkerRef.current.remove();
      const originIcon = L.divIcon({
        className: "",
        html: `<div style="
          width:28px;height:28px;
          background:${isDark ? "#F2F2F3" : "#191919"};
          border:2px solid ${isDark ? "#303034" : "#E2DEDC"};
          border-radius:4px;
          transform:rotate(45deg);
          display:flex;align-items:center;justify-content:center;
        "><div style="transform:rotate(-45deg);color:${isDark ? "#191919" : "#FFFFFF"};font-size:10px;font-weight:800;">◆</div></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      originMarkerRef.current = L.marker([currentOrigin.lat, currentOrigin.lng], {
        icon: originIcon,
        zIndexOffset: 1000,
      }).addTo(map);

      // Venue label tooltip
      originMarkerRef.current.bindTooltip("Pickup", {
        permanent: true,
        direction: "bottom",
        offset: [0, 16],
        className: "cluster-venue-tooltip",
      });

      // Receiver markers
      receivers.forEach((r, i) => {
        const isSelected = r.id === selectedId;
        const num = String(i + 1).padStart(2, "0");
        const inRadius = r.distance_km <= activeRadiusKm;

        const size = isSelected ? 32 : 26;
        const bg = isSelected
          ? accentColor
          : inRadius
          ? isDark
            ? "#F2F2F3"
            : "#191919"
          : isDark
          ? "#505058"
          : "#B0B0B7";
        const textColor = isSelected
          ? "#FFFFFF"
          : inRadius
          ? isDark
            ? "#191919"
            : "#FFFFFF"
          : isDark
          ? "#191919"
          : "#FFFFFF";
        const border = isSelected
          ? `3px solid ${isDark ? "#FFFFFF" : "#191919"}`
          : `2px solid ${isDark ? "rgba(255,255,255,0.15)" : "rgba(25,25,25,0.12)"}`;

        const icon = L.divIcon({
          className: "",
          html: `<div style="
            width:${size}px;height:${size}px;
            background:${bg};
            border:${border};
            border-radius:50%;
            display:flex;align-items:center;justify-content:center;
            font-family:Inter,system-ui,sans-serif;
            font-size:${isSelected ? 13 : 11}px;
            font-weight:700;
            color:${textColor};
            box-shadow:${isSelected ? `0 0 0 4px ${accentColor}33` : "0 1px 3px rgba(0,0,0,0.2)"};
            transition:all 160ms ease;
            cursor:pointer;
          ">${i + 1}</div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });

        const marker = L.marker([r.lat, r.lng], {
          icon,
          zIndexOffset: isSelected ? 900 : 100 + i,
        });

        if (isSelected) {
          marker.bindTooltip(`${r.name} · ${r.distance_km} km`, {
            permanent: true,
            direction: "top",
            offset: [0, -18],
            className: "cluster-receiver-tooltip",
          });
        }

        marker.on("click", () => {
          setSelectedReceiverId(r.id);
        });

        marker.addTo(group);
      });

      group.addTo(map);
      markersRef.current = group;
    },
    [receivers, activeRadiusKm, isDark, accentColor, currentOrigin]
  );

  const updateCircle = useCallback(
    async (radiusKm: number) => {
      const L = (await import("leaflet")).default;
      const map = mapRef.current;
      if (!map) return;

      if (circleRef.current) circleRef.current.remove();
      circleRef.current = L.circle([currentOrigin.lat, currentOrigin.lng], {
        radius: radiusKm * 1000,
        color: accentColor,
        weight: 1.5,
        fillColor: accentColor,
        fillOpacity: 0.06,
        dashArray: radiusKm > 5 ? "6,4" : undefined,
        interactive: false,
      }).addTo(map);
    },
    [accentColor, currentOrigin]
  );

  // Initialize map
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !mapNodeRef.current) return;

      if (!mapRef.current) {
        const map = L.map(mapNodeRef.current, {
          center: [currentOrigin.lat, currentOrigin.lng],
          zoom: 13,
          zoomControl: false,
          attributionControl: true,
        });
        mapRef.current = map;

        // Custom zoom control position
        L.control.zoom({ position: "bottomleft" }).addTo(map);
      }

      const map = mapRef.current;

      // Tiles
      const lightUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
      const darkUrl =
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";

      if (tileRef.current) tileRef.current.remove();
      tileRef.current = isDark
        ? L.tileLayer(darkUrl, {
            maxZoom: 19,
            attribution:
              "Tiles &copy; Esri — Source: USGS, GIS Community",
          }).addTo(map)
        : L.tileLayer(lightUrl, {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          }).addTo(map);

      // Initial overlays
      await updateCircle(activeRadiusKm);
      await updateMapMarkers(selectedReceiverId);

      // Invalidate size after DOM paint
      setTimeout(() => map.invalidateSize(), 100);
    })();

    return () => {
      cancelled = true;
    };
  }, [isDark]);

  // Calibrate map when selectedLocation changes
  useEffect(() => {
    setReceivers(currentConfig.receivers);
    setSelectedReceiverId(currentConfig.receivers[0]?.id || null);
    if (mapRef.current) {
      mapRef.current.setView([currentConfig.origin.lat, currentConfig.origin.lng], 13);
      updateCircle(activeRadiusKm);
      updateMapMarkers(currentConfig.receivers[0]?.id || null);
    }
  }, [selectedLocation?.id, selectedLocation?.city]);

  // Update markers when selection or radius changes
  useEffect(() => {
    updateMapMarkers(selectedReceiverId);
  }, [selectedReceiverId, updateMapMarkers]);

  useEffect(() => {
    updateCircle(activeRadiusKm);
  }, [activeRadiusKm, updateCircle]);

  /* ---- handlers ---- */
  const handleSelectReceiver = (id: string) => {
    setSelectedReceiverId((prev) => (prev === id ? null : id));
    const r = receivers.find((rv) => rv.id === id);
    if (r && mapRef.current) {
      mapRef.current.panTo([r.lat, r.lng], { animate: true, duration: 0.4 });
    }
  };

  const handleProposeMeals = (id: string, meals: number) => {
    setReceivers((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, proposedMeals: Math.max(0, Math.min(meals, totalMeals)) }
          : r
      )
    );
  };

  const handleAddReceiver = (id: string) => {
    setReceivers((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, proposedMeals: Math.min(20, remaining), status: "awaiting" as const }
          : r
      )
    );
    setSelectedReceiverId(id);
  };

  const handleFastForward = () => {
    if (elapsedMinutes >= 30) {
      setElapsedMinutes(40);
      setStatusMessage("40 minutes elapsed. Safe thermal window expired.");
      setTimeout(() => setStatusMessage(null), 5000);
      return;
    }
    const next = elapsedMinutes + 10;
    const nextTier = next < 10 ? 1 : next < 20 ? 2 : next < 30 ? 3 : 4;
    const nextRadius = [5, 10, 15, 20][nextTier - 1];
    setElapsedMinutes(next);
    setActiveRadiusKm(nextRadius);
    setCountdownSec(600);
    setStatusMessage(
      `Escalated to Ring ${nextTier} (${nextRadius} km).`
    );
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleReset = () => {
    setElapsedMinutes(0);
    setActiveRadiusKm(5);
    setCountdownSec(600);
    setIsEscalationHalted(false);
    setStatusMessage("Clock reset to Ring 1 (5 km).");
    setTimeout(() => setStatusMessage(null), 3000);
  };

  /* ---- styles ---- */
  const panelBg = isDark ? "rgba(27,27,29,0.96)" : "rgba(255,255,255,0.97)";
  const floatBg = isDark ? "rgba(35,35,39,0.88)" : "rgba(255,255,255,0.88)";
  const borderColor = isDark
    ? "rgba(255,255,255,0.10)"
    : "rgba(25,25,25,0.12)";
  const textPrimary = isDark ? "#F2F2F3" : "#191919";
  const textSecondary = isDark ? "#B0B0B7" : "#686361";

  /* ---- render ---- */
  return (
    <div
      className="cluster-redesign space-y-4"
      style={{
        ["--cr-accent" as any]: accentColor,
        ["--cr-text" as any]: textPrimary,
        ["--cr-text2" as any]: textSecondary,
        ["--cr-border" as any]: borderColor,
        ["--cr-panel" as any]: panelBg,
        ["--cr-float" as any]: floatBg,
      }}
    >
      {/* ============================================================= */}
      {/* HEADING                                                         */}
      {/* ============================================================= */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1
            style={{
              fontFamily: "Manrope, system-ui, sans-serif",
              fontWeight: 700,
              fontSize: "28px",
              lineHeight: "36px",
              color: textPrimary,
              letterSpacing: "-0.01em",
            }}
          >
            Receiver matching
          </h1>
          <p
            style={{
              fontFamily: "Inter, system-ui, sans-serif",
              fontWeight: 400,
              fontSize: "14px",
              lineHeight: "20px",
              color: textSecondary,
              marginTop: "2px",
            }}
          >
            Allocate this batch to eligible receivers nearby.
          </p>
          <p
            style={{
              fontFamily: "Inter, system-ui, sans-serif",
              fontWeight: 500,
              fontSize: "14px",
              lineHeight: "20px",
              color: textSecondary,
              marginTop: "8px",
            }}
          >
            <span style={{ color: textPrimary, fontWeight: 600 }}>
              {foodName}
            </span>{" "}
            · {currentOrigin.name} ·{" "}
            <span style={{ color: textPrimary, fontWeight: 600 }}>
              {totalMeals}
            </span>{" "}
            meals available
          </p>
        </div>
        <span
          style={{
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: "12px",
            lineHeight: "18px",
            fontWeight: 500,
            color: textSecondary,
            padding: "4px 10px",
            border: `1px solid ${borderColor}`,
            borderRadius: "6px",
            whiteSpace: "nowrap",
          }}
        >
          Demo scenario
        </span>
      </div>

      {/* ============================================================= */}
      {/* MAP WORKSPACE (2-Column Responsive Layout)                     */}
      {/* ============================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Compact Leaflet Map (7 cols) */}
        <div
          className="lg:col-span-7 relative w-full"
          style={{
            height: "370px",
            borderRadius: "20px",
            border: `1px solid ${borderColor}`,
            overflow: "hidden",
            background: isDark ? "#151516" : "#FCFCFB",
          }}
        >
          {/* Leaflet map container */}
          <div
            ref={mapNodeRef}
            className="absolute inset-0 z-0"
            style={{ borderRadius: "20px" }}
          />

          {/* ---- A. Search-stage control (top-left) ---- */}
          <div
            className="absolute z-[500]"
            style={{
              top: "12px",
              left: "12px",
              background: floatBg,
              backdropFilter: "blur(12px) saturate(115%)",
              WebkitBackdropFilter: "blur(12px) saturate(115%)",
              borderRadius: "14px",
              border: `1px solid ${borderColor}`,
              padding: "8px 12px",
              minWidth: "200px",
              maxWidth: "280px",
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div
                  style={{
                    fontFamily: "Inter, system-ui, sans-serif",
                    fontSize: "10px",
                    fontWeight: 500,
                    color: textSecondary,
                    textTransform: "uppercase" as const,
                    letterSpacing: "0.04em",
                  }}
                >
                  Search radius
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span
                    style={{
                      fontFamily: "Inter, system-ui, sans-serif",
                      fontSize: "14px",
                      fontWeight: 600,
                      color: textPrimary,
                    }}
                  >
                    Within {activeRadiusKm} km
                  </span>
                  {!isEscalationHalted && (
                    <span
                      style={{
                        fontFamily: "Inter, system-ui, sans-serif",
                        fontSize: "11px",
                        fontWeight: 400,
                        color: textSecondary,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      · Expands in {formatTime(countdownSec)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Stage tabs */}
            <div
              className="flex items-center gap-0 mt-1.5"
              style={{
                borderTop: `1px solid ${borderColor}`,
                paddingTop: "6px",
              }}
            >
              {RADIUS_STAGES.map((r) => {
                const isActive = activeRadiusKm === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setActiveRadiusKm(r)}
                    style={{
                      fontFamily: "Inter, system-ui, sans-serif",
                      fontSize: "11px",
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? accentColor : textSecondary,
                      background: "transparent",
                      border: "none",
                      padding: "2px 8px 4px",
                      cursor: "pointer",
                      position: "relative",
                      transition: "color 120ms ease",
                      borderBottom: isActive
                        ? `2px solid ${accentColor}`
                        : "2px solid transparent",
                    }}
                  >
                    {r} km
                  </button>
                );
              })}
            </div>
          </div>

          {/* ---- B. Layers toggle (top-right) ---- */}
          <div
            className="absolute z-[500]"
            style={{
              top: "12px",
              right: "12px",
            }}
          >
            <div className="relative">
              <button
                type="button"
                onClick={() => setLayersOpen((p) => !p)}
                style={{
                  background: floatBg,
                  backdropFilter: "blur(12px)",
                  WebkitBackdropFilter: "blur(12px)",
                  borderRadius: "10px",
                  border: `1px solid ${borderColor}`,
                  padding: "6px 10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  cursor: "pointer",
                  color: textPrimary,
                  fontFamily: "Inter, system-ui, sans-serif",
                  fontSize: "12px",
                  fontWeight: 500,
                  transition: "background 120ms ease",
                }}
              >
                <Layers className="w-3.5 h-3.5" style={{ color: textSecondary }} />
                Layers
              </button>
            </div>
          </div>

          {/* Illustrative map label */}
          <div
            className="absolute z-[400]"
            style={{
              bottom: "10px",
              left: "12px",
              fontFamily: "Inter, system-ui, sans-serif",
              fontSize: "10px",
              fontWeight: 400,
              color: isDark ? "rgba(255,255,255,0.40)" : "rgba(0,0,0,0.35)",
            }}
          >
            Illustrative map · {currentOrigin.name}
          </div>
        </div>

        {/* Right: Receivers Column (5 cols) */}
        <div
          className="lg:col-span-5 flex flex-col"
          style={{
            height: "370px",
            background: panelBg,
            backdropFilter: "blur(16px) saturate(110%)",
            WebkitBackdropFilter: "blur(16px) saturate(110%)",
            borderRadius: "20px",
            border: `1px solid ${borderColor}`,
            overflow: "hidden",
          }}
        >
          {/* Panel header */}
          <div
            style={{
              padding: "14px 16px 12px",
              borderBottom: `1px solid ${borderColor}`,
              flexShrink: 0,
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-baseline gap-2">
                <span
                  style={{
                    fontFamily: "Manrope, system-ui, sans-serif",
                    fontWeight: 700,
                    fontSize: "18px",
                    lineHeight: "26px",
                    color: textPrimary,
                  }}
                >
                  Receivers
                </span>
                <span
                  style={{
                    fontFamily: "Inter, system-ui, sans-serif",
                    fontSize: "12px",
                    fontWeight: 400,
                    color: textSecondary,
                  }}
                >
                  {receiversInRadius} within search area
                </span>
              </div>
            </div>
          </div>

          {/* Receiver rows */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              overflowX: "hidden",
            }}
          >
            {receivers.length === 0 ? (
              <div
                style={{
                  padding: "40px 20px",
                  textAlign: "center",
                  color: textSecondary,
                  fontFamily: "Inter, system-ui, sans-serif",
                  fontSize: "13px",
                }}
              >
                No eligible receivers in this area.
              </div>
            ) : (
              receivers.map((r, i) => {
                const isSelected = r.id === selectedReceiverId;
                const inRadius = r.distance_km <= activeRadiusKm;
                const num = String(i + 1).padStart(2, "0");

                return (
                  <div
                    key={r.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectReceiver(r.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectReceiver(r.id);
                      }
                    }}
                    style={{
                      padding: isSelected ? "14px 16px 16px" : "12px 16px",
                      borderBottom: `1px solid ${borderColor}`,
                      cursor: "pointer",
                      background: isSelected
                        ? isDark
                          ? "rgba(139,124,255,0.08)"
                          : "rgba(101,84,216,0.06)"
                        : "transparent",
                      borderLeft: isSelected
                        ? `3px solid ${accentColor}`
                        : "3px solid transparent",
                      transition:
                        "background 160ms ease, border-left 160ms ease, padding 180ms ease",
                    }}
                  >
                    {/* Row header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        {/* Numbered marker */}
                        <div
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "50%",
                            background: isSelected
                              ? accentColor
                              : inRadius
                              ? isDark
                                ? "#F2F2F3"
                                : "#191919"
                              : isDark
                              ? "#505058"
                              : "#B0B0B7",
                            color: isSelected
                              ? "#FFFFFF"
                              : inRadius
                              ? isDark
                                ? "#191919"
                                : "#FFFFFF"
                              : "#FFFFFF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontFamily: "Inter, system-ui, sans-serif",
                            fontSize: "11px",
                            fontWeight: 700,
                            flexShrink: 0,
                            marginTop: "1px",
                            transition: "background 160ms ease",
                          }}
                        >
                          {num}
                        </div>
                        <div className="min-w-0">
                          <div
                            style={{
                              fontFamily: "Inter, system-ui, sans-serif",
                              fontSize: "14px",
                              fontWeight: 500,
                              lineHeight: "20px",
                              color: textPrimary,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {r.name}
                          </div>
                          <div
                            style={{
                              fontFamily: "Inter, system-ui, sans-serif",
                              fontSize: "12px",
                              fontWeight: 400,
                              lineHeight: "18px",
                              color: textSecondary,
                              marginTop: "1px",
                            }}
                          >
                            {r.distance_km} km ·{" "}
                            {r.status === "awaiting"
                              ? "Awaiting response"
                              : r.status === "available"
                              ? "Available"
                              : r.status === "outside"
                              ? "Outside search area"
                              : r.status === "accepted"
                              ? "Accepted"
                              : "Declined"}
                          </div>
                        </div>
                      </div>

                      {/* Right side: quantity or add button */}
                      {r.proposedMeals > 0 ? (
                        <span
                          style={{
                            fontFamily: "Inter, system-ui, sans-serif",
                            fontSize: "14px",
                            fontWeight: 600,
                            color: textPrimary,
                            flexShrink: 0,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-end",
                          }}
                        >
                          <span>{r.proposedMeals}</span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 400,
                              color: textSecondary,
                            }}
                          >
                            meals
                          </span>
                        </span>
                      ) : r.status !== "outside" ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddReceiver(r.id);
                          }}
                          style={{
                            fontFamily: "Inter, system-ui, sans-serif",
                            fontSize: "13px",
                            fontWeight: 500,
                            color: accentColor,
                            background: "transparent",
                            border: "none",
                            cursor: "pointer",
                            padding: "2px 0",
                            flexShrink: 0,
                          }}
                        >
                          Add
                        </button>
                      ) : null}
                    </div>

                    {/* Expanded details for selected row */}
                    {isSelected && (
                      <div
                        style={{
                          marginTop: "12px",
                          paddingTop: "12px",
                          borderTop: `1px solid ${borderColor}`,
                          transition: "all 180ms ease",
                        }}
                      >
                        {/* Quantity control */}
                        <div className="flex items-center justify-between gap-3">
                          <span
                            style={{
                              fontFamily: "Inter, system-ui, sans-serif",
                              fontSize: "12px",
                              fontWeight: 500,
                              color: textSecondary,
                            }}
                          >
                            Proposed quantity
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleProposeMeals(r.id, r.proposedMeals - 5);
                              }}
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "8px",
                                border: `1px solid ${borderColor}`,
                                background: "transparent",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                color: textPrimary,
                                transition: "transform 120ms ease",
                              }}
                              onMouseDown={(e) =>
                                ((e.target as HTMLElement).style.transform =
                                  "scale(0.98)")
                              }
                              onMouseUp={(e) =>
                                ((e.target as HTMLElement).style.transform =
                                  "scale(1)")
                              }
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={totalMeals}
                              value={r.proposedMeals}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                handleProposeMeals(
                                  r.id,
                                  parseInt(e.target.value) || 0
                                );
                              }}
                              style={{
                                width: "56px",
                                textAlign: "center",
                                fontFamily: "Inter, system-ui, sans-serif",
                                fontSize: "14px",
                                fontWeight: 600,
                                color: textPrimary,
                                background: isDark
                                  ? "rgba(255,255,255,0.06)"
                                  : "rgba(0,0,0,0.04)",
                                border: `1px solid ${borderColor}`,
                                borderRadius: "8px",
                                padding: "4px 6px",
                                fontVariantNumeric: "tabular-nums",
                                outline: "none",
                              }}
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleProposeMeals(r.id, r.proposedMeals + 5);
                              }}
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "8px",
                                border: `1px solid ${borderColor}`,
                                background: "transparent",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                color: textPrimary,
                                transition: "transform 120ms ease",
                              }}
                              onMouseDown={(e) =>
                                ((e.target as HTMLElement).style.transform =
                                  "scale(0.98)")
                              }
                              onMouseUp={(e) =>
                                ((e.target as HTMLElement).style.transform =
                                  "scale(1)")
                              }
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* Restrictions note */}
                        {r.capacity && (
                          <div
                            style={{
                              marginTop: "8px",
                              fontFamily: "Inter, system-ui, sans-serif",
                              fontSize: "12px",
                              color: textSecondary,
                            }}
                          >
                            Capacity: {r.capacity} meals · Vegetarian only
                          </div>
                        )}

                        {/* Contact action */}
                        <div className="flex items-center gap-2 mt-3">
                          <button
                            type="button"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              fontFamily: "Inter, system-ui, sans-serif",
                              fontSize: "12px",
                              fontWeight: 500,
                              color: textSecondary,
                              background: "transparent",
                              border: `1px solid ${borderColor}`,
                              borderRadius: "8px",
                              padding: "5px 10px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              transition: "background 120ms ease",
                            }}
                          >
                            <Phone className="w-3 h-3" />
                            Contact
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Next step hint */}
            <div
              style={{
                padding: "14px 16px",
              }}
            >
              <div
                style={{
                  fontFamily: "Manrope, system-ui, sans-serif",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: textPrimary,
                }}
              >
                Next step
              </div>
              <div
                style={{
                  fontFamily: "Inter, system-ui, sans-serif",
                  fontSize: "12px",
                  fontWeight: 400,
                  color: textSecondary,
                  marginTop: "2px",
                }}
              >
                Review the proposal before sending requests.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---- Allocation tray (Full Width) ---- */}
      <div
        style={{
          background: panelBg,
          backdropFilter: "blur(16px) saturate(110%)",
          WebkitBackdropFilter: "blur(16px) saturate(110%)",
          borderRadius: "14px",
          border: `1px solid ${borderColor}`,
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        {/* Metrics */}
        <div
          className="flex items-center gap-6"
          style={{ flexWrap: "wrap" }}
        >
          <div className="flex items-baseline gap-1.5">
            <span
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: "22px",
                fontWeight: 700,
                color: accentColor,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {totalProposed}
            </span>
            <span
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: "12px",
                fontWeight: 400,
                color: textSecondary,
              }}
            >
              meals proposed
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: "22px",
                fontWeight: 700,
                color: textPrimary,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {totalAccepted}
            </span>
            <span
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: "12px",
                fontWeight: 400,
                color: textSecondary,
              }}
            >
              accepted
            </span>
          </div>

          {/* Allocation bar */}
          <div className="flex items-center gap-2" style={{ minWidth: "120px", flex: 1, maxWidth: "400px" }}>
            <div
              style={{
                flex: 1,
                height: "6px",
                borderRadius: "3px",
                background: isDark
                  ? "rgba(255,255,255,0.08)"
                  : "rgba(0,0,0,0.06)",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${(totalProposed / totalMeals) * 100}%`,
                  background: accentColor,
                  borderRadius: "3px",
                  transition: "width 220ms ease",
                }}
              />
            </div>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: "22px",
                fontWeight: 700,
                color: textPrimary,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {remaining}
            </span>
            <span
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: "12px",
                fontWeight: 400,
                color: textSecondary,
              }}
            >
              still to allocate
            </span>
          </div>
        </div>

        {/* Primary action */}
        <button
          type="button"
          onClick={() => {
            setStatusMessage(
              "Proposal queued for review. Receivers will be notified."
            );
            if (onDispatchTriggered) onDispatchTriggered();
            setTimeout(() => setStatusMessage(null), 5000);
          }}
          style={{
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: "14px",
            fontWeight: 600,
            color: isDark ? "#171719" : "#FFFFFF",
            background: isDark ? "#F2F2F3" : "#191919",
            border: "none",
            borderRadius: "10px",
            padding: "10px 20px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            whiteSpace: "nowrap",
            transition: "transform 120ms ease, opacity 120ms ease",
            flexShrink: 0,
          }}
          onMouseDown={(e) =>
            ((e.target as HTMLElement).style.transform = "scale(0.98)")
          }
          onMouseUp={(e) =>
            ((e.target as HTMLElement).style.transform = "scale(1)")
          }
        >
          Review proposal
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* ============================================================= */}
      {/* STATUS MESSAGE                                                  */}
      {/* ============================================================= */}
      {statusMessage && (
        <div
          style={{
            padding: "10px 16px",
            borderRadius: "10px",
            border: `1px solid ${isDark ? "rgba(139,124,255,0.25)" : "rgba(101,84,216,0.20)"}`,
            background: isDark ? "rgba(139,124,255,0.08)" : "rgba(101,84,216,0.06)",
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: "13px",
            color: textPrimary,
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 className="w-4 h-4" style={{ color: accentColor, flexShrink: 0 }} />
          {statusMessage}
        </div>
      )}

      {/* ============================================================= */}
      {/* ACTIVITY (collapsible)                                          */}
      {/* ============================================================= */}
      <details
        open={activityOpen}
        onToggle={(e) => setActivityOpen((e.target as HTMLDetailsElement).open)}
        style={{
          borderRadius: "12px",
          border: `1px solid ${borderColor}`,
          overflow: "hidden",
        }}
      >
        <summary
          style={{
            padding: "12px 16px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: "14px",
            fontWeight: 500,
            color: textPrimary,
            background: isDark ? "rgba(27,27,29,0.5)" : "rgba(255,255,255,0.6)",
            listStyle: "none",
          }}
        >
          <span>Activity</span>
          {activityOpen ? (
            <ChevronUp className="w-4 h-4" style={{ color: textSecondary }} />
          ) : (
            <ChevronDown className="w-4 h-4" style={{ color: textSecondary }} />
          )}
        </summary>

        <div
          style={{
            padding: "16px",
            background: isDark ? "rgba(21,21,22,0.6)" : "rgba(252,252,251,0.8)",
          }}
        >
          {/* Escalation info */}
          <div
            style={{
              fontFamily: "Inter, system-ui, sans-serif",
              fontSize: "13px",
              color: textSecondary,
              marginBottom: "12px",
            }}
          >
            <strong style={{ color: textPrimary }}>Escalation status:</strong>{" "}
            {isEscalationHalted
              ? "Halted — accepted"
              : `Ring ${activeRingTier} active · ${formatTime(countdownSec)} remaining`}
          </div>

          {/* Demo controls */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleFastForward}
              disabled={isEscalationHalted || elapsedMinutes >= 40}
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: "12px",
                fontWeight: 500,
                color: textSecondary,
                background: "transparent",
                border: `1px solid ${borderColor}`,
                borderRadius: "8px",
                padding: "6px 12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                opacity: isEscalationHalted || elapsedMinutes >= 40 ? 0.4 : 1,
                transition: "opacity 120ms ease",
              }}
            >
              <FastForward className="w-3.5 h-3.5" />
              Fast-forward 10 min
            </button>

            <button
              type="button"
              onClick={handleReset}
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: "12px",
                fontWeight: 500,
                color: textSecondary,
                background: "transparent",
                border: `1px solid ${borderColor}`,
                borderRadius: "8px",
                padding: "6px 12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                transition: "opacity 120ms ease",
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset clock
            </button>
          </div>
        </div>
      </details>

      {/* ============================================================= */}
      {/* SCOPED STYLES                                                   */}
      {/* ============================================================= */}
      <style jsx global>{`
        /* Cluster redesign — scoped styles */
        .cluster-redesign .leaflet-control-zoom {
          border: 1px solid ${borderColor} !important;
          border-radius: 10px !important;
          overflow: hidden;
          box-shadow: none !important;
        }
        .cluster-redesign .leaflet-control-zoom a {
          background: ${panelBg} !important;
          color: ${textPrimary} !important;
          border-color: ${borderColor} !important;
          width: 32px !important;
          height: 32px !important;
          line-height: 32px !important;
          font-size: 14px !important;
        }
        .cluster-redesign .leaflet-control-zoom a:hover {
          background: ${isDark ? "rgba(45,45,50,0.96)" : "rgba(240,240,240,0.97)"} !important;
        }
        .cluster-redesign .leaflet-control-attribution {
          background: ${isDark ? "rgba(21,21,22,0.7)" : "rgba(255,255,255,0.7)"} !important;
          color: ${textSecondary} !important;
          font-size: 9px !important;
          padding: 2px 6px !important;
          border-radius: 4px 0 0 0 !important;
        }
        .cluster-redesign .leaflet-control-attribution a {
          color: ${textSecondary} !important;
        }
        .cluster-venue-tooltip {
          background: ${isDark ? "rgba(35,35,39,0.92)" : "rgba(255,255,255,0.95)"} !important;
          border: 1px solid ${borderColor} !important;
          border-radius: 6px !important;
          padding: 3px 8px !important;
          font-family: Inter, system-ui, sans-serif !important;
          font-size: 11px !important;
          font-weight: 600 !important;
          color: ${textPrimary} !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
        }
        .cluster-venue-tooltip::before {
          border-bottom-color: ${isDark ? "rgba(35,35,39,0.92)" : "rgba(255,255,255,0.95)"} !important;
        }
        .cluster-receiver-tooltip {
          background: ${isDark ? "rgba(35,35,39,0.92)" : "rgba(255,255,255,0.95)"} !important;
          border: 1px solid ${borderColor} !important;
          border-radius: 6px !important;
          padding: 3px 8px !important;
          font-family: Inter, system-ui, sans-serif !important;
          font-size: 11px !important;
          font-weight: 500 !important;
          color: ${textPrimary} !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
        }
        .cluster-receiver-tooltip::before {
          border-top-color: ${isDark ? "rgba(35,35,39,0.92)" : "rgba(255,255,255,0.95)"} !important;
        }

        /* Remove Leaflet default shadows */
        .cluster-redesign .leaflet-container {
          background: ${isDark ? "#151516" : "#FCFCFB"} !important;
        }

        /* Number input spinners removal */
        .cluster-redesign input[type="number"]::-webkit-outer-spin-button,
        .cluster-redesign input[type="number"]::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .cluster-redesign input[type="number"] {
          -moz-appearance: textfield;
        }

        /* Details marker removal */
        .cluster-redesign details summary::-webkit-details-marker {
          display: none;
        }

        /* Reduced motion */
        @media (prefers-reduced-motion: reduce) {
          .cluster-redesign * {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
};
