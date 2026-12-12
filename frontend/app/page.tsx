"use client";

import React, { useState, useEffect } from "react";
import { Sidebar, normalizeInstitutionalTab } from "../components/Sidebar";
import { OperationsMap } from "../components/OperationsMap";
import { LocationPicker, GeoLocationItem, DEFAULT_LOCATIONS } from "../components/LocationPicker";
import { ClusterCascadeView } from "../components/ClusterCascadeView";
import { ReportSurplus } from "../components/ReportSurplus";
import { BatchList } from "../components/BatchList";
import { MatchingView } from "../components/MatchingView";
import { DispatchTracker } from "../components/DispatchTracker";
import { FoodPassportModal } from "../components/FoodPassportModal";
import { SurplusPredictor } from "../components/SurplusPredictor";
import { IoTMonitor } from "../components/IoTMonitor";
import { AnalyticsDashboard } from "../components/AnalyticsDashboard";
import { LoginPage } from "../components/LoginPage";
import { ChatbotWidget } from "../components/ChatbotWidget";
import { ReceiverPortal } from "../components/ReceiverPortal";
import { EventManagement } from "../components/EventManagement";
import { IntegrationsHub } from "../components/IntegrationsHub";
import { RestaurantPortal } from "../components/RestaurantPortal";
import { VisionFreshnessModal } from "../components/VisionFreshnessModal";
import { FpuOperationsDashboard } from "../components/FpuOperationsDashboard";
import { CircularMarketplace } from "../components/CircularMarketplace";
import { RecipeProductionPlanner } from "../components/RecipeProductionPlanner";
import { EsgComplianceModal } from "../components/EsgComplianceModal";
import { MultiDropRouteView } from "../components/MultiDropRouteView";
import { AccountModal } from "../components/AccountModal";
import { WhatsAppRescueBar } from "../components/WhatsAppRescueBar";
import { LanguageToggle } from "../components/LanguageToggle";
import { Language, useLanguage } from "../lib/i18n";
import { fetchTopMetrics, fetchBatches } from "../lib/api";
import { Menu, MapPin, ChevronDown, ShieldCheck, Activity, User, LayoutDashboard, FilePlus2, Package, Truck, Bot } from "lucide-react";
import { PageHeader, SummaryStrip } from "../components/ui";
import { IVRDispatchModal } from "../components/IVRDispatchModal";
import { VoiceAssistantModal } from "../components/VoiceAssistantModal";
import { ErrorBoundary } from "../components/ErrorBoundary";

// Institutional SIH Components
import { ExecutiveDashboard } from "../components/institutional/ExecutiveDashboard";
import { DemandProductionModule } from "../components/institutional/DemandProductionModule";
import { InventoryWasteModule } from "../components/institutional/InventoryWasteModule";
import { FoodQualityModule } from "../components/institutional/FoodQualityModule";
import { RedistributionLogisticsModule } from "../components/institutional/RedistributionLogisticsModule";
import { ProcessingUnitModule } from "../components/institutional/ProcessingUnitModule";
import { MonitoringModule } from "../components/institutional/MonitoringModule";
import { SustainabilityModule } from "../components/institutional/SustainabilityModule";
import { InstitutionalReportsModule } from "../components/institutional/InstitutionalReportsModule";
import { AdministrationModule } from "../components/institutional/AdministrationModule";

