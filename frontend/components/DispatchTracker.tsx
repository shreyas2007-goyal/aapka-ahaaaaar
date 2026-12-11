"use client";

import React, { useState, useEffect } from "react";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import {
  createDispatch,
  fetchDispatches,
  updateDispatchAction,
  scanPassportQR,
  fetchFleet
} from "../lib/api";

interface DispatchTrackerProps {
  batchId?: string;
  onStatusChanged?: () => void;
  language?: Language;
  incomingNotice?: {
    batchId?: string;
    foodName?: string;
    meals?: number;
    origin?: string;
    receiverName?: string;
    destination?: string;
    timestamp?: string;
    source?: string;
  } | null;
  onClearIncomingNotice?: () => void;
  onNavigateTab?: (tab: string) => void;
}

const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "SF Pro", "Helvetica Neue", Helvetica, Arial, sans-serif';

interface CourierDriver {
  id: string;
  name: string;
  ngo_affiliation: string;
  phone: string;
  vehicle_type: string;
  photo: string;
  rating: string;
  distance_km: number;
  eta_minutes: number;
  completed_rescues: number;
  isNearest: boolean;
  status: "AVAILABLE" | "ASSIGNED" | "BUSY";
}

const DriverAvatar: React.FC<{
  photo?: string;
  name: string;
  size?: "sm" | "md" | "lg";
  vehicleType?: string;
}> = ({ photo, name, size = "md", vehicleType = "" }) => {
  const [imgError, setImgError] = useState(false);
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sizeClasses = {
    sm: "w-9 h-9 text-xs",
    md: "w-11 h-11 text-sm",
    lg: "w-13 h-13 text-base",
  }[size];

  const is2W = vehicleType.toLowerCase().includes("two-wheeler") || vehicleType.toLowerCase().includes("2w");
  const is3W = vehicleType.toLowerCase().includes("ape") || vehicleType.toLowerCase().includes("auto");
  const vehicleBadge = is2W ? "🛵" : is3W ? "🛺" : "🚐";

  return (
    <div className="relative flex-shrink-0">
      {photo && !imgError ? (
        <img
          src={photo}
          alt={name}
          onError={() => setImgError(true)}
          className={`${sizeClasses} rounded-full object-cover border border-[var(--aa-line)] shadow-xs`}
        />
      ) : (
        <div
          className={`${sizeClasses} rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-bold flex items-center justify-center border border-emerald-500/40 shadow-xs`}
        >
          {initials}
        </div>
      )}
      <span
        title={vehicleType || "Courier Vehicle"}
        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--aa-white)] border border-[var(--aa-line)] shadow-xs flex items-center justify-center text-[10px] leading-none"
      >
        {vehicleBadge}
      </span>
    </div>
  );
};

const DEFAULT_FLEET: CourierDriver[] = [
  {
    id: "NGO-VOL-402",
    name: "Vikram Sharma",
    ngo_affiliation: "Aahar Mitra Rapid Fleet",
    phone: "+91 98111 22334",
    vehicle_type: "Tata Ace EV Insulated Van (DL-1Y-5521)",
    photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&auto=format&fit=crop&q=80",
    rating: "4.9 / 5.0",
    distance_km: 0.8,
    eta_minutes: 4,
    completed_rescues: 142,
    isNearest: true,
    status: "ASSIGNED",
  },
  {
    id: "NGO-VOL-405",
    name: "Priya Verma",
    ngo_affiliation: "Feeding India Logistics Wing",
    phone: "+91 98110 55932",
    vehicle_type: "Piaggio Ape E-Xtra EV (DL-1L-8820)",
    photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80",
    rating: "4.8 / 5.0",
    distance_km: 1.4,
    eta_minutes: 7,
    completed_rescues: 98,
    isNearest: false,
    status: "AVAILABLE",
  },
  {
    id: "NGO-VOL-401",
    name: "Rahul Sharma",
    ngo_affiliation: "Robin Hood Army Delhi Sector",
    phone: "+91 98110 44821",
    vehicle_type: "Electric Cargo Two-Wheeler (DL-3S-4912)",
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
    rating: "4.9 / 5.0",
    distance_km: 2.1,
    eta_minutes: 10,
    completed_rescues: 185,
    isNearest: false,
    status: "AVAILABLE",
  },
  {
    id: "NGO-VOL-406",
    name: "Deepa Rawat",
    ngo_affiliation: "Aahar Mitra Cold-Chain Unit",
    phone: "+91 98111 66112",
    vehicle_type: "Insulated Tempo Van (DL-2W-9021)",
    photo: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80",
    rating: "4.8 / 5.0",
    distance_km: 2.9,
    eta_minutes: 14,
    completed_rescues: 112,
    isNearest: false,
    status: "AVAILABLE",
  },
  {
    id: "NGO-VOL-407",
    name: "Vikram Rathore",
    ngo_affiliation: "Delhi Disaster Relief Fleet",
    phone: "+91 98111 77223",
    vehicle_type: "Tata Ace EV Refrigerated (UP-16-5512)",
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80",
    rating: "4.7 / 5.0",
    distance_km: 3.5,
    eta_minutes: 17,
    completed_rescues: 76,
    isNearest: false,
    status: "AVAILABLE",
  },
];

