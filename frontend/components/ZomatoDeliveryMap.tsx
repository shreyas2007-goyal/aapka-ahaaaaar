"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Navigation,
  MapPin,
  Phone,
  Thermometer,
  Gauge,
  Star,
  ExternalLink,
  CircleCheck,
} from "lucide-react";
import { Badge } from "./ui";

export interface LatLngPoint {
  lat: number;
  lng: number;
  label?: string;
}

export interface ZomatoDeliveryMapProps {
  origin: {
    lat: number;
    lng: number;
    name: string;
    address?: string;
  };
  destination: {
    lat: number;
    lng: number;
    name: string;
    address?: string;
  };
  rider: {
    name: string;
    phone: string;
    vehicle: string;
    rating: string;
    speedKmh: number;
    tempCelsius: number;
  };
  waypoints: LatLngPoint[];
  currentStepIndex: number;
  etaMinutes: number;
  distanceRemainingKm: number;
  language?: "en" | "hi";
}

export const ZomatoDeliveryMap: React.FC<ZomatoDeliveryMapProps> = ({
  origin,
  destination,
  rider,
  waypoints,
  currentStepIndex,
  etaMinutes,
  distanceRemainingKm,
  language = "en",
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<{ origin?: any; destination?: any; rider?: any }>({});
  const polylineCompletedRef = useRef<any>(null);
  const polylineRemainingRef = useRef<any>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  const isHi = language === "hi";

  // Current rider location based on currentStepIndex along the waypoints
  const safeIndex = Math.min(Math.max(0, currentStepIndex), Math.max(0, waypoints.length - 1));
  const currentRiderPos = waypoints[safeIndex] || origin;
  const completedPoints = waypoints.slice(0, safeIndex + 1);
  const remainingPoints = waypoints.slice(safeIndex);
  const progress =
    waypoints.length > 1 ? Math.round((safeIndex / (waypoints.length - 1)) * 100) : 0;
  const arrived = safeIndex >= waypoints.length - 1;
  const tempSafe = rider.tempCelsius >= 60;

  useEffect(() => {
    let isMounted = true;

    const initMap = async () => {
      if (typeof window === "undefined" || !mapContainerRef.current) return;
      const L = (await import("leaflet")).default;
      if (!isMounted) return;

      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current, {
          center: [currentRiderPos.lat, currentRiderPos.lng],
          zoom: 14,
          zoomControl: false,
          attributionControl: false,
        });
        L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
          maxZoom: 19,
          subdomains: "abcd",
        }).addTo(map);
        L.control.zoom({ position: "bottomright" }).addTo(map);
        mapInstanceRef.current = map;
        setMapLoaded(true);
      }

      const map = mapInstanceRef.current;
      if (!map) return;

      // Pickup pin
      const originHtml = `
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div style="background:#D97706;color:#fff;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.15);border:2px solid #fff;">
            ${isHi ? "पिकअप" : "Pickup"} · ${origin.name.length > 22 ? origin.name.slice(0, 22) + "…" : origin.name}
          </div>
          <div style="width:2px;height:8px;background:#D97706;"></div>
          <div style="width:9px;height:9px;border-radius:999px;background:#D97706;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.2);"></div>
        </div>`;
      const originIcon = L.divIcon({
        className: "custom-donor-pin",
        html: originHtml,
        iconSize: [140, 36],
        iconAnchor: [70, 36],
      });
      if (markersRef.current.origin) {
        markersRef.current.origin.setLatLng([origin.lat, origin.lng]);
      } else {
        markersRef.current.origin = L.marker([origin.lat, origin.lng], { icon: originIcon }).addTo(map);
      }

      // Drop pin
      const destHtml = `
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div style="background:#16A34A;color:#fff;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.15);border:2px solid #fff;">
            ${isHi ? "पहुँचाना" : "Drop"} · ${destination.name.length > 22 ? destination.name.slice(0, 22) + "…" : destination.name}
          </div>
          <div style="width:2px;height:8px;background:#16A34A;"></div>
          <div style="width:9px;height:9px;border-radius:999px;background:#16A34A;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.2);"></div>
        </div>`;
      const destIcon = L.divIcon({
        className: "custom-dest-pin",
        html: destHtml,
        iconSize: [140, 36],
        iconAnchor: [70, 36],
      });
      if (markersRef.current.destination) {
        markersRef.current.destination.setLatLng([destination.lat, destination.lng]);
      } else {
        markersRef.current.destination = L.marker([destination.lat, destination.lng], { icon: destIcon }).addTo(map);
      }

      // Rider marker
      const riderHtml = `
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div style="background:#C92F63;color:#fff;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 3px 10px rgba(201,47,99,.35);border:2px solid #fff;">
            🛵 ${rider.name.split(" ")[0]} · ${rider.speedKmh} km/h
          </div>
          <div style="width:2px;height:6px;background:#C92F63;"></div>
          <div style="position:relative;width:26px;height:26px;display:flex;align-items:center;justify-content:center;">
            <div style="position:absolute;inset:-6px;border-radius:999px;background:rgba(201,47,99,.18);"></div>
            <div style="position:relative;width:18px;height:18px;border-radius:999px;background:#C92F63;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);"></div>
          </div>
        </div>`;
      const riderIcon = L.divIcon({
        className: "custom-rider-pin",
        html: riderHtml,
        iconSize: [130, 56],
        iconAnchor: [65, 52],
      });
      if (markersRef.current.rider) {
        markersRef.current.rider.setLatLng([currentRiderPos.lat, currentRiderPos.lng]);
        markersRef.current.rider.setIcon(riderIcon);
      } else {
        markersRef.current.rider = L.marker([currentRiderPos.lat, currentRiderPos.lng], {
          icon: riderIcon,
          zIndexOffset: 1000,
        }).addTo(map);
      }

      // Route polylines — completed solid, remaining dashed
      if (completedPoints.length > 1) {
        const done: [number, number][] = completedPoints.map((p) => [p.lat, p.lng]);
        if (polylineCompletedRef.current) polylineCompletedRef.current.setLatLngs(done);
        else
          polylineCompletedRef.current = L.polyline(done, {
            color: "#16A34A",
            weight: 5,
            opacity: 0.9,
            lineCap: "round",
            lineJoin: "round",
          }).addTo(map);
      }
      if (remainingPoints.length > 1) {
        const rest: [number, number][] = remainingPoints.map((p) => [p.lat, p.lng]);
        if (polylineRemainingRef.current) polylineRemainingRef.current.setLatLngs(rest);
        else
          polylineRemainingRef.current = L.polyline(rest, {
            color: "#C92F63",
            weight: 5,
            opacity: 0.85,
            dashArray: "2, 9",
            lineCap: "round",
            lineJoin: "round",
          }).addTo(map);
      }

      const allPoints: [number, number][] = [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
        [currentRiderPos.lat, currentRiderPos.lng],
      ];
      map.fitBounds(allPoints, { padding: [64, 64], maxZoom: 15 });
    };

    initMap();
    return () => {
      isMounted = false;
    };
  }, [
    origin.lat, origin.lng, origin.name,
    destination.lat, destination.lng, destination.name,
    currentRiderPos.lat, currentRiderPos.lng,
    rider.name, rider.speedKmh,
    waypoints.length, currentStepIndex, isHi,
  ]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const handleCenterOnRider = () => {
    mapInstanceRef.current?.setView([currentRiderPos.lat, currentRiderPos.lng], 15, { animate: true });
  };

  const handleFitFullRoute = () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.fitBounds(
      [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
        [currentRiderPos.lat, currentRiderPos.lng],
      ],
      { padding: [64, 64] }
    );
  };

  const gmapsNavUrl = `https://www.google.com/maps/dir/?api=1&origin=${currentRiderPos.lat},${currentRiderPos.lng}&destination=${destination.lat},${destination.lng}&travelmode=two_wheeler`;

  return (
    <div className="ui-card overflow-hidden">
      {/* ETA header */}
      <div className="px-5 pt-4 pb-3 border-b border-[var(--border-color)]">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="ui-meta">
              {arrived
                ? isHi ? "राइडर पहुँच गया" : "Rider has arrived"
                : isHi ? "पहुँचने में अनुमानित समय" : "Arriving in"}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="summary-value !text-[26px]">
                {arrived ? (isHi ? "अब" : "Now") : `${Math.max(1, etaMinutes)} min`}
              </span>
              {!arrived && (
                <span className="ui-meta ui-numeric">{distanceRemainingKm.toFixed(1)} km {isHi ? "शेष" : "left"}</span>
              )}
            </div>
          </div>
          <Badge tone={arrived ? "success" : tempSafe ? "progress" : "warning"} dot>
            {arrived
              ? isHi ? "हैंडओवर के लिए तैयार" : "Ready for handover"
              : isHi ? "रास्ते में" : "On the way"}
          </Badge>
        </div>
        {/* Progress rail */}
        <div className="aa-meter mt-3" role="progressbar" aria-label="Delivery progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <span
            className="aa-meter-fill"
            data-state={arrived ? "success" : undefined}
            style={{ width: `${Math.max(4, progress)}%`, background: arrived ? "var(--aa-green)" : "var(--aa-pink)" }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="ui-meta truncate max-w-[45%]">
            {isHi ? "से: " : "From: "}
            {origin.name}
          </span>
          <span className="ui-meta truncate max-w-[45%] text-right">
            {isHi ? "तक: " : "To: "}
            {destination.name}
          </span>
        </div>
      </div>

      {/* Map */}
      <div className="relative w-full h-[340px] sm:h-[400px] bg-[var(--bg-surface-hover)]">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Map controls */}
        <div className="absolute top-3 right-3 z-[400] flex flex-col gap-2">
          <button
            type="button"
            onClick={handleCenterOnRider}
            title={isHi ? "राइडर पर फ़ोकस करें" : "Center on rider"}
            aria-label={isHi ? "राइडर पर फ़ोकस करें" : "Center on rider"}
            className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-sm text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-main)] transition-colors"
          >
            <Navigation className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleFitFullRoute}
            title={isHi ? "पूरा रूट देखें" : "View full route"}
            aria-label={isHi ? "पूरा रूट देखें" : "View full route"}
            className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-sm text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-main)] transition-colors"
          >
            <MapPin className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Rider bar */}
      <div className="px-5 py-4 border-t border-[var(--border-color)] flex flex-wrap items-center gap-4">
        <div className="w-11 h-11 rounded-full bg-[var(--accent-selected)] text-[var(--accent-electric)] border border-[var(--border-color)] flex items-center justify-center font-semibold text-sm shrink-0">
          {rider.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-medium text-[var(--text-main)] truncate">{rider.name}</span>
            <span className="inline-flex items-center gap-1 text-[12px] text-[var(--text-muted)]">
              <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
              {rider.rating}
            </span>
          </div>
          <div className="ui-meta flex items-center gap-3 mt-0.5 flex-wrap">
            <span className="truncate">{rider.vehicle}</span>
            <span className="inline-flex items-center gap-1">
              <Thermometer className={`w-3.5 h-3.5 ${tempSafe ? "text-[#16A34A]" : "text-[#D97706]"}`} />
              {rider.tempCelsius}°C
            </span>
            <span className="inline-flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5" />
              {rider.speedKmh} km/h
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`tel:${rider.phone}`}
            className="ui-btn ui-btn-secondary"
            aria-label={isHi ? "राइडर को कॉल करें" : "Call rider"}
          >
            <Phone className="w-4 h-4" />
            {isHi ? "कॉल" : "Call"}
          </a>
          <a
            href={gmapsNavUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-btn ui-btn-primary"
          >
            <Navigation className="w-4 h-4" />
            {isHi ? "नेविगेट करें" : "Navigate"}
          </a>
        </div>
      </div>

      {/* Current leg hint */}
      {!arrived && (
        <div className="px-5 pb-4 flex items-center gap-2 ui-meta">
          <CircleCheck className="w-4 h-4 text-[var(--accent-green)] shrink-0" />
          <span className="truncate">
            {currentRiderPos.label ||
              (isHi
                ? `मुख्य मार्ग से ${destination.name} की ओर`
                : `En route to ${destination.name} via the main corridor`)}
          </span>
          <a
            href={gmapsNavUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-[var(--accent-electric)] hover:underline whitespace-nowrap"
          >
            {isHi ? "गूगल मैप्स" : "Google Maps"}
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
};

export default ZomatoDeliveryMap;