export default function Home() {
  // Theme state: light workspace by default; dark preserved as an option.
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Global Language Context (English & Hindi)
  const { language, setLanguage, toggleLanguage, t } = useLanguage();

  // Default Administrator User so user is never locked out or stuck at login
  const DEFAULT_USER = {
    id: "usr-admin-01",
    name: "Aarav Sharma",
    role: "ADMIN",
    email: "aarav.ops@aapkaaahar.in",
    organization: "Central Kitchen Operations",
  };

  // Auth state: null when logged out to display LoginPage
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  const [currentTab, setCurrentTab] = useState("overview");
  const [selectedRegion, setSelectedRegion] = useState<"haldwani" | "nainital" | "delhi" | "all">("haldwani");
  const [selectedLocation, setSelectedLocation] = useState<GeoLocationItem>(DEFAULT_LOCATIONS.haldwani);
  const [activeBatchId, setActiveBatchId] = useState("AA-2026-00081");
  const [topMetrics, setTopMetrics] = useState<any | null>(null);
  const [batches, setBatches] = useState<any[]>([]);
  const [activeBatch, setActiveBatch] = useState<any | null>(null);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [incomingDispatchNotice, setIncomingDispatchNotice] = useState<any | null>(null);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [ivrNotice, setIvrNotice] = useState<{
    location: string;
    food: string;
    meals: number;
    batchId: string;
    time?: string;
  } | null>(null);

  // Executive Suites Sub-Tab State
  const [rescueSubTab, setRescueSubTab] = useState<"batches" | "matching" | "cvrp" | "dispatch">("batches");
  const [iotSubTab, setIotSubTab] = useState<"iot" | "vision">("iot");
  const [circularSubTab, setCircularSubTab] = useState<"circular" | "planner" | "fpu">("circular");
  const [complianceSubTab, setComplianceSubTab] = useState<"esg" | "passport" | "analytics">("esg");

  const TAB_TITLES: Record<string, string> = {
    overview: "Operations Command Overview",
    batches: "Live Food Batches",
    report: "Report Food Surplus",
    dispatch: "Real-Time Dispatch Tracker",
    receivers: "Verified Receivers & NGOs",
    prediction: "Attendance & Spoilage Prediction",
    planner: "Recipe & Production Planner",
    events: "Institutional Events Calendar",
    vision: "AI Vision Freshness Inspection",
    iot: "IoT Sensor Telemetry Monitor",
    fpu: "Food Processing Unit (FPU) Operations",
    matching: "Algorithmic Receiver Matching",
    clusters: "Geographic Cluster Cascade",
    cvrp: "CVRP Multi-Drop Route Optimization",
    circular: "Circular Secondary Marketplace",
    restaurants: "Commercial & Restaurant Portal",
    analytics: "Operations & Analytics Command",
    esg: "ESG Impact & Carbon Ledger",
    passport: "Digital Food Safety Passport",
    integrations: "System & Hardware Integrations",
    chatbot: "AaharBot AI Copilot",
    ivr: "IVR Automated Phone Intake & Dispatch",
    voice: "AI Voice Assistance",
    // SIH Institutional Suite
    dashboard: "SIH Executive Operations Command",
    demand: "SIH Demand Forecasting & Production Planning",
    inventory: "SIH Raw Material Variance & 5-Tier Waste Audit",
    quality: "SIH Environmental Holding & Food Quality (FSSAI)",
    redistribution: "SIH Surplus Matching & Pooled Logistics",
    monitoring: "SIH IoT Hardware & Telemetry Station",
    sustainability: "SIH ESG Compliance & Sustainability Ledger",
    reports: "SIH Institutional Audit & Compliance Reports",
    admin: "SIH Administration & Role Governance",
  };

  const TAB_TITLES_HI: Record<string, string> = {
    overview: "परिचालन कमान अवलोकन",
    batches: "लाइव भोजन अधिशेष बैच",
    report: "अधिशेष भोजन दर्ज करें",
    dispatch: "वास्तविक समय प्रेषण ट्रैकर",
    receivers: "सत्यापित प्राप्तकर्ता एवं एनजीओ",
    prediction: "उपस्थिति एवं अपशिष्ट पूर्वानुमान",
    planner: "रेसिपी एवं उत्पादन योजना",
    events: "संस्थागत कार्यक्रम कैलेंडर",
    vision: "एआई विजन ताजगी एवं गुणवत्ता जांच",
    iot: "आईओटी सेंसर टेलीमेट्री मॉनिटर",
    fpu: "खाद्य प्रसंस्करण इकाई (FPU) संचालन",
    matching: "एल्गोरिथम 7-कारक रिसीवर मिलान",
    clusters: "भू-समूह कैस्केड नेटवर्क",
    cvrp: "CVRP बहु-बिंदु मार्ग अनुकूलन",
    circular: "4-स्तरीय चक्रीय मार्केटप्लेस",
    restaurants: "व्यावसायिक एवं रेस्तरां पोर्टल",
    analytics: "संचालन एवं सीएसआर प्रभाव विश्लेषण",
    esg: "ईएसजी अनुपालन एवं कार्बन लेजर",
    passport: "डिजिटल खाद्य सुरक्षा पासपोर्ट",
    integrations: "सिस्टम एवं हार्डवेयर एकीकरण",
    chatbot: "आहारबॉट एआई सहायक",
    ivr: "आईवीआर फोन इनबाउंड एवं डिस्पैच",
    voice: "एआई वॉयस हैंड्स-फ्री सहायक",
    // SIH Institutional Suite
    dashboard: "संस्थागत संचालन कमान टावर",
    demand: "मांग पूर्वानुमान एवं उत्पादन योजना",
    inventory: "कच्चा माल विचलन एवं अपशिष्ट ऑडिट",
    quality: "पर्यावरणीय होल्डिंग एवं खाद्य गुणवत्ता (FSSAI)",
    redistribution: "अधिशेष मिलान एवं साझा रसद मार्ग",
    monitoring: "आईओटी हार्डवेयर एवं टेलीमेट्री स्टेशन",
    sustainability: "ईएसजी अनुपालन एवं स्थिरता लेजर",
    reports: "संस्थागत ऑडिट एवं अनुपालन रिपोर्ट",
    admin: "प्रशासन एवं भूमिका शासन",
  };

  // Role-Based Access Control
  const ROLE_ALLOWED_TABS: Record<string, string[]> = {
    ADMIN: [
      "overview", "batches", "prediction", "planner", "events", "vision", "iot", "matching", "clusters", "cvrp", "dispatch", "circular", "restaurants", "esg", "passport", "receivers", "analytics", "integrations", "report", "chatbot", "ivr", "voice",
      "dashboard", "demand", "inventory", "quality", "redistribution", "fpu", "monitoring", "sustainability", "reports", "admin"
    ],
    DONOR: [
      "overview", "report", "batches", "vision", "planner", "prediction", "events", "iot", "passport", "esg", "analytics", "chatbot", "ivr", "voice",
      "dashboard", "demand", "inventory", "quality", "redistribution", "sustainability", "reports"
    ],
    RECEIVER: [
      "overview", "receivers", "batches", "dispatch", "cvrp", "clusters", "passport", "circular", "analytics", "chatbot", "ivr", "voice",
      "dashboard", "redistribution", "quality", "reports", "sustainability"
    ],
    VOLUNTEER: [
      "overview", "dispatch", "cvrp", "batches", "passport", "iot", "vision", "receivers", "chatbot", "ivr", "voice",
      "dashboard", "fpu", "redistribution", "monitoring", "reports"
    ]
  };

  const ROLE_DEFAULT_TAB: Record<string, string> = {
    ADMIN: "overview",
    DONOR: "batches",
    RECEIVER: "receivers",
    VOLUNTEER: "dispatch",
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem("apna_aahar_theme") as "light" | "dark" | null;
    const nextTheme = savedTheme === "dark" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    if (!savedTheme) localStorage.setItem("apna_aahar_theme", "light");

    const savedUser = localStorage.getItem("apna_aahar_user");
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setCurrentUser(parsed);
        const r = parsed.role || "ADMIN";
        setCurrentTab(ROLE_DEFAULT_TAB[r] || "overview");
      } catch (e) {
        setCurrentUser(null);
        localStorage.removeItem("apna_aahar_user");
      }
    } else {
      setCurrentUser(null);
    }
  }, []);

  const handleToggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("apna_aahar_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const handleLocationSelect = (loc: GeoLocationItem) => {
    setSelectedLocation(loc);
    const regKey = (loc.id === "delhi-ncr" ? "delhi" : loc.id) as "haldwani" | "nainital" | "delhi" | "all";
    setSelectedRegion(regKey);
    // Immediately clear activeBatch to avoid stale details from previous scope
    setActiveBatch(null);
    setActiveBatchId("");
    if (typeof window !== "undefined") {
      localStorage.setItem("aapka_aahar_region", loc.id);
      window.dispatchEvent(new CustomEvent("regionChanged", { detail: { region: loc.id, location: loc } }));
    }
    refreshOperationalData(loc);
  };

  const handleRegionChange = (reg: "haldwani" | "nainital" | "delhi" | "all") => {
    setSelectedRegion(reg);
    const mapped = DEFAULT_LOCATIONS[reg] || DEFAULT_LOCATIONS.haldwani;
    setSelectedLocation(mapped);
    setActiveBatch(null);
    setActiveBatchId("");
    if (typeof window !== "undefined") {
      localStorage.setItem("aapka_aahar_region", reg);
      window.dispatchEvent(new CustomEvent("regionChanged", { detail: { region: reg, location: mapped } }));
    }
    refreshOperationalData(mapped);
  };

  const refreshOperationalData = async (loc = selectedLocation) => {
    try {
      const [m, b] = await Promise.all([
        fetchTopMetrics(loc?.id, loc?.city),
        fetchBatches(undefined, loc?.id, loc?.city)
      ]);
      setTopMetrics(m);
      const batchList = Array.isArray(b) ? b : [];
      setBatches(batchList);
      if (batchList.length > 0) {
        const current = batchList.find((item: any) => item.id === activeBatchId) || batchList[0];
        setActiveBatch(current);
        setActiveBatchId(current.id);
      } else {
        setActiveBatch(null);
        setActiveBatchId("");
      }
    } catch (e) {
      console.error("Polling error:", e);
    }
  };

  useEffect(() => {
    if (currentUser) {
      refreshOperationalData(selectedLocation);
      const interval = setInterval(() => {
        refreshOperationalData(selectedLocation);
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [currentUser, selectedLocation]);

  useEffect(() => {
    const handleIvrEvent = (e: any) => {
      if (e?.detail) {
        setIvrNotice(e.detail);
        refreshOperationalData(selectedLocation);
      }
    };
    window.addEventListener("ivrSurplusReported", handleIvrEvent);
    return () => window.removeEventListener("ivrSurplusReported", handleIvrEvent);
  }, [selectedLocation]);

  const handleLoginSuccess = (user: any, targetTab?: string) => {
    setCurrentUser(user);
    localStorage.setItem("apna_aahar_user", JSON.stringify(user));
    const role = user.role || "ADMIN";
    if (targetTab) {
      setCurrentTab(targetTab);
    } else {
      setCurrentTab(ROLE_DEFAULT_TAB[role] || "overview");
    }
    refreshOperationalData();
  };

  const handleTabChange = (tab: string) => {
    const role = currentUser?.role || "ADMIN";
    const allowed = ROLE_ALLOWED_TABS[role] || ROLE_ALLOWED_TABS.ADMIN;
    if (allowed.includes(tab)) {
      setCurrentTab(tab);
    } else {
      setCurrentTab(ROLE_DEFAULT_TAB[role] || "overview");
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("apna_aahar_user");
  };

  const handleChatAction = (actionType: string, payload: any) => {
    if (actionType === "BATCH_CREATED") {
      setActiveBatchId(payload);
      refreshOperationalData();
      setCurrentTab("rescue_hub");
      setRescueSubTab("matching");
    } else if (actionType === "NAVIGATE_TAB") {
      setCurrentTab(payload);
    } else if (actionType === "VIEW_BATCH") {
      setActiveBatchId(payload);
      setCurrentTab("rescue_hub");
      setRescueSubTab("batches");
    }
  };

  if (!currentUser) {
    return (
      <div className={theme === "dark" ? "dark" : ""}>
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onCancel={() => handleLoginSuccess(DEFAULT_USER)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          language={language}
        />
      </div>
    );
  }

  const role = currentUser?.role || "ADMIN";
  const canReport = ROLE_ALLOWED_TABS[role]?.includes("report") ?? false;

  return (
    <div className={`min-h-screen lg:grid lg:grid-cols-[64px_auto_minmax(0,1fr)] flex bg-[var(--aa-canvas)] text-[var(--aa-ink)] ${theme === "dark" ? "dark" : ""}`}>
      {/* Left Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={handleTabChange}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenAccountModal={() => setIsAccountModalOpen(true)}
        onOpenChatbot={() => setIsChatbotOpen(true)}
        onOpenWhatsApp={() => setIsWhatsAppOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        language={language}
        isOpenMobile={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* Top Header Toolbar */}
        <header className="sticky top-0 z-40 h-14 sm:h-16 shrink-0 bg-[var(--aa-workspace)] border-b border-[var(--aa-line)] px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 shadow-xs">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              aria-label="Open menu"
              className="p-1.5 -ml-0.5 rounded-md hover:bg-[var(--aa-hover)] text-[var(--aa-ink-muted)] lg:hidden shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-sm sm:text-base text-[var(--aa-ink)] truncate tracking-tight">
                  {(language === "hi" ? TAB_TITLES_HI[currentTab] : TAB_TITLES[currentTab]) || t.tabOverview || (language === "hi" ? "परिचालन कमान" : "Operations Command")}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E3F7E8] text-[#15803D] border border-[#D5F2DC]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#15803D] animate-pulse" />
                  {language === "hi" ? "ऑनलाइन" : "ONLINE"}
                </span>
              </div>
              <div className="text-[11px] text-[var(--aa-ink-muted)] font-mono hidden md:block truncate">
                {language === "hi" ? "आपका आहार · वास्तविक समय अधिशेष खाद्य टेलीमेट्री एवं बुद्धिमान बचाव ग्रिड" : "Aapka Aahar · Real-Time Surplus Food Telemetry & Intelligent Rescue Network"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Searchable Geographic Location Selector */}
            <div className="relative flex items-center max-w-[125px] sm:max-w-none">
              <LocationPicker
                value={selectedLocation}
                onChange={handleLocationSelect}
              />
            </div>

            <LanguageToggle
              currentLanguage={language}
              onLanguageChange={setLanguage}
            />

            {/* Account chip with iconic pink avatar */}
            <button
              type="button"
              onClick={() => setIsAccountModalOpen(true)}
              className="flex items-center gap-2 h-9 pl-1.5 pr-1.5 md:pr-3 rounded-full border border-[var(--aa-line)] bg-[var(--aa-workspace)] hover:bg-[var(--aa-hover)] transition-colors shadow-xs cursor-pointer shrink-0"
              title={t.switchRole}
              aria-label={`${currentUser?.name} — ${t.switchRole}`}
            >
              <span className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs shadow-xs shrink-0">
                <User className="w-4 h-4 text-slate-100" />
              </span>
              <span className="hidden md:inline text-xs font-semibold text-[var(--aa-ink)] max-w-[140px] truncate">
                {currentUser?.name}
              </span>
              <span className="hidden xl:inline text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-[var(--aa-pink-soft)] text-[var(--aa-pink)] border border-[#F9DCE3]">
                {currentUser?.role || "ADMIN"}
              </span>
            </button>
          </div>
        </header>

        {/* Screen body — Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1600px] mx-auto p-3 sm:p-6 lg:p-8 pb-24 lg:pb-8 space-y-6">
          <ErrorBoundary>

          {/* Live IVR Surplus Call Alert Banner on Dashboard */}
          {ivrNotice && (
            <div className="bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 dark:border-emerald-600 rounded-xl p-3 px-4 flex flex-wrap items-center justify-between gap-3 text-emerald-900 dark:text-emerald-100 animate-fadeIn shadow-md">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping shrink-0" />
                <div>
                  <div className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                    <span>📞 {language === "hi" ? "नया आईवीआर फोन कॉल अधिशेष दर्ज हुआ!" : "New IVR Phone Surplus Call Received!"}</span>
                    <span className="px-1.5 py-0.5 text-[10px] bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-100 rounded font-mono">
                      {ivrNotice.batchId}
                    </span>
                  </div>
                  <div className="text-xs text-emerald-700 dark:text-emerald-300">
                    {ivrNotice.location} · <strong>{ivrNotice.meals} {language === "hi" ? "भोजन" : "meals"}</strong> ({ivrNotice.food})
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveBatchId(ivrNotice.batchId);
                    setCurrentTab("batches");
                  }}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer"
                >
                  {language === "hi" ? "बैच देखें एवं डिस्पैच करें" : "View & Dispatch Batch"}
                </button>
                <button
                  type="button"
                  onClick={() => setIvrNotice(null)}
                  className="p-1 rounded text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 cursor-pointer"
                  title="Dismiss"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Original Overview Screen: PageHeader, SummaryStrip, OperationsMap & BatchList */}
          {currentTab === "overview" && (
            <div className="space-y-6">
              <PageHeader
                title={t.tabOverview || (language === "hi" ? "परिचालन कमान अवलोकन" : "Operations Command Overview")}
                description={language === "hi" ? "वास्तविक समय अधिशेष खाद्य टेलीमेट्री, गतिशील 7-कारक बैच मिलान और राष्ट्रव्यापी बहु-बिंदु बचाव रसद।" : "Real-time surplus food telemetry, dynamic batch matching, and nationwide multi-drop rescue logistics."}
                actions={
                  <div className="flex items-center gap-2">
                    {canReport && (
                      <button
                        type="button"
                        onClick={() => setCurrentTab("report")}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--aa-pink)] text-white hover:opacity-90 shadow-xs transition-opacity"
                      >
                        + {t.tabReport || (language === "hi" ? "अधिशेष रिपोर्ट करें" : "Report Surplus")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsChatbotOpen(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--aa-line)] bg-[var(--aa-workspace)] hover:bg-[var(--aa-hover)] text-[var(--aa-ink)] transition-colors"
                    >
                      AaharBot Copilot
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsWhatsAppOpen(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors"
                    >
                      WhatsApp Rescue
                    </button>
                  </div>
                }
              />

              <SummaryStrip
                items={[
                  {
                    label: language === "hi" ? "बचाया गया भोजन" : "Meals Saved",
                    value: topMetrics?.total_meals_saved ? topMetrics.total_meals_saved.toLocaleString() : "14,250+",
                    hint: language === "hi" ? "कुल वितरित भोजन" : "Total distributed"
                  },
                  {
                    label: language === "hi" ? "सक्रिय बैच" : "Active Batches",
                    value: batches?.length ? batches.length.toString() : "12",
                    hint: language === "hi" ? "पाइपलाइन में लाइव" : "Live in pipeline"
                  },
                  {
                    label: language === "hi" ? "CO₂e उत्सर्जन बचत" : "CO₂e Avoided",
                    value: topMetrics?.co2e_avoided_kg ? (topMetrics.co2e_avoided_kg / 1000).toFixed(1) + " t" : "4.8 t",
                    hint: language === "hi" ? "ग्रीनहाउस गैस बचत" : "Greenhouse offset"
                  },
                  {
                    label: language === "hi" ? "औसत प्रेषण समय" : "Avg Dispatch",
                    value: `${topMetrics?.avg_dispatch_min || 18} ${language === "hi" ? "मिनट" : "min"}`,
                    hint: language === "hi" ? "त्वरित पिकअप SLA" : "Doorstep turnaround"
                  },
                  {
                    label: language === "hi" ? "सक्रिय पारगमन" : "Active Transits",
                    value: `${topMetrics?.active_transits || 4}`,
                    hint: language === "hi" ? "गतिशील वाहन बेड़ा" : "Fleet in motion"
                  },
                ]}
              />

              {/* Operations Map */}
              <div className="rounded-[16px] overflow-hidden border border-[var(--aa-line)] shadow-xs bg-[var(--aa-workspace)]">
                <OperationsMap
                  topMetrics={topMetrics}
                  activeBatch={activeBatch}
                  onSelectBatch={(batchId) => {
                    setActiveBatchId(batchId);
                    const b = batches.find((item: any) => item.id === batchId);
                    if (b) setActiveBatch(b);
                  }}
                  theme={theme}
                  selectedRegion={selectedRegion}
                  selectedLocation={selectedLocation}
                  onRegionChange={handleRegionChange}
                  onLocationChange={handleLocationSelect}
                  onNavigateTab={handleTabChange}
                  language={language}
                />
              </div>

              {/* Batch List */}
              <div className="pt-2">
                <BatchList
                  language={language}
                  selectedLocation={selectedLocation}
                  onReportSurplus={canReport ? () => setCurrentTab("report") : undefined}
                  onSelectBatchForAction={(bId, act) => {
                    setActiveBatchId(bId);
                    if (act === "matching") setCurrentTab("matching");
                    else if (act === "dispatch") setCurrentTab("dispatch");
                    else if (act === "passport") setCurrentTab("passport");
                    else if (act === "cvrp") setCurrentTab("cvrp");
                    else if (act === "iot") setCurrentTab("iot");
                    else if (act === "vision") setCurrentTab("vision");
                    else setCurrentTab("batches");
                  }}
                />
              </div>
            </div>
          )}

          {/* SIH Executive Command Dashboard */}
          {currentTab === "dashboard" && (
            <ExecutiveDashboard
              onNavigateTab={(tab) => handleTabChange(tab)}
              userRole={currentUser?.role}
            />
          )}

          {currentTab === "demand" && (
            <DemandProductionModule />
          )}

          {currentTab === "inventory" && (
            <InventoryWasteModule />
          )}

          {currentTab === "quality" && (
            <FoodQualityModule />
          )}

          {currentTab === "redistribution" && (
            <RedistributionLogisticsModule />
          )}

          {currentTab === "fpu" && (
            <div className="space-y-6">
              <ProcessingUnitModule />
              <div className="pt-6 border-t border-[var(--aa-line)]">
                <FpuOperationsDashboard language={language} />
              </div>
            </div>
          )}

          {currentTab === "monitoring" && (
            <MonitoringModule />
          )}

          {currentTab === "sustainability" && (
            <SustainabilityModule />
          )}

          {currentTab === "reports" && (
            <InstitutionalReportsModule />
          )}

          {currentTab === "admin" && (
            <AdministrationModule
              currentUser={currentUser}
              onSwitchRole={(r) => {
                const updated = { ...currentUser, role: r };
                setCurrentUser(updated);
                localStorage.setItem("apna_aahar_user", JSON.stringify(updated));
              }}
            />
          )}

          {currentTab === "batches" && (
            <BatchList
              language={language}
              selectedLocation={selectedLocation}
              onReportSurplus={canReport ? () => setCurrentTab("report") : undefined}
              onSelectBatchForAction={(bId, act) => {
                setActiveBatchId(bId);
                if (act === "matching") setCurrentTab("matching");
                else if (act === "dispatch") setCurrentTab("dispatch");
                else if (act === "passport") setCurrentTab("passport");
                else if (act === "cvrp") setCurrentTab("cvrp");
                else if (act === "iot") setCurrentTab("iot");
                else if (act === "vision") setCurrentTab("vision");
                else setCurrentTab("batches");
              }}
            />
          )}

          {currentTab === "prediction" && (
            <SurplusPredictor language={language} />
          )}

          {currentTab === "planner" && (
            <RecipeProductionPlanner language={language} theme={theme} />
          )}

          {currentTab === "events" && (
            <EventManagement
              language={language}
              onEventSelectedForPrediction={() => setCurrentTab("prediction")}
              onEventSelectedForSurplus={() => setCurrentTab("report")}
            />
          )}

          {currentTab === "vision" && (
            <VisionFreshnessModal
              language={language}
              onDispatchRecommended={() => {
                refreshOperationalData();
                setCurrentTab("matching");
              }}
            />
          )}

          {currentTab === "iot" && (
            <IoTMonitor
              batchId={activeBatchId}
              language={language}
              onSelectBatch={(bId) => setActiveBatchId(bId)}
              onNavigateTab={(tab) => handleTabChange(tab)}
            />
          )}


          {currentTab === "matching" && (
            <MatchingView
              batchId={activeBatchId}
              language={language}
              onAllocationConfirmed={() => {
                refreshOperationalData();
                setCurrentTab("dispatch");
              }}
              onNavigateTab={(tab) => handleTabChange(tab)}
            />
          )}

          {currentTab === "clusters" && (
            <ClusterCascadeView theme={theme} language={language} selectedLocation={selectedLocation} />
          )}

          {currentTab === "cvrp" && (
            <MultiDropRouteView language={language} onNavigateTab={(tab) => handleTabChange(tab)} />
          )}

          {currentTab === "dispatch" && (
            <DispatchTracker
              batchId={activeBatchId}
              language={language}
              incomingNotice={incomingDispatchNotice}
              onClearIncomingNotice={() => setIncomingDispatchNotice(null)}
              onStatusChanged={refreshOperationalData}
              onNavigateTab={(tab) => handleTabChange(tab)}
            />
          )}

          {currentTab === "circular" && (
            <CircularMarketplace language={language} />
          )}

          {currentTab === "restaurants" && (
            <RestaurantPortal />
          )}

          {currentTab === "esg" && (
            <EsgComplianceModal language={language} />
          )}

          {currentTab === "passport" && (
            <FoodPassportModal
              batchId={activeBatchId}
              language={language}
              onScanSuccess={refreshOperationalData}
            />
          )}

          {currentTab === "receivers" && (
            <ReceiverPortal
              language={language}
              currentReceiverId="rec-ngo-01"
              onReceiptConfirmed={refreshOperationalData}
              onRedirectToCourier={(bId, requestInfo) => {
                if (bId) setActiveBatchId(bId);
                setIncomingDispatchNotice(requestInfo);
                setCurrentTab("dispatch");
              }}
            />
          )}

          {currentTab === "analytics" && (
            <AnalyticsDashboard language={language} />
          )}

          {currentTab === "integrations" && (
            <IntegrationsHub />
          )}

          {currentTab === "report" && (
            <ReportSurplus
              language={language}
              onSurplusCreated={(newBatchId) => {
                setActiveBatchId(newBatchId);
                setCurrentTab("matching");
                refreshOperationalData();
              }}
            />
          )}

          {currentTab === "chatbot" && (
            <div className="w-full flex-1 flex flex-col justify-center items-center py-2 sm:py-4">
              <ChatbotWidget language={language} onChatAction={handleChatAction} embeddedMode />
            </div>
          )}

          {currentTab === "ivr" && (
            <IVRDispatchModal
              embeddedMode
              language={language}
              onDispatchConfirmed={(batchId) => {
                setActiveBatchId(batchId);
                setCurrentTab("dispatch");
                refreshOperationalData();
              }}
            />
          )}

          {currentTab === "voice" && (
            <VoiceAssistantModal
              embeddedMode
              language={language}
              onNavigateTab={(tab) => handleTabChange(tab)}
            />
          )}

          {/* Grouped suites — reachable from assistant actions */}
          {currentTab === "rescue_hub" && (
            <div className="space-y-4">
              <div className="flex items-center gap-1 flex-wrap">
                {([
                  ["batches", t.tabBatches],
                  ["matching", t.tabMatching],
                  ["cvrp", t.tabCvrp],
                  ["dispatch", t.tabDispatch],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRescueSubTab(id)}
                    className={`ui-tab ${rescueSubTab === id ? "is-active" : ""}`}
                    aria-pressed={rescueSubTab === id}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {rescueSubTab === "batches" && <BatchList language={language} />}
              {rescueSubTab === "matching" && <MatchingView batchId={activeBatchId} language={language} onAllocationConfirmed={() => { refreshOperationalData(); setRescueSubTab("dispatch"); }} />}
              {rescueSubTab === "cvrp" && <MultiDropRouteView language={language} />}
              {rescueSubTab === "dispatch" && (
                <DispatchTracker
                  batchId={activeBatchId}
                  language={language}
                  incomingNotice={incomingDispatchNotice}
                  onClearIncomingNotice={() => setIncomingDispatchNotice(null)}
                  onStatusChanged={refreshOperationalData}
                />
              )}
            </div>
          )}

          {currentTab === "iot_qc" && (
            <div className="space-y-4">
              <div className="flex items-center gap-1 flex-wrap">
                {([
                  ["iot", t.tabIot],
                  ["vision", t.tabVision],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setIotSubTab(id)}
                    className={`ui-tab ${iotSubTab === id ? "is-active" : ""}`}
                    aria-pressed={iotSubTab === id}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {iotSubTab === "iot" && <IoTMonitor batchId={activeBatchId} language={language} onSelectBatch={(bId) => setActiveBatchId(bId)} />}
              {iotSubTab === "vision" && <VisionFreshnessModal language={language} onDispatchRecommended={() => { refreshOperationalData(); setCurrentTab("matching"); }} />}
            </div>
          )}

          {currentTab === "circular_hub" && (
            <div className="space-y-4">
              <div className="flex items-center gap-1 flex-wrap">
                {([
                  ["circular", t.tabCircular],
                  ["planner", t.tabPlanner],
                  ["fpu", t.tabFpu],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCircularSubTab(id)}
                    className={`ui-tab ${circularSubTab === id ? "is-active" : ""}`}
                    aria-pressed={circularSubTab === id}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {circularSubTab === "circular" && <CircularMarketplace language={language} />}
              {circularSubTab === "planner" && <RecipeProductionPlanner language={language} />}
              {circularSubTab === "fpu" && <FpuOperationsDashboard language={language} />}
            </div>
          )}

          {currentTab === "compliance_hub" && (
            <div className="space-y-4">
              <div className="flex items-center gap-1 flex-wrap">
                {([
                  ["esg", t.tabEsg],
                  ["passport", t.tabPassport],
                  ["analytics", t.tabAnalytics],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setComplianceSubTab(id)}
                    className={`ui-tab ${complianceSubTab === id ? "is-active" : ""}`}
                    aria-pressed={complianceSubTab === id}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {complianceSubTab === "esg" && <EsgComplianceModal language={language} />}
              {complianceSubTab === "passport" && <FoodPassportModal batchId={activeBatchId} language={language} onScanSuccess={refreshOperationalData} />}
              {complianceSubTab === "analytics" && <AnalyticsDashboard language={language} />}
            </div>
          )}
          </ErrorBoundary>
        </main>
      </div>

      {/* AaharBot Assistant Modal / Dock (triggered via quiet Help popover in Navigation Rail or Chatbot tab) */}
      {currentTab !== "chatbot" && (
        <ChatbotWidget
          language={language}
          onChatAction={handleChatAction}
          isOpen={isChatbotOpen}
          onClose={() => setIsChatbotOpen(false)}
          hideFloatingTrigger
        />
      )}

      {/* WhatsApp Rescue Bar Modal (triggered via quiet Help popover in Navigation Rail) */}
      <WhatsAppRescueBar
        language={language}
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        hideFloatingTrigger
        onQuickBatchCreated={(batchId) => {
          setActiveBatchId(batchId);
          setCurrentTab("batches");
          refreshOperationalData();
        }}
      />

      {/* Account / Role Switching Modal */}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        currentUser={currentUser}
        onSwitchAccount={handleLoginSuccess}
        onSelectUser={handleLoginSuccess}
        onLogout={handleLogout}
        language={language}
      />

      {/* Mobile Bottom Navigation Bar (Phones) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--aa-workspace)]/95 backdrop-blur-md border-t border-[var(--aa-line)] px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-lg"
      >
        {[
          { id: "overview", label: language === "hi" ? "होम" : "Home", icon: LayoutDashboard },
          { id: "report", label: language === "hi" ? "रिपोर्ट" : "Report", icon: FilePlus2 },
          { id: "batches", label: language === "hi" ? "बैच" : "Batches", icon: Package },
          { id: "dispatch", label: language === "hi" ? "डिस्पैच" : "Dispatch", icon: Truck },
        ].map((item) => {
          const Icon = item.icon;
          const active = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabChange(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-lg min-w-[56px] transition-colors ${
                active
                  ? "text-[var(--aa-pink)] bg-[var(--aa-pink-soft)] font-semibold"
                  : "text-[var(--aa-ink-muted)] hover:text-[var(--aa-ink)]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-tight">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setIsMobileNavOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-lg min-w-[56px] transition-colors ${
            isMobileNavOpen
              ? "text-[var(--aa-pink)] bg-[var(--aa-pink-soft)] font-semibold"
              : "text-[var(--aa-ink-muted)] hover:text-[var(--aa-ink)]"
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] leading-tight">{language === "hi" ? "सभी" : "All Tools"}</span>
        </button>
      </nav>
    </div>
  );
}