export const DispatchTracker: React.FC<DispatchTrackerProps> = ({
  batchId = "AA-2026-00081",
  onStatusChanged,
  incomingNotice,
  onClearIncomingNotice,
  onNavigateTab,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);

  const [dispatches, setDispatches] = useState<any[]>([]);
  const [selectedDispatch, setSelectedDispatch] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Multi-Driver Fleet State (Blinkit / Rapido Model)
  const [fleetDrivers, setFleetDrivers] = useState<CourierDriver[]>(DEFAULT_FLEET);
  const [activeDriver, setActiveDriver] = useState<CourierDriver>(DEFAULT_FLEET[0]);
  const [deliveryMode, setDeliveryMode] = useState<"PLATFORM_DELIVERY" | "NGO_SELF_PICKUP" | "THIRD_PARTY_PICKUP">("PLATFORM_DELIVERY");

  // Optical Scanner State
  const [isScanningViewfinder, setIsScanningViewfinder] = useState(false);
  const [scanType, setScanType] = useState<"PICKUP" | "DELIVERY" | null>(null);
  const [lastScannedPayload, setLastScannedPayload] = useState<any | null>(null);

  const loadDispatches = async (targetId?: string) => {
    try {
      setIsLoading(true);
      const [dispatchData, fleetData] = await Promise.all([
        fetchDispatches().catch(() => []),
        fetchFleet().catch(() => null)
      ]);

      setDispatches(dispatchData);
      if (dispatchData.length > 0) {
        const idToSelect = targetId || selectedDispatch?.id || dispatchData[0].id;
        const matching = dispatchData.find((d: any) => d.id === idToSelect) || dispatchData[0];
        setSelectedDispatch(matching);
        if (matching.delivery_mode) {
          setDeliveryMode(matching.delivery_mode);
        }
      }

      // If backend returns fleet items, merge them
      if (fleetData && fleetData.fleet && fleetData.fleet.length >= 4) {
        const mapped = fleetData.fleet.slice(0, 5).map((v: any, index: number) => {
          const fallback = DEFAULT_FLEET[index] || DEFAULT_FLEET[0];
          return {
            id: v.id,
            name: v.name || fallback.name,
            ngo_affiliation: fallback.ngo_affiliation,
            phone: v.phone || fallback.phone,
            vehicle_type: v.license_plate ? `${v.vehicle_type} (${v.license_plate})` : fallback.vehicle_type,
            photo: fallback.photo,
            rating: `${v.rating || 4.8} / 5.0`,
            distance_km: fallback.distance_km,
            eta_minutes: fallback.eta_minutes,
            completed_rescues: fallback.completed_rescues,
            isNearest: index === 0,
            status: index === 0 ? "ASSIGNED" : "AVAILABLE"
          } as CourierDriver;
        });
        setFleetDrivers(mapped);
        setActiveDriver(mapped[0]);
      }
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to load dispatches");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDispatches();
  }, []);

  const handleSelectDriver = (driver: CourierDriver) => {
    setActiveDriver(driver);
    setFleetDrivers((prev) =>
      prev.map((d) => ({
        ...d,
        status: d.id === driver.id ? "ASSIGNED" : "AVAILABLE"
      }))
    );
    setActionMessage(
      language === "hi"
        ? `चालक बदला गया: ${driver.name} (${driver.distance_km} किमी दूरी) को सौंपा गया। व्यवस्थापक एवं चालक को सूचना प्रेषित।`
        : `Courier assigned to ${driver.name} (${driver.distance_km} km away). Notification verified with Central Admin.`
    );
    setTimeout(() => setActionMessage(null), 4500);
  };

  const handleCreateNewDispatch = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const disp = await createDispatch(batchId, activeDriver.id, deliveryMode);
      setSelectedDispatch(disp);
      setActionMessage(
        language === "hi"
          ? `प्रेषण ${disp.id} (${deliveryMode === "PLATFORM_DELIVERY" ? "हमारे द्वारा डिलीवरी" : deliveryMode === "NGO_SELF_PICKUP" ? "एनजीओ स्वयं पिकअप" : "थर्ड पार्टी कूरियर"}) तैयार किया गया।`
          : `Dispatch ${disp.id} (${deliveryMode}) initialized.`
      );
      await loadDispatches(disp.id);
      if (onStatusChanged) onStatusChanged();
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to create dispatch");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDispatchStep = async (action: string) => {
    if (!selectedDispatch) return;
    try {
      setActionLoading(true);
      setErrorMessage(null);

      const nextStatus =
        action === "ACCEPT"
          ? "ACCEPTED"
          : action === "ARRIVED_PICKUP"
          ? "ARRIVED_PICKUP"
          : action === "CONFIRM_PICKUP"
          ? "PICKED_UP"
          : action === "START_DELIVERY"
          ? "EN_ROUTE_DELIVERY"
          : action === "ARRIVED_DELIVERY"
          ? "ARRIVED_DELIVERY"
          : action === "CONFIRM_DELIVERY"
          ? "DELIVERED"
          : "ASSIGNED";

      const updated = await updateDispatchAction(
        selectedDispatch.id,
        action,
        `Step completed by ${activeDriver.name} via Rapid Courier Console`
      );

      setSelectedDispatch(updated);
      await loadDispatches(updated.id);
      if (onStatusChanged) onStatusChanged();

      const messages: Record<string, { en: string; hi: string }> = {
        ACCEPT: {
          en: "Courier driver accepted assignment. Navigation to donor banquet engaged.",
          hi: "कूरियर चालक ने प्रेषण स्वीकार किया। दाता बैंक्वेट की ओर नेविगेशन प्रारंभ।"
        },
        ARRIVED_PICKUP: {
          en: "Arrival registered at banquet. Present digital QR to donor supervisor.",
          hi: "बैंक्वेट स्थल पर आगमन दर्ज। दाता पर्यवेक्षक को डिजिटल क्यूआर प्रस्तुत करें।"
        },
        CONFIRM_PICKUP: {
          en: "Food custody transferred! Cambro thermal boxes sealed at 68.5°C.",
          hi: "भोजन कस्टडी हस्तांतरित! कैम्ब्रो बॉक्स 68.5°C पर सीलबंद।"
        },
        START_DELIVERY: {
          en: "En route to destination shelter. Golden-hour timer active (18 min ETA).",
          hi: "गंतव्य आश्रय की ओर प्रस्थान। गोल्डन-ऑवर टाइमर सक्रिय (18 मिनट ईटीए)।"
        },
        ARRIVED_DELIVERY: {
          en: "Arrived at shelter. Present digital handover QR to receiver incharge.",
          hi: "आश्रय स्थल पर पहुंचे। प्राप्तकर्ता प्रभारी को डिजिटल हैंडओवर क्यूआर प्रस्तुत करें।"
        },
        CONFIRM_DELIVERY: {
          en: "Delivery verified and completed! Food passport closed and 80G certificate signed.",
          hi: "सुपुर्दगी सत्यापित एवं पूर्ण! खाद्य पासपोर्ट बंद और 80G प्रमाणपत्र हस्ताक्षरित।"
        }
      };

      setActionMessage(messages[action]?.[language] || "Dispatch status updated.");
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to update dispatch step");
    } finally {
      setActionLoading(false);
    }
  };

  const triggerSimulatedScanner = (type: "PICKUP" | "DELIVERY") => {
    setScanType(type);
    setIsScanningViewfinder(true);
    setTimeout(async () => {
      setIsScanningViewfinder(false);
      if (type === "PICKUP") {
        setLastScannedPayload({
          type: "PICKUP_CONFIRMED",
          batch_id: selectedDispatch?.batch_id || batchId,
          hash: "sha256:4a8b29f0e137c892...",
          timestamp: new Date().toLocaleTimeString(),
          temperature: "68.5°C",
          meals_count: selectedDispatch?.total_meals || 80,
          donor_signoff: "Grand Crystal Banquet Manager (Sunil Grover)",
          volunteer_custody: activeDriver.name
        });
        await handleDispatchStep("CONFIRM_PICKUP");
      } else {
        setLastScannedPayload({
          type: "DELIVERY_CONFIRMED",
          batch_id: selectedDispatch?.batch_id || batchId,
          hash: "sha256:c394d018fe93b4a1...",
          timestamp: new Date().toLocaleTimeString(),
          shelter: "Aahar Mitra Foundation (Lajpat Nagar IV)",
          receiver_signoff: "Dr. Sunita Rao (Shelter Incharge)",
          certificate_id: "80G-CSR-2026-0081",
          status: "DELIVERED_AND_CONSUMED"
        });
        await handleDispatchStep("CONFIRM_DELIVERY");
      }
    }, 1800);
  };

  const currentStatus = selectedDispatch?.status || "ASSIGNED";
  const stageIndex =
    currentStatus === "ASSIGNED"
      ? 0
      : currentStatus === "ACCEPTED"
      ? 1
      : currentStatus === "ARRIVED_PICKUP"
      ? 2
      : currentStatus === "PICKED_UP" || currentStatus === "EN_ROUTE_DELIVERY"
      ? 3
      : currentStatus === "ARRIVED_DELIVERY" || currentStatus === "DELIVERED"
      ? 4
      : 0;

  const steps = [
    {
      num: 1,
      title: language === "hi" ? "चालक आवंटन" : "Driver Assignment",
      desc: language === "hi" ? "कूरियर स्वीकार" : "Accept dispatch",
    },
    {
      num: 2,
      title: language === "hi" ? "बैंक्वेट आगमन" : "Banquet Arrival",
      desc: language === "hi" ? "स्थल चेक-इन" : "Venue check-in",
    },
    {
      num: 3,
      title: language === "hi" ? "पिकअप स्कैन" : "Pickup Scan",
      desc: language === "hi" ? "खाद्य पासपोर्ट" : "Food passport",
    },
    {
      num: 4,
      title: language === "hi" ? "आश्रय पारगमन" : "Shelter Transit",
      desc: language === "hi" ? "मार्ग में" : "En route",
    },
    {
      num: 5,
      title: language === "hi" ? "सुपुर्दगी हैंडओवर" : "Delivery Handover",
      desc: language === "hi" ? "कस्टडी पूर्ण" : "Custody signed",
    },
  ];

  return (
    <div
      style={{ fontFamily: appleFontFamily }}
      className="max-w-6xl mx-auto space-y-6 text-[var(--aa-ink)] antialiased p-4 sm:p-6"
    >
      {/* Top Header Card */}
      <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-[var(--aa-muted)]">
              {language === "hi" ? "लॉजिस्टिक्स प्रेषण पोर्टल" : "Logistics Dispatch Portal"}
            </span>
            <span className="text-neutral-300 dark:text-[var(--text-secondary)]">•</span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {language === "hi" ? "सत्यापित कस्टडी श्रृंखला" : "Chain of Custody Active"}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--aa-ink)] mt-1">
            {language === "hi" ? "त्वरित कूरियर चालक कंसोल" : "Rapid Courier Driver Console"}
          </h1>
          <p className="text-sm text-[var(--aa-muted)] mt-1">
            {language === "hi"
              ? "ब्लिंकिट एवं रैपिडो मॉडल: निकटतम चालक स्वचालित आवंटन, केंद्रीय व्यवस्थापक प्रसारण, और सत्यापित कस्टडी।"
              : "Blinkit & Rapido model: Auto-dispatch to nearest courier, simultaneous Admin notification, and verified chain of custody."}
          </p>
        </div>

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
                onClick={() => onNavigateTab("iot")}
                className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
              >
                {language === "hi" ? "IoT टेलीमेट्री" : "IoT Sensor"}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("passport")}
                className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
              >
                {language === "hi" ? "फूड पासपोर्ट" : "Food Passport"}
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
            onClick={handleCreateNewDispatch}
            disabled={isLoading}
            className="px-4 py-2 text-xs font-medium rounded-full bg-[var(--aa-panel)] hover:bg-[var(--aa-hover)] text-[var(--text-secondary)] hover:text-[var(--aa-text-primary)] border border-[var(--aa-line)] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {language === "hi" ? "प्रेषण मार्ग पुनः प्रारंभ करें" : "Reset Route"}
          </button>
        </div>
      </div>

      {/* 3 Delivery Options: Platform Delivery (Charges Apply), NGO Self Pick-up (Free), Third-Party Courier */}
      <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--aa-line)]/60 pb-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[var(--aa-ink)] flex items-center gap-2">
              <span>🚚 {language === "hi" ? "डिलीवरी एवं परिवहन विकल्प" : "Delivery & Transport Options"}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200">
                {language === "hi" ? "3 विकल्प उपलब्ध" : "3 Options Available"}
              </span>
            </h2>
            <p className="text-xs text-[var(--aa-muted)] mt-0.5">
              {language === "hi"
                ? "प्रेषण मोड चुनें — हमारे वाहन बेड़े (शुल्क लागू), एनजीओ सेल्फ-पिकअप (निःशुल्क), या थर्ड-पार्टी कूरियर पार्टनर्स द्वारा।"
                : "Select dispatch fulfillment mode — platform electric fleet (charges apply), NGO self pickup (free), or third-party courier partner."}
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs font-medium text-[var(--aa-muted)] block">
              {language === "hi" ? "अनुमानित रसद शुल्क" : "Estimated Logistics Fee"}
            </span>
            <span className="text-sm font-bold text-[var(--aa-ink)]">
              {deliveryMode === "PLATFORM_DELIVERY"
                ? (language === "hi" ? "₹75 (शुल्क लागू)" : "₹75 (Charges Apply)")
                : deliveryMode === "NGO_SELF_PICKUP"
                ? (language === "hi" ? "₹0 (निःशुल्क)" : "₹0 (Free)")
                : (language === "hi" ? "₹140 (थर्ड-पार्टी दर)" : "₹140 (Partner Fare)")}
            </span>
          </div>
        </div>

        {/* 3 Selectable Mode Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-left">
          {/* 1. Delivery by Us */}
          <button
            type="button"
            onClick={() => setDeliveryMode("PLATFORM_DELIVERY")}
            className={`p-4 rounded-xl border-2 transition-all text-left flex flex-col justify-between gap-3 cursor-pointer ${
              deliveryMode === "PLATFORM_DELIVERY"
                ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/30 shadow-sm"
                : "border-[var(--aa-line)] bg-[var(--aa-panel)]/40 hover:bg-[var(--aa-hover)]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-600 text-white">
                  {language === "hi" ? "हमारे द्वारा डिलीवरी" : "Delivery by Us"}
                </span>
                <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                  ₹75 {language === "hi" ? "शुल्क लागू" : "charges apply"}
                </span>
              </div>
              <h3 className="font-semibold text-sm text-[var(--aa-ink)]">
                {language === "hi" ? "आपका आहार समर्पित ईवी फ्लीट" : "Aapka Aahar EV Fleet"}
              </h3>
              <p className="text-xs text-[var(--aa-muted)] mt-1">
                {language === "hi"
                  ? "तापमान-नियंत्रित कैम्ब्रो इंसुलेटेड बॉक्स, प्रशिक्षित कूरियर, और रीयल-टाइम जीपीएस टेलीमेट्री।"
                  : "Temperature-monitored Cambro insulated boxes (>65°C / <4°C), trained couriers, live telemetry."}
              </p>
            </div>
            <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1 border-t border-blue-200 dark:border-blue-900/50 pt-2">
              <span>✓ {language === "hi" ? "चार्जेस लागू · कोल्ड-चेन सुरक्षित" : "Charges Apply · Cold-chain verified"}</span>
            </div>
          </button>

          {/* 2. NGO Self Pick-up */}
          <button
            type="button"
            onClick={() => setDeliveryMode("NGO_SELF_PICKUP")}
            className={`p-4 rounded-xl border-2 transition-all text-left flex flex-col justify-between gap-3 cursor-pointer ${
              deliveryMode === "NGO_SELF_PICKUP"
                ? "border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-sm"
                : "border-[var(--aa-line)] bg-[var(--aa-panel)]/40 hover:bg-[var(--aa-hover)]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-600 text-white">
                  {language === "hi" ? "एनजीओ स्वयं पिकअप" : "NGO Self Pick-up"}
                </span>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {language === "hi" ? "निःशुल्क (Free)" : "₹0 (Free)"}
                </span>
              </div>
              <h3 className="font-semibold text-sm text-[var(--aa-ink)]">
                {language === "hi" ? "आश्रय / एनजीओ वाहन पिकअप" : "Shelter / NGO Vehicle"}
              </h3>
              <p className="text-xs text-[var(--aa-muted)] mt-1">
                {language === "hi"
                  ? "प्राप्तकर्ता एनजीओ सीधे दाता के पते पर अपना वाहन/स्वयंसेवक भेजकर भोजन संग्रह करता है।"
                  : "Recipient NGO arranges their own vehicle or volunteers to collect surplus directly from donor."}
              </p>
            </div>
            <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1 border-t border-emerald-200 dark:border-emerald-900/50 pt-2">
              <span>✓ {language === "hi" ? "शून्य शुल्क · सीधा हैंडओवर" : "Zero logistics cost · Direct handover"}</span>
            </div>
          </button>

          {/* 3. Third-Party Pick-up */}
          <button
            type="button"
            onClick={() => setDeliveryMode("THIRD_PARTY_PICKUP")}
            className={`p-4 rounded-xl border-2 transition-all text-left flex flex-col justify-between gap-3 cursor-pointer ${
              deliveryMode === "THIRD_PARTY_PICKUP"
                ? "border-purple-600 bg-purple-50/60 dark:bg-purple-950/30 shadow-sm"
                : "border-[var(--aa-line)] bg-[var(--aa-panel)]/40 hover:bg-[var(--aa-hover)]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-600 text-white">
                  {language === "hi" ? "थर्ड-पार्टी पिकअप" : "Third-Party Pick-up"}
                </span>
                <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
                  ~₹140
                </span>
              </div>
              <h3 className="font-semibold text-sm text-[var(--aa-ink)]">
                {language === "hi" ? "Dunzo / Porter / Swiggy Genie" : "Dunzo / Porter / Swiggy"}
              </h3>
              <p className="text-xs text-[var(--aa-muted)] mt-1">
                {language === "hi"
                  ? "ऑन-डिमांड थर्ड-पार्टी लॉजिस्टिक्स एपीआई द्वारा 15 मिनट में निकटतम राइडर असाइनमेंट।"
                  : "Automated API dispatch to on-demand courier partners for rapid 15-minute doorstep pickup."}
              </p>
            </div>
            <div className="text-[11px] font-medium text-purple-700 dark:text-purple-400 flex items-center gap-1 border-t border-purple-200 dark:border-purple-900/50 pt-2">
              <span>✓ {language === "hi" ? "ऑन-डिमांड राइडर · एपीआई ऑटोमेटेड" : "On-demand rider · API automated"}</span>
            </div>
          </button>
        </div>
      </div>

      {/* PROMINENT BROADCAST BANNER: NOTIFIED BOTH ADMIN & COURIER DRIVER */}
      <div className="ui-card p-5 space-y-3 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--border-color)] pb-3">
          <div className="flex items-center space-x-2">
            <span className="ui-badge badge-success">
              DISPATCH BROADCAST DELIVERED
            </span>
            <span className="text-[13px] text-[var(--text-secondary)]">
              {language === "hi"
                ? "यह अनुरोध केंद्रीय व्यवस्थापक एवं कूरियर चालक दोनों को प्राप्त हो चुका है।"
                : "This request has arrived to both Central Admin and Courier Driver."}
            </span>
          </div>
          <span className="ui-meta">
            {incomingNotice?.timestamp ? `Dispatched at: ${incomingNotice.timestamp}` : `Broadcast: ${new Date().toLocaleTimeString()}`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
          <div>
            <span className="text-[12px] text-[var(--aa-muted)] block">
              Rescue Food Batch
            </span>
            <span className="font-semibold text-sm block">
              {incomingNotice?.batchId || selectedDispatch?.batch_id || batchId}
            </span>
            <div className="text-[12px] text-neutral-300 dark:text-[var(--text-secondary)] mt-0.5">
              {incomingNotice?.foodName || selectedDispatch?.food_name || "Assorted Fresh Meal (80 Meals)"}
            </div>
          </div>

          <div>
            <span className="text-[12px] text-[var(--aa-muted)] block">
              Pickup Donor Location
            </span>
            <span className="font-semibold text-sm truncate block">
              {incomingNotice?.origin || "Grand Crystal Banquet Hall, Ring Road"}
            </span>
            <div className="text-[12px] text-neutral-300 dark:text-[var(--text-secondary)] mt-0.5">
              South Extension II, New Delhi
            </div>
          </div>

          <div>
            <span className="text-[12px] text-[var(--aa-muted)] block">
              Destination Shelter
            </span>
            <span className="font-semibold text-sm truncate block">
              {incomingNotice?.receiverName || "Aahar Mitra Foundation"}
            </span>
            <div className="text-[12px] text-neutral-300 dark:text-[var(--text-secondary)] mt-0.5">
              {incomingNotice?.destination || "Lajpat Nagar IV, New Delhi"}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-neutral-800 text-[12px] text-[var(--aa-muted)] dark:text-[var(--text-secondary)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <span>
            {language === "hi"
              ? "निकटतम उपलब्ध कूरियर को स्वतः सौंपा गया (ब्लिंकिट/रैपिडो मॉडल)। अन्य चालक नीचे से चुने जा सकते हैं।"
              : "Auto-routed to nearest courier driver in 5 km pool (Blinkit / Rapido model). You may also switch drivers below."}
          </span>
          <span className="text-emerald-400 dark:text-emerald-700 font-medium">
            Active: {activeDriver.name} ({activeDriver.distance_km} km away)
          </span>
        </div>
      </div>

      {actionMessage && (
        <div className="bg-[var(--aa-panel)] dark:bg-neutral-900/60 border border-[var(--aa-line)] p-4 rounded-xl text-xs text-[var(--text-secondary)] flex items-center justify-between animate-fadeIn">
          <span>{actionMessage}</span>
          <span className="text-[12px] text-[var(--aa-muted)]">
            {new Date().toLocaleTimeString()}
          </span>
        </div>
      )}

      {errorMessage && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 p-4 rounded-xl text-xs text-rose-700 dark:text-rose-300">
          {errorMessage}
        </div>
      )}

      {/* 5-Stage Segmented Progress Tracker */}
      <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--aa-line)]/80 mb-4">
          <span className="text-xs font-medium text-[var(--aa-muted)]">
            {language === "hi" ? "अभियान प्रगति (5 चरण)" : "Mission Progression (5 Stages)"}
          </span>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {language === "hi"
              ? `चरण ${stageIndex + 1} / 5`
              : `Stage ${stageIndex + 1} of 5`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {steps.map((item, idx) => {
            const isCompleted = stageIndex > idx;
            const isCurrent = stageIndex === idx;

            return (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border transition-all ${ isCompleted ? "bg-[var(--aa-panel)] dark:bg-neutral-900/50 border-[var(--aa-line)] text-[var(--aa-ink)]" : isCurrent ? "bg-[var(--accent-electric)] text-white border-transparent shadow-none" : "bg-transparent border-[var(--aa-line)]/60 text-[var(--aa-muted)] dark:text-[var(--text-secondary)]" }`}
              >
                <div className="flex items-center justify-between mb-1 text-[12px]">
                  <span className="font-semibold">{`0${item.num}`}</span>
                  <span className="text-[12px] font-medium">
                    {isCompleted
                      ? language === "hi" ? "पूर्ण" : "Completed"
                      : isCurrent
                      ? language === "hi" ? "सक्रिय" : "Active"
                      : language === "hi" ? "लंबित" : "Pending"}
                  </span>
                </div>
                <div className="text-xs font-semibold truncate">{item.title}</div>
                <div
                  className={`text-[12px] truncate mt-0.5 ${ isCurrent ? "text-neutral-300 dark:text-[var(--text-secondary)]" : "text-[var(--aa-muted)]" }`}
                >
                  {item.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Courier Console & Route Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Driver Console & Primary Action Flow */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Driver Profile Card */}
          <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--aa-line)]/80">
              <div>
                <span className="text-xs font-semibold text-[var(--aa-muted)]">
                  {language === "hi" ? "सक्रिय कूरियर चालक" : "Active Courier Driver"}
                </span>
                <h2 className="text-base font-semibold text-[var(--aa-ink)] mt-0.5">
                  {activeDriver.name}
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[12px] font-medium bg-[var(--aa-panel)] text-[var(--text-secondary)] border border-[var(--aa-line)]">
                {activeDriver.id}
              </span>
            </div>

            <div className="flex items-start space-x-4 p-4 rounded-xl bg-[var(--aa-panel)] dark:bg-neutral-900/50 border border-[var(--aa-line)]/70 dark:border-neutral-800">
              <DriverAvatar
                photo={activeDriver.photo}
                name={activeDriver.name}
                size="lg"
                vehicleType={activeDriver.vehicle_type}
              />
              <div className="space-y-1 text-xs text-[var(--text-secondary)] flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--aa-ink)] font-semibold text-sm">
                    {activeDriver.ngo_affiliation}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1">
                    ★ {activeDriver.rating}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] flex items-center gap-2">
                  <span className="font-medium text-[var(--aa-ink)]">{activeDriver.vehicle_type}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--aa-muted)] pt-0.5">
                  <span>📞 {activeDriver.phone}</span>
                  <span>•</span>
                  <span>📍 {activeDriver.distance_km} km {language === "hi" ? "दूरी" : "away"}</span>
                  <span>•</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">✓ {activeDriver.completed_rescues} {language === "hi" ? "सफल बचाव" : "rescues"}</span>
                </div>
              </div>
            </div>

            {/* ACTION STEP 1: ACCEPT DISPATCH */}
            {stageIndex === 0 && (
              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-xl bg-[var(--aa-panel)] dark:bg-neutral-900/50 border border-[var(--aa-line)] text-xs flex items-center justify-between text-[var(--text-secondary)]">
                  <span>
                    {language === "hi"
                      ? "80 भोजन का प्रेषण सौंपा गया। अपेक्षित आगमन समय: 4 मिनट।"
                      : `Assigned for 80 hot meals rescue. Estimated transit to pickup: ${activeDriver.eta_minutes} minutes.`}
                  </span>
                  <span className="font-semibold text-[var(--aa-ink)]">
                    ETA: {activeDriver.eta_minutes} MIN
                  </span>
                </div>

                <button
                  onClick={() => handleDispatchStep("ACCEPT")}
                  disabled={actionLoading}
                  className="w-full py-3 px-4 ui-btn ui-btn-primary"
                >
                  {language === "hi"
                    ? "प्रेषण स्वीकार करें और प्रस्थान करें"
                    : "Accept Assignment and Start Route"}
                </button>
              </div>
            )}

            {/* ACTION STEP 2: ARRIVAL AT BANQUET */}
            {stageIndex === 1 && (
              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-xl bg-[var(--aa-panel)] dark:bg-neutral-900/50 border border-[var(--aa-line)] text-xs flex items-center justify-between text-[var(--text-secondary)]">
                  <span>
                    {language === "hi"
                      ? "ग्रैंड क्रिस्टल बैंक्वेट की ओर प्रस्थान जारी (दूरी: 0.8 किमी)।"
                      : "En route to Grand Crystal Banquet Hall (0.8 km distance)."}
                  </span>
                  <span className="font-semibold text-[var(--aa-ink)] text-[12px]">
                    {language === "hi" ? "मार्ग में" : "In Transit"}
                  </span>
                </div>

                <button
                  onClick={() => handleDispatchStep("ARRIVED_PICKUP")}
                  disabled={actionLoading}
                  className="w-full py-3 px-4 ui-btn ui-btn-primary"
                >
                  {language === "hi"
                    ? "बैंक्वेट हॉल पर पहुंचे (चेक-इन दर्ज करें)"
                    : "Confirm Arrival at Banquet (Check-In)"}
                </button>
              </div>
            )}

            {/* ACTION STEP 3: BANQUET SPOT QR CODE & SCANNER */}
            {stageIndex === 2 && (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--aa-ink)]">
                      {language === "hi"
                        ? "बैंक्वेट खाद्य पासपोर्ट क्यूआर सत्यापन"
                        : "Banquet Food Passport QR Verification"}
                    </span>
                    <span className="text-[12px] px-2 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-[var(--text-secondary)] font-medium">
                      {language === "hi" ? "दाता स्थल पर प्रस्तुत" : "Presented at Source"}
                    </span>
                  </div>

                  {/* QR Code Visual Component */}
                  <div className="p-4 bg-[var(--aa-white)] dark:bg-neutral-950 rounded-xl border border-[var(--aa-line)] flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="w-24 h-24 bg-neutral-900 dark:bg-[var(--aa-panel)] p-2 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-full h-full text-white dark:text-[var(--aa-ink)]" viewBox="0 0 100 100" fill="currentColor">
                        <rect x="0" y="0" width="30" height="30" fill="white" />
                        <rect x="5" y="5" width="20" height="20" fill="black" />
                        <rect x="10" y="10" width="10" height="10" fill="white" />
                        <rect x="70" y="0" width="30" height="30" fill="white" />
                        <rect x="75" y="5" width="20" height="20" fill="black" />
                        <rect x="80" y="10" width="10" height="10" fill="white" />
                        <rect x="0" y="70" width="30" height="30" fill="white" />
                        <rect x="5" y="75" width="20" height="20" fill="black" />
                        <rect x="10" y="80" width="10" height="10" fill="white" />
                        <rect x="35" y="10" width="10" height="25" fill="white" />
                        <rect x="50" y="5" width="15" height="10" fill="white" />
                        <rect x="35" y="45" width="30" height="15" fill="white" />
                        <rect x="75" y="40" width="15" height="25" fill="white" />
                        <rect x="40" y="70" width="25" height="25" fill="white" />
                        <rect x="70" y="75" width="25" height="10" fill="white" />
                      </svg>
                    </div>

                    <div className="text-xs text-[var(--text-secondary)] space-y-1 flex-1">
                      <div className="font-semibold text-[var(--aa-ink)]">
                        {language === "hi" ? "बैच आईडी:" : "Batch:"} {selectedDispatch?.batch_id || batchId}
                      </div>
                      <div>
                        {language === "hi" ? "मात्रा:" : "Quantity:"}{" "}
                        <span className="font-medium text-[var(--aa-ink)]">
                          {selectedDispatch?.total_meals || 80}{" "}
                          {language === "hi" ? "शाकाहारी भोजन" : "Vegetarian Meals"}
                        </span>
                      </div>
                      <div className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {language === "hi"
                          ? "संचित तापमान: 68.5°C (सुरक्षित गर्म संचयन)"
                          : "Held Temperature: 68.5°C (Safe Hot Holding)"}
                      </div>
                      <div className="text-[12px] text-[var(--aa-muted)]">
                        {language === "hi"
                          ? "4x इंसुलेटेड थर्मल कैम्ब्रो बॉक्स में सीलबंद"
                          : "Sealed in 4x Insulated Thermal Cambro Units"}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => triggerSimulatedScanner("PICKUP")}
                    disabled={isScanningViewfinder || actionLoading}
                    className="w-full py-3 px-4 ui-btn ui-btn-primary"
                  >
                    {isScanningViewfinder
                      ? language === "hi"
                        ? "सत्यापन जारी..."
                        : "Verifying cryptographic signature..."
                      : language === "hi"
                      ? "खाद्य पासपोर्ट पिकअप क्यूआर स्कैन करें"
                      : "Scan Food Passport Pickup QR"}
                  </button>
                </div>
              </div>
            )}

            {/* ACTION STEP 4: START TRANSIT TO SHELTER */}
            {stageIndex === 3 && (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl bg-[var(--aa-panel)] dark:bg-neutral-900/50 border border-[var(--aa-line)] text-xs space-y-1">
                  <div className="font-semibold text-[var(--aa-ink)]">
                    {language === "hi"
                      ? "खाद्य पासपोर्ट सत्यापित — कस्टडी हस्तांतरित"
                      : "Food Passport Verified — Custody Transferred"}
                  </div>
                  <div className="text-[var(--aa-muted)]">
                    {language === "hi"
                      ? "80 भोजन वाहन में लोड किए गए। कैम्ब्रो बॉक्स सील अक्षुण्ण।"
                      : "80 hot meals secured in temperature-regulated thermal units. Ready for shelter transit."}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => handleDispatchStep("START_DELIVERY")}
                    disabled={actionLoading}
                    className="flex-1 py-3 px-4 ui-btn ui-btn-primary"
                  >
                    {language === "hi"
                      ? "आहार मित्र आश्रय की ओर प्रस्थान"
                      : "Start Route to Shelter"}
                  </button>

                  <button
                    onClick={() => handleDispatchStep("ARRIVED_DELIVERY")}
                    disabled={actionLoading}
                    className="px-4 py-3 rounded-xl border border-[var(--border-color-light)] hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800 text-[var(--text-secondary)] text-xs font-medium transition-colors"
                  >
                    {language === "hi" ? "आश्रय आगमन" : "Arrived at Shelter"}
                  </button>
                </div>
              </div>
            )}

            {/* ACTION STEP 5: SHELTER HANDOVER */}
            {stageIndex === 4 && (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--aa-ink)]">
                      {language === "hi"
                        ? "आश्रय स्थल सुपुर्दगी एवं डिजिटल साइन-ऑफ"
                        : "Shelter Handover & Digital Sign-Off"}
                    </span>
                    <span className="text-[12px] px-2 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-[var(--text-secondary)] font-medium">
                      {currentStatus === "DELIVERED"
                        ? language === "hi" ? "हस्तांतरण पूर्ण" : "Handover Complete"
                        : language === "hi" ? "आगमन सत्यापित" : "Arrived at Shelter"}
                    </span>
                  </div>

                  {currentStatus === "DELIVERED" ? (
                    <div className="p-4 rounded-xl bg-[var(--aa-panel)] dark:bg-neutral-900 border border-[var(--border-color-light)] space-y-2">
                      <div className="font-semibold text-[var(--aa-ink)] text-xs">
                        {language === "hi"
                          ? "अभियान सफल — 80 भोजन वितरित"
                          : "Rescue Mission Complete — 80 Meals Handed Over"}
                      </div>
                      <div className="text-[12px] text-[var(--text-secondary)]">
                        {language === "hi"
                          ? "डिजिटल खाद्य पासपोर्ट कस्टडी श्रृंखला बंद। FSSAI दिशानिर्देशों का शत-प्रतिशत पालन।"
                          : "Custody chain validated. All 80 meals received within golden-hour thermal limits."}
                      </div>
                      <button
                        onClick={handleCreateNewDispatch}
                        className="ui-btn ui-btn-primary mt-2"
                      >
                        {language === "hi"
                          ? "नया खाद्य बचाव अभियान प्रारंभ करें"
                          : "Start Next Rescue Mission"}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => triggerSimulatedScanner("DELIVERY")}
                      disabled={isScanningViewfinder || actionLoading}
                      className="w-full py-3 px-4 ui-btn ui-btn-primary"
                    >
                      {isScanningViewfinder
                        ? language === "hi"
                          ? "सुपुर्दगी की पुष्टि हो रही है..."
                          : "Validating delivery hash..."
                        : language === "hi"
                        ? "सुपुर्दगी पुष्टि हेतु आश्रय क्यूआर कोड स्कैन करें"
                        : "Scan Shelter Handover QR Code"}
                    </button>
                  )}
                </div>

                {/* Handover Certificate */}
                {(lastScannedPayload || currentStatus === "DELIVERED") && (
                  <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] dark:bg-neutral-900/50 text-xs space-y-1.5 animate-fadeIn">
                    <div className="flex items-center justify-between font-semibold text-[var(--aa-ink)]">
                      <span>
                        {language === "hi"
                          ? "डिजिटल हैंडओवर एवं 80G प्रमाणपत्र जारी"
                          : "Digital Handover & 80G Certificate Issued"}
                      </span>
                      <span className="text-[12px] text-[var(--aa-muted)]">
                        #80G-CSR-2026-0081
                      </span>
                    </div>
                    <div className="text-[var(--text-secondary)] text-[12px]">
                      {language === "hi"
                        ? "80 भोजन सुरक्षित रूप से वितरित किए गए। शून्य खाद्य अपव्यय के साथ कस्टडी पूर्ण।"
                        : "80 meals delivered in compliance with FSSAI standards. Custody closed with zero food waste."}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* NEARBY DRIVERS LIST (BLINKIT / RAPIDO MODEL) */}
          <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--aa-line)]/80">
              <div>
                <span className="text-xs font-semibold text-[var(--aa-muted)]">
                  {language === "hi" ? "निकटतम कूरियर बेड़ा (5 किमी त्रिज्या)" : "Nearby Courier Fleet (5 km Radius)"}
                </span>
                <h2 className="text-base font-semibold text-[var(--aa-ink)] mt-0.5">
                  {language === "hi" ? "निकटतम चालक प्रेषण पूल (ब्लिंकिट / रैपिडो मॉडल)" : "Nearest Driver Pool (Blinkit & Rapido Model)"}
                </h2>
              </div>
              <span className="text-[12px] px-2.5 py-1 rounded-full bg-[var(--aa-panel)] text-[var(--text-secondary)]">
                {fleetDrivers.length} Couriers Active
              </span>
            </div>

            <div className="space-y-3">
              {fleetDrivers.map((driver) => {
                const isSelected = activeDriver.id === driver.id;
                return (
                  <div
                    key={driver.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${ isSelected ? "bg-[var(--accent-electric)] text-white border-transparent shadow-none" : "bg-[var(--aa-panel)] border-[var(--aa-line)] hover:border-neutral-400 dark:hover:border-neutral-600 text-[var(--text-secondary)]" }`}
                  >
                    <div className="flex items-center space-x-3.5 min-w-0">
                      <DriverAvatar
                        photo={driver.photo}
                        name={driver.name}
                        size="md"
                        vehicleType={driver.vehicle_type}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-sm truncate">{driver.name}</span>
                          {driver.isNearest && (
                            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${ isSelected ? "bg-neutral-800 text-emerald-400 dark:bg-[var(--aa-panel)] dark:text-emerald-700" : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300" }`}>
                              {language === "hi" ? "निकटतम" : "Nearest Driver"}
                            </span>
                          )}
                        </div>
                        <div className={`text-[12px] truncate mt-0.5 ${isSelected ? "text-neutral-300 dark:text-[var(--text-secondary)]" : "text-[var(--aa-muted)]"}`}>
                          {driver.vehicle_type}
                        </div>
                        <div className={`text-[11px] mt-0.5 ${isSelected ? "text-neutral-300 dark:text-[var(--text-secondary)]" : "text-[var(--aa-muted)]"}`}>
                          {driver.ngo_affiliation} • ★ {driver.rating} • {driver.completed_rescues} {language === "hi" ? "सफल" : "completed"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 self-end sm:self-center">
                      <div className="text-right">
                        <span className="text-sm font-semibold block">{driver.distance_km} km</span>
                        <span className={`text-[12px] ${isSelected ? "text-neutral-300 dark:text-[var(--text-secondary)]" : "text-[var(--aa-muted)]"}`}>
                          {driver.eta_minutes} mins ETA
                        </span>
                      </div>

                      {isSelected ? (
                        <span className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${ isSelected ? "bg-neutral-800 text-white dark:bg-[var(--aa-panel)] dark:text-[var(--aa-ink)] border border-neutral-700 dark:border-neutral-300" : "bg-neutral-200 text-[var(--text-secondary)]" }`}>
                          Selected
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSelectDriver(driver)}
                          className="px-3.5 py-1.5 ui-btn ui-btn-primary"
                        >
                          {language === "hi" ? "चालक चुनें" : "Assign Driver"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scanner Optical Viewfinder Simulation */}
          {isScanningViewfinder && (
            <div className="p-6 bg-[var(--aa-white)] border border-[var(--border-color-light)] rounded-2xl text-center space-y-3 animate-fadeIn">
              <div className="w-36 h-36 mx-auto border-2 border-dashed border-neutral-400 dark:border-neutral-600 rounded-2xl flex items-center justify-center relative">
                <span className="text-xs text-[var(--aa-muted)]">
                  {language === "hi" ? "क्यूआर संरेखित करें" : "Align QR Code"}
                </span>
              </div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {language === "hi"
                  ? "ऑप्टिकल स्कैनर सक्रिय — SHA-256 पासपोर्ट हैश का सत्यापन जारी..."
                  : "Optical Scanner Active — Validating SHA-256 Passport Hash..."}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Route Waypoints & Temperature Telemetry */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--aa-line)]/80">
              <span className="text-xs font-semibold text-[var(--aa-muted)]">
                {language === "hi" ? "अनुकूलित वेपॉइंट मार्ग" : "Optimized Waypoints"}
              </span>
              <span className="text-[12px] text-[var(--aa-muted)]">
                {language === "hi" ? "22 किमी/घंटा गति अंशांकन" : "22 km/h city speed"}
              </span>
            </div>

            {/* Waypoints Sequence */}
            <div className="space-y-4 text-xs">
              {/* Stop 1: Origin Banquet */}
              {(() => {
                const isPickupCompleted = stageIndex >= 3;
                const isArrivedPickup = stageIndex === 1;

                return (
                  <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[var(--aa-muted)]">
                        {language === "hi" ? "स्टॉप 1: मूल स्थल" : "Stop 1: Origin"}
                      </span>
                      <span
                        className={`text-[12px] px-2 py-0.5 rounded-full font-medium ${ isPickupCompleted ? "bg-neutral-200 dark:bg-neutral-800 text-[var(--text-secondary)]" : isArrivedPickup ? "ui-btn ui-btn-primary " : "bg-[var(--aa-panel)] text-[var(--aa-muted)]" }`}
                      >
                        {isPickupCompleted
                          ? language === "hi" ? "पिकअप पूर्ण" : "Picked Up"
                          : isArrivedPickup
                          ? language === "hi" ? "बैंक्वेट पर पहुंचे" : "At Banquet"
                          : language === "hi" ? "पिकअप लंबित" : "Pending Pickup"}
                      </span>
                    </div>

                    <div className="font-semibold text-[var(--aa-ink)]">
                      {incomingNotice?.origin || "Grand Crystal Banquet Hall"}
                    </div>
                    <div className="text-[12px] text-[var(--aa-muted)]">
                      {language === "hi" ? "रिंग रोड, साउथ एक्सटेंशन II" : "Ring Road, South Extension II"}
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)] pt-1">
                      {isPickupCompleted
                        ? language === "hi"
                          ? "80 भोजन एकत्र व इंसुलेटेड बॉक्स में सीलबंद (68.5°C)"
                          : "80 meals collected and sealed in Cambro units (68.5°C)"
                        : language === "hi"
                        ? "कार्य: इंसुलेटेड बॉक्स में 80 भोजन एकत्र करें"
                        : "Action: Collect 80 meals in insulated thermal units"}
                    </div>
                  </div>
                );
              })()}

              {/* Stop 2: Destination Shelter */}
              {(() => {
                const isDeliveryCompleted = currentStatus === "DELIVERED";
                const isDeliveryArrived = currentStatus === "ARRIVED_DELIVERY";
                const isInTransit = currentStatus === "EN_ROUTE_DELIVERY";

                return (
                  <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[var(--aa-muted)]">
                        {language === "hi" ? "स्टॉप 2: गंतव्य" : "Stop 2: Destination"}
                      </span>
                      <span
                        className={`text-[12px] px-2 py-0.5 rounded-full font-medium ${ isDeliveryCompleted ? "bg-neutral-200 dark:bg-neutral-800 text-[var(--text-secondary)]" : isDeliveryArrived ? "ui-btn ui-btn-primary " : isInTransit ? "bg-[var(--aa-panel)] text-[var(--text-secondary)]" : "bg-[var(--aa-panel)] text-[var(--aa-muted)]" }`}
                      >
                        {isDeliveryCompleted
                          ? language === "hi" ? "सुपुर्दगी पूर्ण" : "Delivered"
                          : isDeliveryArrived
                          ? language === "hi" ? "आश्रय पहुंचे" : "Arrived at Shelter"
                          : isInTransit
                          ? language === "hi" ? "मार्ग में (18 मिनट ईटीए)" : "En Route (18 min ETA)"
                          : language === "hi" ? "सुपुर्दगी लंबित" : "Pending Delivery"}
                      </span>
                    </div>

                    <div className="font-semibold text-[var(--aa-ink)]">
                      {incomingNotice?.receiverName || "Aahar Mitra Foundation Shelter"}
                    </div>
                    <div className="text-[12px] text-[var(--aa-muted)]">
                      {incomingNotice?.destination || "Community Hall, Lajpat Nagar IV (1.8 km distance)"}
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)] pt-1">
                      {isDeliveryCompleted
                        ? language === "hi"
                          ? "80 भोजन वितरित एवं 80G सीएसआर रसीद जारी"
                          : "80 meals delivered and 80G tax receipt generated"
                        : language === "hi"
                        ? "कार्य: 80 भोजन सुपुर्द करें (100% मांग पूर्ति)"
                        : "Action: Handover 80 meals to receiving supervisor"}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Telemetry Status Card */}
            <div className="p-4 rounded-xl bg-[var(--aa-panel)] dark:bg-neutral-900/50 border border-[var(--aa-line)] text-xs space-y-2">
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>{language === "hi" ? "कैम्ब्रो तापमान सेंसर:" : "Cambro Temperature Sensor:"}</span>
                <span className="font-medium text-[var(--aa-ink)]">
                  68.2°C ({language === "hi" ? "सक्रिय गर्म संचयन" : "Active Hot Holding"})
                </span>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>{language === "hi" ? "सुरक्षित सुपुर्दगी मार्जिन:" : "Safe Delivery Margin:"}</span>
                <span className="font-medium text-[var(--aa-ink)]">
                  {language === "hi" ? "+1 घंटा 42 मिनट बफर" : "+1 hr 42 min buffer remaining"}
                </span>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)] pt-1 border-t border-[var(--aa-line)]">
                <span>{language === "hi" ? "गोल्डन ऑवर मानक:" : "Golden Hour Compliance:"}</span>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {language === "hi" ? "प्रमाणित सुरक्षित (90 मिनट सीमा के भीतर)" : "Certified Compliant (< 90 min window)"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
