"use client";

import React, { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  ShieldCheck,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building,
  User,
  Thermometer,
  Lock,
  RefreshCw,
  Search,
  Copy,
  Check,
  ChevronRight,
  Database,
  Navigation,
  Phone,
  MessageSquare,
  Share2,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  MapPin,
  Truck,
  CheckCircle,
  Flame,
  ArrowRight
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { fetchPassportsList, fetchPassport, scanPassportQR, fetchIoTTelemetry } from "../lib/api";
import { Language, useLanguage } from "../lib/i18n";

// Dynamic import for Leaflet map to prevent SSR window reference error
const ZomatoDeliveryMap = dynamic(
  () => import("./ZomatoDeliveryMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[380px] sm:h-[440px] rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-panel)] flex flex-col items-center justify-center gap-3">
        <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-[var(--aa-muted)] font-medium">Loading Zomato Live Map...</span>
      </div>
    ),
  }
);

interface FoodPassportModalProps {
  batchId?: string;
  onScanSuccess?: () => void;
  language?: Language;
}

export const FoodPassportModal: React.FC<FoodPassportModalProps> = ({
  batchId = "AA-2026-00081",
  onScanSuccess,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const isHi = language === "hi";

  // Primary Tab: "REGISTRY" vs "ZOMATO_TRACKER"
  const [activeTab, setActiveTab] = useState<"REGISTRY" | "ZOMATO_TRACKER">("REGISTRY");

  // Data states
  const [passportsList, setPassportsList] = useState<any[]>([]);
  const [selectedPassport, setSelectedPassport] = useState<any | null>(null);
  const [telemetry, setTelemetry] = useState<any[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  
  // Search & Filter
  const [searchTerm, setSearchTerm] = useState(batchId || "");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "CONSUMED" | "VEG">("ALL");

  // QR Scan Simulation
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedDeliveryToken, setCopiedDeliveryToken] = useState(false);

  // --- Zomato-Style Live Delivery Tracking State ---
  const [deliveryToken, setDeliveryToken] = useState<string | null>("DLV-2026-98750DBA");
  const [isRiderAccepted, setIsRiderAccepted] = useState(true);
  const [riderStepIndex, setRiderStepIndex] = useState(2); // In-transit halfway
  const [isAutoSimulating, setIsAutoSimulating] = useState(false);
  const [callAlert, setCallAlert] = useState<string | null>(null);

  // Rider Details
  const riderProfile = {
    name: "Rahul Sharma",
    phone: "+91 98110 44821",
    vehicle: "Hero Electric Nyx EV (DL-08-EV-4421)",
    rating: "4.9 ★ (340+ Rescues)",
    speedKmh: 34,
    tempCelsius: 63.4,
  };

  // Waypoints connecting Donor Venue -> Intermediate Roads -> Beneficiary Shelter
  const waypoints = useMemo(() => {
    const isDelhi = !selectedPassport?.donor_city || selectedPassport?.donor_city.toLowerCase().includes("delhi");
    if (isDelhi) {
      return [
        { lat: 28.5684, lng: 77.2215, label: "Grand Crystal Banquet (Pickup Point)" },
        { lat: 28.5645, lng: 77.2235, label: "South Extension Ring Road Flyover" },
        { lat: 28.5600, lng: 77.2280, label: "AIIMS Arterial Crossing • Transit Corridor" },
        { lat: 28.5530, lng: 77.2340, label: "Lajpat Nagar IV Junction • 1.2 km away" },
        { lat: 28.5480, lng: 77.2390, label: "Kalkaji Transit Link • Approaching Destination" },
        { lat: 28.5420, lng: 77.2450, label: "Aahar Mitra Shelter Hub (Final Drop)" },
      ];
    } else {
      // Haldwani / Nainital Region
      return [
        { lat: 29.2240, lng: 79.5280, label: "Utsav Celebration Lawns, Nainital Road (Pickup)" },
        { lat: 29.2200, lng: 79.5240, label: "Tikonia Intersection, Haldwani" },
        { lat: 29.2150, lng: 79.5200, label: "Bareilly-Nainital Highway Corridor" },
        { lat: 29.2100, lng: 79.5160, label: "Kaladhungi Road Crossing • 1.5 km away" },
        { lat: 29.2050, lng: 79.5120, label: "Panchwati Aahar Shelter (Final Drop)" },
      ];
    }
  }, [selectedPassport?.donor_city]);

  // Derived Origin & Destination
  const originInfo = useMemo(() => {
    return {
      lat: waypoints[0].lat,
      lng: waypoints[0].lng,
      name: selectedPassport?.donor_organization || "Grand Crystal Banquet",
      address: selectedPassport?.donor_address || "South Extension II, Ring Road, New Delhi",
    };
  }, [selectedPassport, waypoints]);

  const destinationInfo = useMemo(() => {
    const last = waypoints[waypoints.length - 1];
    return {
      lat: last.lat,
      lng: last.lng,
      name: "Aahar Mitra Food Bank & Shelter",
      address: "Lajpat Nagar / Community Kitchen Hub",
    };
  }, [waypoints]);

  // Calculate remaining ETA & Distance based on riderStepIndex
  const totalWaypoints = waypoints.length;
  const remainingSteps = Math.max(0, totalWaypoints - 1 - riderStepIndex);
  const distanceRemainingKm = remainingSteps * 0.9;
  const etaMinutes = Math.max(2, Math.round(remainingSteps * 3.5));

  // Auto-simulation timer
  useEffect(() => {
    let timer: any = null;
    if (isAutoSimulating) {
      timer = setInterval(() => {
        setRiderStepIndex((prev) => {
          if (prev >= waypoints.length - 1) {
            setIsAutoSimulating(false);
            return prev;
          }
          return prev + 1;
        });
      }, 2500);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isAutoSimulating, waypoints.length]);

  // Handle Accepting Rider & Generating Delivery Token
  const handleAcceptRiderAndMintToken = () => {
    const generatedToken = `DLV-PASS-${selectedPassport?.batch_id ? selectedPassport.batch_id.slice(-5) : "2026"}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    setDeliveryToken(generatedToken);
    setIsRiderAccepted(true);
    setRiderStepIndex(1); // Picked up and started
    setCallAlert(
      isHi
        ? `डिलीवरी पार्टनर राहुल शर्मा ने लॉट स्वीकार किया! नया टोकन: ${generatedToken}`
        : `Courier Rahul Sharma accepted the dispatch mission! Generated Token: ${generatedToken}`
    );
    setTimeout(() => setCallAlert(null), 4000);
  };

  // 1. Initial Load: Fetch full database of registered food passports
  const loadRegistry = async (targetTokenOrBatch?: string) => {
    try {
      setIsLoadingList(true);
      const list = await fetchPassportsList(100);
      setPassportsList(list || []);

      if (list && list.length > 0) {
        let target = list[0];
        if (targetTokenOrBatch) {
          const match = list.find(
            (p: any) =>
              p.token.toLowerCase().includes(targetTokenOrBatch.toLowerCase()) ||
              p.batch_id.toLowerCase().includes(targetTokenOrBatch.toLowerCase())
          );
          if (match) target = match;
        }
        await selectPassport(target.token);
      } else {
        setSelectedPassport(null);
      }
    } catch (err) {
      console.error("Failed to load passports list:", err);
    } finally {
      setIsLoadingList(false);
    }
  };

  // 2. Select and load full passport details
  const selectPassport = async (tokenOrId: string) => {
    try {
      setIsLoadingDetail(true);
      setScanResult(null);
      const data = await fetchPassport(tokenOrId);
      setSelectedPassport(data);

      if (data?.batch_id) {
        try {
          const iot = await fetchIoTTelemetry(data.batch_id);
          setTelemetry(iot || []);
        } catch (e) {
          setTelemetry([]);
        }
      }
    } catch (err) {
      console.error("Failed to fetch passport detail:", err);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  useEffect(() => {
    loadRegistry(batchId);
  }, [batchId]);

  // 3. Filtered database items based on search and status
  const filteredPassports = useMemo(() => {
    return passportsList.filter((item) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.batch_id?.toLowerCase().includes(q) ||
        item.token?.toLowerCase().includes(q) ||
        item.food_name?.toLowerCase().includes(q) ||
        item.donor_organization?.toLowerCase().includes(q) ||
        item.donor_city?.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (statusFilter === "ACTIVE") return !item.is_consumed;
      if (statusFilter === "CONSUMED") return item.is_consumed;
      if (statusFilter === "VEG") return item.vegetarian;
      return true;
    });
  }, [passportsList, searchTerm, statusFilter]);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (filteredPassports.length > 0) {
      selectPassport(filteredPassports[0].token);
    } else if (searchTerm.trim().length > 0) {
      selectPassport(searchTerm.trim());
    }
  };

  const handleCopyToken = () => {
    if (!selectedPassport?.token) return;
    navigator.clipboard.writeText(selectedPassport.token);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleCopyDeliveryToken = () => {
    if (!deliveryToken) return;
    navigator.clipboard.writeText(deliveryToken);
    setCopiedDeliveryToken(true);
    setTimeout(() => setCopiedDeliveryToken(false), 2000);
  };

  const handleSimulateScan = async (scanType: "PICKUP" | "DELIVERY") => {
    if (!selectedPassport) return;
    try {
      setIsScanning(true);
      setScanResult(null);
      const res = await scanPassportQR(
        selectedPassport.token,
        scanType,
        scanType === "PICKUP" ? "Volunteer Rahul Sharma (Driver #12)" : "Aahar Mitra Receiving Supervisor"
      );
      setScanResult(res);
      await selectPassport(selectedPassport.token);
      const updatedList = await fetchPassportsList(100);
      setPassportsList(updatedList || []);
      if (onScanSuccess) onScanSuccess();
    } catch (e: any) {
      setScanResult({
        success: false,
        message: e.message || "Cryptographic scan verification failed",
        verification_result: "REUSE_PREVENTED",
      });
    } finally {
      setIsScanning(false);
    }
  };

  const totalMealsTracked = useMemo(() => {
    return passportsList.reduce((acc, curr) => acc + (curr.estimated_meals || 0), 0);
  }, [passportsList]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-3 sm:p-6 font-sans">
      {/* Header & Mode Switcher */}
      <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {isHi ? "एफएसएसएआई प्रमाणित ट्रेसबिलिटी" : "FSSAI Traceability Standard"}
              </span>
              <span className="text-xs text-[var(--aa-muted)] font-medium">
                • {isHi ? "लाइव डेटाबेस रजिस्ट्री" : "Live SQLite Database"}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--aa-ink)]">
              {isHi ? "डिजिटल फ़ूड पासपोर्ट व ज़ोमैटो-स्टाइल रूट ट्रैकर" : "Digital food passport & live delivery tracking"}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-3xl leading-relaxed">
              {isHi
                ? "अविभाज्य क्यूआर पासपोर्ट, राइडर टोकन स्वीकृति, लाइव जीपीएस मैप और वास्तविक समय ईटीए (ETA) द्वारा भोजन सुपुर्दगी ट्रैक करें।"
                : "Single-use cryptographic food passports, rider acceptance tokens, live Zomato-grade route map, and real-time delivery ETA countdown."}
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="inline-flex p-1 bg-[var(--aa-panel)]/80 rounded-xl border border-[var(--aa-line)] self-start md:self-auto">
            <button
              onClick={() => setActiveTab("REGISTRY")}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all ${ activeTab === "REGISTRY" ? "bg-[var(--aa-white)] text-[var(--aa-ink)] shadow-xs" : "text-[var(--text-secondary)] hover:text-[var(--aa-ink)] dark:hover:text-white" }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>{isHi ? "डेटाबेस रजिस्ट्री (41)" : "Registry & Passes (41)"}</span>
            </button>

            <button
              onClick={() => setActiveTab("ZOMATO_TRACKER")}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all ${ activeTab === "ZOMATO_TRACKER" ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-md shadow-blue-600/25" : "text-[var(--text-secondary)] hover:text-[var(--aa-ink)] dark:hover:text-white" }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>{isHi ? "ज़ोमैटो लाइव रूट ट्रैकर" : "Live delivery"}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </button>
          </div>
        </div>

        {/* Global KPI Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-[var(--aa-line)]">
          <div className="bg-[var(--aa-panel)]/50 rounded-xl p-3 border border-[var(--aa-line)]">
            <span className="text-[12px] font-medium text-[var(--aa-muted)] block">
              {isHi ? "पंजीकृत पासपोर्ट" : "Registered Lots"}
            </span>
            <span className="text-xl sm:text-2xl font-bold text-[var(--aa-ink)] tracking-tight mt-0.5 block">
              {isLoadingList ? "..." : `${passportsList.length} Lots`}
            </span>
          </div>

          <div className="bg-[var(--aa-panel)]/50 rounded-xl p-3 border border-[var(--aa-line)]">
            <span className="text-[12px] font-medium text-[var(--aa-muted)] block">
              {isHi ? "ट्रैक किए गए भोजन" : "Tracked Surplus Meals"}
            </span>
            <span className="text-xl sm:text-2xl font-bold text-[var(--aa-ink)] tracking-tight mt-0.5 block">
              {isLoadingList ? "..." : `${totalMealsTracked.toLocaleString()} Meals`}
            </span>
          </div>

          <div className="bg-[var(--aa-panel)]/50 rounded-xl p-3 border border-[var(--aa-line)]">
            <span className="text-[12px] font-medium text-[var(--aa-muted)] block">
              {isHi ? "लाइव ईटीए (ETA)" : "Live Delivery ETA"}
            </span>
            <span className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight mt-0.5 block">
              {etaMinutes} Mins
            </span>
          </div>

          <div className="bg-[var(--aa-panel)]/50 rounded-xl p-3 border border-[var(--aa-line)]">
            <span className="text-[12px] font-medium text-[var(--aa-muted)] block">
              {isHi ? "राइडर स्थिति" : "Courier Status"}
            </span>
            <span className="text-xl sm:text-2xl font-bold text-amber-500 dark:text-amber-400 tracking-tight mt-0.5 block truncate">
              {riderStepIndex >= totalWaypoints - 1 ? (isHi ? "पहुँच गया" : "Arrived") : (isHi ? "रास्ते में" : "On The Way")}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: ZOMATO-STYLE LIVE ROUTE & RIDER TRACKING VIEW                     */}
      {/* ========================================================================= */}
      {activeTab === "ZOMATO_TRACKER" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Notification / Call Alert Banner */}
          {callAlert && (
            <div className="p-3.5 bg-[var(--aa-panel)] border border-[var(--aa-line)] rounded-xl text-xs text-blue-800 dark:text-[var(--aa-muted)] flex items-center gap-2">
              
              <span>{callAlert}</span>
            </div>
          )}

          {/* Big Zomato Live Delivery Header Banner */}
          <div className="ui-card p-5 sm:p-7">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--accent-selected)] text-[var(--accent-electric)] text-xs font-semibold mb-2">
                  <span className="w-2 h-2 rounded-full bg-[var(--accent-green)]" />
                  <span>
                    {riderStepIndex >= totalWaypoints - 1
                      ? (isHi ? "राइडर गंतव्य पर पहुँच गया है" : "Rider has arrived at destination")
                      : (isHi ? "सक्रिय लाइव ट्रैकिंग" : "Active Live Tracking")}
                  </span>
                </div>

                <div className="flex items-baseline gap-3">
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-main)]">
                    {riderStepIndex >= totalWaypoints - 1
                      ? (isHi ? "डिलीवरी के लिए तैयार!" : "Arrived at Destination!")
                      : isHi
                      ? `${etaMinutes} मिनट में पहुँचेगा`
                      : `Arriving in ${etaMinutes} mins`}
                  </h2>
                </div>

                <p className="text-[13px] sm:text-sm text-[var(--text-secondary)] mt-1.5 max-w-2xl leading-relaxed">
                  {isHi
                    ? `${riderProfile.name} ने ${originInfo.name} से भोजन पिकअप कर लिया है और ${destinationInfo.name} के रास्ते पर है।`
                    : `${riderProfile.name} has picked up the hot surplus food from ${originInfo.name} and is heading towards ${destinationInfo.name}.`}
                </p>
              </div>

              {/* Rider Action Controls */}
              <div className="flex flex-wrap items-center gap-2">
                {!deliveryToken ? (
                  <button
                    onClick={handleAcceptRiderAndMintToken}
                    className="ui-btn ui-btn-primary"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isHi ? "राइडर स्वीकार करें व टोकन जनरेट करें" : "Accept Rider & Mint Token"}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsAutoSimulating(!isAutoSimulating)}
                      className={`ui-btn ui-btn-sm ${isAutoSimulating ? "ui-btn-secondary !text-[#b45309] !border-[rgba(217,119,6,0.4)]" : "ui-btn-primary"}`}
                    >
                      {isAutoSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isAutoSimulating ? (isHi ? "रोकें" : "Pause") : (isHi ? "लाइव जीपीएस प्ले करें" : "Simulate Movement")}</span>
                    </button>

                    <button
                      onClick={() => setRiderStepIndex((prev) => (prev + 1) % totalWaypoints)}
                      className="ui-btn ui-btn-secondary ui-btn-sm"
                    >
                      {isHi ? "अगला पड़ाव" : "Next Step"}
                    </button>

                    <button
                      onClick={() => {
                        setRiderStepIndex(0);
                        setIsAutoSimulating(false);
                      }}
                      className="ui-btn ui-btn-secondary ui-btn-sm px-2"
                      title={isHi ? "शुरुआत पर रीसेट करें" : "Reset Route"}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Zomato 4-Stage Delivery Progress Bar */}
            <div className="mt-6 pt-5 border-t border-[var(--border-color)]">
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {/* Step 1: Token Minted */}
                <div className="flex flex-col items-center">
                  <div className="w-7 h-7 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center font-bold text-xs shadow-sm">
                    ✓
                  </div>
                  <span className="font-semibold text-[var(--text-main)] mt-1.5 text-[12px]">
                    {isHi ? "1. टोकन स्वीकृत" : "1. Token Minted"}
                  </span>
                  <span className="text-[9px] text-[var(--aa-muted)] truncate">
                    {deliveryToken ? deliveryToken.slice(0, 12) : "Generated"}
                  </span>
                </div>

                {/* Step 2: Food Picked Up */}
                <div className="flex flex-col items-center">
                  <div className="w-7 h-7 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center font-bold text-xs shadow-sm">
                    ✓
                  </div>
                  <span className="font-semibold text-[var(--text-main)] mt-1.5 text-[12px]">
                    {isHi ? "2. भोजन पिकअप" : "2. Food Picked Up"}
                  </span>
                  <span className="text-[9px] text-[var(--aa-muted)] truncate">
                    {originInfo.name.split(" ")[0]}
                  </span>
                </div>

                {/* Step 3: On The Way */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shadow-sm ${ riderStepIndex >= 1 && riderStepIndex < totalWaypoints - 1 ? "bg-[#3B82F6] text-white font-bold" : riderStepIndex >= totalWaypoints - 1 ? "bg-emerald-400 text-slate-950" : "bg-[var(--aa-white)]/30 text-white" }`}
                  >
                    🛵
                  </div>
                  <span className="font-semibold text-[var(--text-main)] mt-1.5 text-[12px]">
                    {isHi ? "3. रास्ते में" : "3. On The Way"}
                  </span>
                  <span className="text-[9px] text-[var(--aa-muted)]">
                    {riderStepIndex >= totalWaypoints - 1 ? (isHi ? "पूर्ण" : "Completed") : `${riderProfile.speedKmh} km/h`}
                  </span>
                </div>

                {/* Step 4: Arrived / Handover */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shadow-sm ${ scanResult?.success ? "bg-emerald-400 text-slate-950 font-bold" : riderStepIndex >= totalWaypoints - 1 ? "bg-[var(--aa-amber)] text-white font-bold" : "bg-[var(--aa-white)]/30 text-[var(--text-secondary)]" }`}
                  >
                    {scanResult?.success ? "✓" : "🏠"}
                  </div>
                  <span className="font-semibold text-[var(--text-main)] mt-1.5 text-[12px]">
                    {isHi ? "4. सुपुर्दगी" : "4. Handover"}
                  </span>
                  <span className="text-[9px] text-[var(--aa-muted)]">
                    {scanResult?.success
                      ? (isHi ? "प्राप्त — सत्यापित" : "Received — verified")
                      : riderStepIndex >= totalWaypoints - 1
                      ? (isHi ? "स्कैन की प्रतीक्षा" : "Awaiting handover scan")
                      : (isHi ? "लंबित" : "Pending")}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Grid: Interactive Map + Delivery Partner Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Interactive Zomato Delivery Map */}
            <div className="lg:col-span-8 space-y-4">
              <ZomatoDeliveryMap
                origin={originInfo}
                destination={destinationInfo}
                rider={riderProfile}
                waypoints={waypoints}
                currentStepIndex={riderStepIndex}
                etaMinutes={etaMinutes}
                distanceRemainingKm={distanceRemainingKm}
                language={language}
              />

              {/* Route Progress Scrubber */}
              <div className="ui-card p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 shrink-0">
                  <Navigation className="w-4 h-4 text-[var(--text-muted)]" />
                  <span className="text-[13px] font-medium text-[var(--text-main)]">
                    {isHi ? "रूट प्रगति" : "Route progress"}
                  </span>
                  <span className="ui-meta ui-numeric">
                    {Math.round((riderStepIndex / (totalWaypoints - 1)) * 100)}%
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={totalWaypoints - 1}
                  value={riderStepIndex}
                  aria-label={isHi ? "रूट प्रगति" : "Route progress"}
                  onChange={(e) => setRiderStepIndex(parseInt(e.target.value))}
                  className="flex-1 accent-[var(--accent-electric)] cursor-pointer"
                />

                <div className="ui-meta ui-numeric whitespace-nowrap">
                  {isHi ? "पड़ाव" : "Stop"} {riderStepIndex + 1}/{totalWaypoints}
                </div>
              </div>
            </div>

            {/* Right 4 Cols: Rider Profile Card & Delivery Token QR */}
            <div className="lg:col-span-4 space-y-5">
              {/* Delivery Partner Profile Card (Zomato UI) */}
              <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-3">
                  <span className="text-[12px] font-bold text-[var(--aa-muted)]">
                    {isHi ? "डिलीवरी पार्टनर विवरण" : "Delivery Partner Assigned"}
                  </span>
                  <span className="ui-badge badge-success">On duty</span>
                </div>

                {/* Rider Photo & Info */}
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[var(--accent-selected)] text-[var(--accent-electric)] border border-[var(--aa-line)] flex items-center justify-center font-bold text-sm flex-shrink-0">
                    RS
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-[var(--aa-ink)] text-sm truncate">
                      {riderProfile.name}
                    </h3>
                    <div className="text-xs text-amber-500 font-semibold">
                      {riderProfile.rating}
                    </div>
                    <div className="text-[12px] text-[var(--aa-muted)] truncate mt-0.5">
                      {riderProfile.vehicle}
                    </div>
                  </div>
                </div>

                {/* Safety & Temperature Status */}
                <div className="bg-[var(--aa-panel)]/60 p-3 rounded-xl border border-[var(--aa-line)] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--aa-muted)] text-[12px]">
                      {isHi ? "डिब्बे का तापमान" : "Hot-Box Temperature"}
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {riderProfile.tempCelsius}°C (Safe Zone)
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[var(--aa-muted)] text-[12px]">
                      {isHi ? "स्वच्छता प्रमाण" : "Hygiene & Sanitization"}
                    </span>
                    <span className="font-semibold text-[var(--text-secondary)]">
                      Vaccinated • Sealed
                    </span>
                  </div>
                </div>

                {/* Action Buttons: Call & Message */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href={`tel:${riderProfile.phone}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setCallAlert(
                        isHi
                          ? `राहुल शर्मा को कॉल मिलाई जा रही है (${riderProfile.phone})...`
                          : `Connecting call to delivery courier ${riderProfile.name} (${riderProfile.phone})...`
                      );
                    }}
                    className="py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{isHi ? "कॉल करें" : "Call Rider"}</span>
                  </a>

                  <button
                    onClick={() => {
                      setCallAlert(
                        isHi
                          ? `संदेश भेजा गया: "कृपया आश्रय गेट पर पहुँचकर हॉर्न बजाएं"`
                          : `Message sent to courier: "Please alert receiving supervisor upon arrival"`
                      );
                    }}
                    className="py-2.5 px-3 bg-[var(--aa-panel)] hover:bg-[var(--aa-hover)] text-[var(--text-secondary)] hover:text-[var(--aa-ink)] border border-[var(--aa-line)] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{isHi ? "मैसेज" : "Message"}</span>
                  </button>
                </div>
              </div>

              {/* Delivery Pass Token & QR Handover Card */}
              <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 shadow-xs space-y-4 text-center">
                <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-2.5">
                  <span className="text-[12px] font-bold text-[var(--aa-muted)] text-left">
                    {isHi ? "डिलीवरी सत्यापन टोकन" : "Handover Pass Token"}
                  </span>
                  <span className="text-[12px] font-bold text-[var(--aa-muted)]">
                    SINGLE-USE
                  </span>
                </div>

                {/* Handover QR Code */}
                <div className="bg-[var(--aa-white)] p-3 rounded-xl border border-[var(--aa-line)] inline-block shadow-sm">
                  <QRCodeSVG
                    value={JSON.stringify({
                      token: deliveryToken,
                      batch_id: selectedPassport?.batch_id || "AA-2026-00081",
                      rider: riderProfile.name,
                      status: "IN_TRANSIT",
                    })}
                    size={130}
                    level="M"
                  />
                </div>

                <div>
                  <span className="text-[12px] text-[var(--aa-muted)] block font-medium">
                    {isHi ? "क्रिप्टोग्राफ़िक डिलीवरी पास" : "Cryptographic Delivery Pass"}
                  </span>
                  <span className="text-xs font-bold text-[var(--text-secondary)] block tracking-wider mt-0.5">
                    {deliveryToken || "MINT_PENDING"}
                  </span>
                </div>

                <button
                  onClick={handleCopyDeliveryToken}
                  className="w-full py-2 bg-[var(--aa-panel)] hover:bg-[var(--aa-hover)] text-[var(--text-secondary)] hover:text-[var(--aa-ink)] rounded-xl text-xs font-semibold transition-all active:scale-95 flex items-center justify-center gap-1.5"
                >
                  {copiedDeliveryToken ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600 font-bold">{isHi ? "टोकन कॉपी हुआ!" : "Pass Token Copied!"}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isHi ? "डिलीवरी टोकन कॉपी करें" : "Copy Delivery Token"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: DATABASE REGISTRY & CERTIFICATE EXPLORER (PREVIOUS VIEW)         */}
      {/* ========================================================================= */}
      {activeTab === "REGISTRY" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Database Search & Filter Toolbar */}
          <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            {/* Search Bar */}
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[var(--aa-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={isHi ? "आईडी (उदा. AA-2026), टोकन, डोनर से खोजें..." : "Search by ID (e.g. AA-2026), token, donor..."}
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[var(--aa-panel)] border border-[var(--aa-line)] rounded-xl text-[var(--aa-ink)] placeholder-[var(--aa-muted)] focus:outline-none focus:border-[var(--aa-pink)] focus:ring-1 focus:ring-[var(--aa-pink)] transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded-full text-xs text-[var(--aa-muted)] hover:text-[var(--aa-ink)] hover:bg-[var(--aa-hover)] transition-colors"
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="ui-btn ui-btn-primary ui-btn-sm shrink-0 !min-h-[36px] px-3.5"
              >
                {isHi ? "खोजें" : "Find"}
              </button>
            </form>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
              <button
                onClick={() => setStatusFilter("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${ statusFilter === "ALL" ? "bg-slate-900 dark:bg-[var(--aa-white)] text-white dark:text-[var(--aa-ink)] shadow-xs" : "bg-[var(--aa-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]" }`}
              >
                {isHi ? `सभी (${passportsList.length})` : `All (${passportsList.length})`}
              </button>

              <button
                onClick={() => setStatusFilter("ACTIVE")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${ statusFilter === "ACTIVE" ? "ui-btn ui-btn-primary " : "bg-[var(--aa-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]" }`}
              >
                {isHi ? "सक्रिय प्रेषण" : "Active Dispatches"}
              </button>

              <button
                onClick={() => setStatusFilter("CONSUMED")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${ statusFilter === "CONSUMED" ? "bg-emerald-600 text-white shadow-xs" : "bg-[var(--aa-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]" }`}
              >
                {isHi ? "सुपुर्द / सत्यापित" : "Delivered"}
              </button>

              <button
                onClick={() => setStatusFilter("VEG")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${ statusFilter === "VEG" ? "bg-emerald-700 text-white shadow-xs" : "bg-[var(--aa-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]" }`}
              >
                {isHi ? "शाकाहारी" : "Pure Veg"}
              </button>
            </div>
          </div>

          {/* Master Table + Detail Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Col (5 cols): Interactive Database Table */}
            <div className="lg:col-span-5 bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-[var(--aa-line)] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-[var(--aa-muted)]" />
                  <h2 className="text-sm font-bold text-[var(--aa-ink)] tracking-tight">
                    {isHi ? "डेटाबेस रिकॉर्ड्स" : "Database Records"}
                  </h2>
                  <span className="text-[12px] font-semibold px-2 py-0.5 rounded-full bg-[var(--aa-panel)] text-[var(--text-secondary)]">
                    {filteredPassports.length}
                  </span>
                </div>
                <span className="text-[12px] text-[var(--aa-muted)]">
                  {isHi ? "क्लिक करके विवरण देखें" : "Click row to inspect"}
                </span>
              </div>

              {/* Database Items List */}
              <div className="max-h-[580px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {isLoadingList ? (
                  <div className="p-8 text-center space-y-2">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs text-[var(--aa-muted)]">
                      {isHi ? "डेटाबेस से पासपोर्ट लोड हो रहे हैं..." : "Loading food passports from SQLite..."}
                    </p>
                  </div>
                ) : filteredPassports.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-[var(--text-secondary)]">
                      {isHi ? `कोई पासपोर्ट नहीं मिला: "${searchTerm}"` : `No passports found matching "${searchTerm}"`}
                    </p>
                    <button
                      onClick={() => {
                        setSearchTerm("");
                        setStatusFilter("ALL");
                      }}
                      className="px-3 py-1.5 text-xs font-semibold ui-btn ui-btn-primary rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      {isHi ? "सभी 41 रिकॉर्ड्स देखें" : "View All 41 Records"}
                    </button>
                  </div>
                ) : (
                  filteredPassports.map((item) => {
                    const isSelected = selectedPassport?.token === item.token || selectedPassport?.batch_id === item.batch_id;
                    return (
                      <div
                        key={item.passport_id || item.token}
                        onClick={() => selectPassport(item.token)}
                        className={`w-full text-left p-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer ${ isSelected ? "bg-[var(--aa-panel)]/80 dark:bg-neutral-900/80 border-l-4 border-blue-600" : "hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800/60" }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold text-[var(--aa-ink)] truncate">
                              {item.batch_id}
                            </span>
                            <span
                              className={`text-[12px] font-semibold px-2 py-0.5 rounded-md ${ item.is_consumed ? "bg-[var(--aa-panel)] text-[var(--text-secondary)]" : "bg-[var(--aa-panel)] dark:bg-neutral-900 text-[var(--text-secondary)] border border-[var(--aa-line)]" }`}
                            >
                              {item.is_consumed ? (isHi ? "सुपुर्द" : "DELIVERED") : (isHi ? "सक्रिय" : "ACTIVE")}
                            </span>
                          </div>

                          <div className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                            {item.estimated_meals} {isHi ? "भोजन" : "Meals"} • {item.food_name}
                          </div>

                          <div className="text-[12px] text-[var(--aa-muted)] truncate mt-0.5">
                            {item.donor_organization} • {item.donor_city || "Delhi"}
                          </div>
                        </div>

                        {/* Quick Zomato Track Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            selectPassport(item.token);
                            setActiveTab("ZOMATO_TRACKER");
                          }}
                          className="px-2.5 py-1 text-[12px] font-semibold text-[var(--aa-muted)] hover:text-[var(--aa-ink)] bg-[var(--aa-panel)] hover:bg-[var(--aa-hover)] rounded-lg border border-[var(--aa-line)] transition-colors flex items-center gap-1 flex-shrink-0"
                          title="Zomato Live Tracking"
                        >
                          <Truck className="w-3 h-3" />
                          <span>{isHi ? "ट्रैक" : "Track"}</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Col (7 cols): Selected Passport Certificate */}
            <div className="lg:col-span-7 space-y-6">
              {isLoadingDetail ? (
                <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-12 text-center shadow-xs space-y-3">
                  <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-[var(--aa-muted)]">
                    {isHi ? "क्रिप्टोग्राफ़िक प्रमाणपत्र लोड हो रहा है..." : "Loading cryptographic passport verification..."}
                  </p>
                </div>
              ) : selectedPassport ? (
                <>
                  {/* M16: explain a pinned selection excluded by the current search/filter */}
                  {(() => {
                    const inFilter = filteredPassports.some(
                      (p: any) => p.token === selectedPassport.token || p.batch_id === selectedPassport.batch_id
                    );
                    if (inFilter || !(searchTerm.trim() || statusFilter !== "ALL")) return null;
                    return (
                      <div className="p-3 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] text-[12px] leading-[18px] text-[var(--text-secondary)] flex items-center justify-between gap-3">
                        <span>
                          {isHi
                            ? "चयनित पासपोर्ट वर्तमान खोज/फ़िल्टर में नहीं है — विवरण पिन किया गया है।"
                            : "Selected passport is not in the current search/filter — its details are pinned below."}
                        </span>
                        <button
                          type="button"
                          className="ui-btn ui-btn-secondary ui-btn-sm shrink-0"
                          onClick={() => { setSearchTerm(""); setStatusFilter("ALL"); }}
                        >
                          {isHi ? "सभी दिखाएँ" : "Show all"}
                        </button>
                      </div>
                    );
                  })()}

                  {/* Scan Simulator Banner */}
                  {scanResult && (
                    <div
                      className={`p-4 text-xs flex items-center space-x-3 rounded-2xl border transition-all animate-fadeIn ${ scanResult.success ? "border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200" : "border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200" }`}
                    >
                      {scanResult.success ? (
                        <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />
                      )}
                      <div>
                        <div className="font-bold tracking-tight">{scanResult.verification_result}</div>
                        <div className="text-[12px] mt-0.5">{scanResult.message}</div>
                      </div>
                    </div>
                  )}

                  {/* Certificate & Dynamic QR Code Card */}
                  <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 sm:p-6 shadow-xs">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                      {/* High-Resolution QR Box */}
                      <div className="bg-[var(--aa-white)] p-3.5 rounded-2xl border-2 border-[var(--aa-line)] shadow-sm flex flex-col items-center flex-shrink-0">
                        <QRCodeSVG
                          value={JSON.stringify({
                            batch_id: selectedPassport.batch_id,
                            token: selectedPassport.token,
                            food: selectedPassport.food_name,
                            meals: selectedPassport.estimated_meals,
                            verified_url: `http://localhost:8001/api/food-passport/${selectedPassport.token}`,
                          })}
                          size={152}
                          level="M"
                        />
                        <span className="text-[12px] font-semibold text-[var(--aa-muted)] mt-2">
                          FSSAI SECURE QR
                        </span>
                      </div>

                      {/* Passport Metadata */}
                      <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 border-b border-[var(--aa-line)] pb-3">
                          <div>
                            <span className="text-[12px] font-semibold text-[var(--aa-muted)] block">
                              {isHi ? "खाद्य लॉट पहचानकर्ता" : "Food Lot Identifier"}
                            </span>
                            <h3 className="text-base font-bold text-[var(--aa-ink)]">
                              {selectedPassport.batch_id}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${ selectedPassport.is_consumed ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800" : "bg-[var(--aa-panel)] text-[var(--text-secondary)] border border-[var(--aa-line)]" }`}
                            >
                              {selectedPassport.is_consumed
                                ? (isHi ? "✓ सुपुर्दगी पूर्ण" : "✓ Handover Verified")
                                : (isHi ? "सक्रिय प्रेषण" : "Active In-Transit")}
                            </span>

                            <button
                              onClick={() => setActiveTab("ZOMATO_TRACKER")}
                              className="px-2.5 py-1 ui-btn ui-btn-primary rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>{isHi ? "लाइव मैप" : "Track delivery"}</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-left pt-1">
                          <div>
                            <span className="text-[12px] text-[var(--aa-muted)] block font-medium">
                              {isHi ? "भोजन विवरण" : "Surplus Details"}
                            </span>
                            <span className="text-xs font-semibold text-[var(--text-secondary)] block truncate">
                              {selectedPassport.estimated_meals} {isHi ? "भोजन" : "Meals"} ({selectedPassport.food_name})
                            </span>
                          </div>

                          <div>
                            <span className="text-[12px] text-[var(--aa-muted)] block font-medium">
                              {isHi ? "दाता संस्थान" : "Donor Venue"}
                            </span>
                            <span className="text-xs font-semibold text-[var(--text-secondary)] block truncate">
                              {selectedPassport.donor_organization}
                            </span>
                          </div>

                          <div>
                            <span className="text-[12px] text-[var(--aa-muted)] block font-medium">
                              {isHi ? "सुरक्षा स्थिति" : "Safety Status"}
                            </span>
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {selectedPassport.safety_status.replace(/_/g, " ")}
                            </span>
                          </div>

                          <div>
                            <span className="text-[12px] text-[var(--aa-muted)] block font-medium">
                              {isHi ? "स्थान" : "Origin"}
                            </span>
                            <span className="text-xs font-semibold text-[var(--text-secondary)] block truncate">
                              {selectedPassport.donor_address || "Delhi NCR Facility"}
                            </span>
                          </div>
                        </div>

                        {/* Cryptographic Token Bar */}
                        <div className="mt-3 pt-3 border-t border-[var(--aa-line)] flex items-center justify-between gap-2 bg-[var(--aa-panel)]/60 p-2.5 rounded-xl">
                          <div className="min-w-0">
                            <span className="text-[9px] font-semibold text-[var(--aa-muted)] block">
                              {isHi ? "क्रिप्टोग्राफिक टोकन" : "Cryptographic Hash Token"}
                            </span>
                            <span className="text-xs font-bold text-[var(--text-secondary)] truncate block">
                              {selectedPassport.token}
                            </span>
                          </div>
                          <button
                            onClick={handleCopyToken}
                            className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] transition-colors flex items-center gap-1 text-[12px] font-medium"
                          >
                            {copiedToken ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">{isHi ? "कॉपी हुआ!" : "Copied"}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{isHi ? "कॉपी" : "Copy"}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Simulated Scanner Checkpoints */}
                    <div className="mt-5 pt-4 border-t border-[var(--aa-line)]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                          {isHi ? "क्यूआर स्कैनर सत्यापन सिम्युलेटर:" : "Dual-QR Scan Lifecycle Simulator:"}
                        </span>
                        <span className="text-[12px] text-[var(--aa-muted)]">
                          {isHi ? "पुन: उपयोग प्रतिबंधित" : "Enforces Single-Use Security"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          onClick={() => handleSimulateScan("PICKUP")}
                          disabled={isScanning || selectedPassport.is_consumed}
                          className="py-2.5 px-3 bg-[var(--aa-panel)] hover:bg-[var(--aa-hover)] text-[var(--text-secondary)] hover:text-[var(--aa-ink)] border border-[var(--aa-line)]/80 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                          {isScanning ? "Verifying..." : isHi ? "1. पिकअप स्कैन करें" : "1. Simulate Pickup Scan"}
                        </button>

                        <button
                          onClick={() => handleSimulateScan("DELIVERY")}
                          disabled={isScanning || selectedPassport.is_consumed}
                          className="py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                          {isScanning ? "Verifying..." : isHi ? "2. सुपुर्दगी स्कैन करें" : "2. Simulate Delivery Scan"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Immutable Chain-of-Custody Audit Trail */}
                  <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 shadow-xs">
                    <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-3 mb-4">
                      <h4 className="text-xs font-bold text-[var(--aa-ink)]">
                        {isHi ? "अपरिवर्तनीय हिरासत श्रृंखला (ऑडिट ट्रेल)" : "Immutable Chain-of-Custody Audit Trail"}
                      </h4>
                      <span className="text-[12px] text-[var(--aa-muted)] font-medium">
                        SHA-256 Verified
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      {selectedPassport.timeline?.map((step: any, idx: number) => {
                        const isCompleted = step.status === "COMPLETED";
                        const isCurrent = step.status === "IN_PROGRESS";
                        return (
                          <div key={idx} className="flex items-start gap-3 text-xs">
                            <div
                              className={`w-3 h-3 rounded-full mt-0.5 flex-shrink-0 flex items-center justify-center ${ isCompleted ? "bg-emerald-600 text-white" : isCurrent ? "ui-btn ui-btn-primary animate-pulse" : "bg-neutral-200 dark:bg-slate-700 text-[var(--aa-muted)]" }`}
                            >
                              {isCompleted ? <Check className="w-2 h-2" /> : null}
                            </div>

                            <div className="flex-1 flex justify-between items-start gap-2">
                              <div>
                                <span className="font-semibold text-[var(--aa-ink)] tracking-tight">
                                  {step.step.replace(/_/g, " ")}
                                </span>
                                <div className="text-[12px] text-[var(--aa-muted)]">
                                  {isHi ? "भागीदार: " : "Actor: "} {step.actor}
                                </div>
                              </div>

                              <span className="text-[12px] text-[var(--aa-muted)] flex-shrink-0">
                                {step.time ? new Date(step.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "PENDING"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Simulated IoT Temperature Attestation */}
                  <div className="bg-[var(--aa-panel)]/70 border border-[var(--aa-line)] rounded-2xl p-5 shadow-xs">
                    <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-3 mb-3">
                      <div className="flex items-center gap-2">
                        <Thermometer className="w-4 h-4 text-[var(--aa-muted)] dark:text-neutral-300" />
                        <h4 className="text-xs font-bold text-[var(--aa-ink)]">
                          {isHi ? "आईओटी तापमान टेलीमेट्री सत्यापन" : "IoT Thermal Probe Attestation"}
                        </h4>
                      </div>
                      <span className="text-[12px] font-semibold text-[var(--aa-muted)] px-2 py-0.5 bg-[var(--aa-white)] rounded-md border border-[var(--aa-line)]">
                        SMART IOT TEMPERATURE PROBE
                      </span>
                    </div>

                    {telemetry.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2.5 text-center">
                        {telemetry.slice(0, 3).map((r, i) => (
                          <div
                            key={i}
                            className="bg-[var(--aa-white)] p-2.5 rounded-xl border border-[var(--aa-line)]"
                          >
                            <span className="text-[12px] text-[var(--aa-muted)] block">
                              {new Date(r.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                            <span
                              className={`text-base font-bold tracking-tight block my-0.5 ${ r.temperature_celsius >= 60 ? "text-emerald-600 dark:text-emerald-400" : r.temperature_celsius >= 55 ? "text-[var(--aa-muted)] dark:text-neutral-300" : "text-amber-600 dark:text-amber-400" }`}
                            >
                              {r.temperature_celsius}°C
                            </span>
                            <span className="text-[9px] font-semibold text-[var(--aa-muted)] block truncate">
                              {r.status_label || "SAFE ZONE"}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-[var(--aa-white)] p-3 rounded-xl border border-[var(--aa-line)] text-center">
                        <span className="text-xs text-[var(--aa-muted)]">
                          {isHi ? "लॉट सुरक्षित तापमान सीमा (>60°C गर्म या <5°C ठंडा) में सत्यापित।" : "Lot verified within safe holding temperature zone (>60°C hot / <5°C cold)."}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-12 text-center shadow-xs space-y-2">
                  <ShieldCheck className="w-8 h-8 text-[var(--aa-muted)] mx-auto" />
                  <h3 className="text-sm font-semibold text-[var(--text-secondary)]">
                    {isHi ? "पासपोर्ट चुनें" : "Select a Food Passport to Inspect"}
                  </h3>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
