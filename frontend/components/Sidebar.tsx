"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  Package,
  FilePlus2,
  Truck,
  Building2,
  LineChart,
  ClipboardList,
  CalendarDays,
  ScanEye,
  Thermometer,
  Factory,
  GitMerge,
  MapPin,
  Route,
  Recycle,
  Store,
  BarChart3,
  Leaf,
  QrCode,
  Plug,
  Bot,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  LogOut,
  X,
  ChefHat,
  ShieldCheck,
  HelpCircle,
  PhoneCall,
  Mic,
  MessageSquare,
  UtensilsCrossed,
  Award,
  FileSpreadsheet,
  Settings,
  Layers,
  Cpu,
} from "lucide-react";
import { Logo } from "./Logo";
import { Language, getTranslation } from "../lib/i18n";

export function normalizeInstitutionalTab(tab: string): string {
  return tab;
}

const TAB_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  batches: Package,
  report: FilePlus2,
  dispatch: Truck,
  receivers: Building2,
  prediction: LineChart,
  planner: UtensilsCrossed,
  events: CalendarDays,
  vision: ScanEye,
  iot: Thermometer,
  fpu: Factory,
  matching: GitMerge,
  clusters: MapPin,
  cvrp: Route,
  circular: Recycle,
  restaurants: Store,
  analytics: BarChart3,
  esg: Leaf,
  passport: QrCode,
  integrations: Plug,
  chatbot: Bot,
  // SIH Features
  dashboard: LayoutDashboard,
  demand: LineChart,
  inventory: ClipboardList,
  quality: ShieldCheck,
  redistribution: Route,
  monitoring: Cpu,
  sustainability: Leaf,
  reports: FileSpreadsheet,
  admin: Settings,
  ivr: PhoneCall,
  voice: Mic,
};

const GROUP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  secExecutiveCommand: LayoutDashboard,
  secDonorPortal: ChefHat,
  secReceiverPortal: Building2,
  secVolunteerPortal: Truck,
  secForecastingPlanning: LineChart,
  secQualityIot: Thermometer,
  secRedistributionLogistics: Route,
  secGovernanceAudit: ShieldCheck,
  secSihSuite: Award,
  secAiCopilot: Bot,
};

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  currentUser: any;
  onLogout: () => void;
  onOpenAccountModal?: () => void;
  onOpenChatbot?: () => void;
  onOpenWhatsApp?: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  language?: Language;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

type NavSection = { key: string; title: string; items: { id: string; label: string }[] };

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  currentUser,
  onLogout,
  onOpenAccountModal,
  onOpenChatbot,
  onOpenWhatsApp,
  theme,
  onToggleTheme,
  language = "en",
  isOpenMobile,
  onCloseMobile,
}) => {
  const t = getTranslation(language);
  const userRole = currentUser?.role || "ADMIN";
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const helpRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setNavCollapsed(localStorage.getItem("apna_aahar_nav_collapsed") === "1");
    } catch {}
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) {
        setIsHelpOpen(false);
      }
    };
    if (isHelpOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isHelpOpen]);

  const toggleNav = () => {
    setNavCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem("apna_aahar_nav_collapsed", next ? "1" : "0"); } catch {}
      return next;
    });
  };

  // Task groups per role. Preserves ALL original destinations + adds SIH features
  const getRoleSections = (): NavSection[] => {
    const S = (key: string, title: string, items: [string, string][]) =>
      ({ key, title, items: items.map(([id, label]) => ({ id, label })) });

    if (userRole === "DONOR") {
      return [
        S("secDonorPortal", t.secDonorPortal || "Donor Portal", [
          ["report", t.tabReport || "Report Surplus"],
          ["vision", t.tabVision || "Vision Inspection"],
          ["planner", t.tabPlanner || "Meal Planner"],
          ["prediction", t.tabPrediction || "Prediction"],
          ["events", t.tabEvents || "Events"],
          ["iot", t.tabIot || "IoT Monitor"],
          ["esg", t.tabEsg || "ESG Impact"],
          ["demand", language === "hi" ? "मांग एवं सिम्युलेटर" : "Demand & Simulator"],
          ["inventory", language === "hi" ? "अपशिष्ट ऑडिट" : "Waste Audit"],
        ]),
        S("secAiCopilot", t.secAiCopilot || "AI Copilot", [["chatbot", t.tabChatbot || "AaharBot"]]),
      ];
    }

    if (userRole === "RECEIVER") {
      return [
        S("secReceiverPortal", t.secReceiverPortal || "Receiver Portal", [
          ["receivers", t.tabReceivers || "Receivers"],
          ["clusters", t.tabClusters || "Clusters"],
          ["passport", t.tabPassport || "Food Passport"],
          ["circular", t.tabCircular || "Circular Market"],
          ["redistribution", language === "hi" ? "साझा रसद मार्ग" : "Pooled Route Logistics"],
        ]),
        S("secAiCopilot", t.secAiCopilot || "AI Copilot", [["chatbot", t.tabChatbot || "AaharBot"]]),
      ];
    }

    if (userRole === "VOLUNTEER") {
      return [
        S("secVolunteerPortal", t.secVolunteerPortal || "Volunteer Portal", [
          ["dispatch", t.tabDispatch || "Dispatch Tracker"],
          ["cvrp", t.tabCvrp || "CVRP Routes"],
          ["passport", t.tabPassport || "Food Passport"],
          ["monitoring", language === "hi" ? "सेंसर स्टेशन" : "Sensor Telemetry"],
        ]),
        S("secAiCopilot", t.secAiCopilot || "AI Copilot", [["chatbot", t.tabChatbot || "AaharBot"]]),
      ];
    }

    // ADMIN (Full Access)
    return [
      S("secExecutiveCommand", t.secExecutiveCommand || "Executive Command", [
        ["overview", t.tabOverview || "Overview"],
        ["batches", t.tabBatches || "Batches"],
        ["report", t.tabReport || "Report Surplus"],
        ["planner", t.tabPlanner || "Meal Planner"],
      ]),
      S("secForecastingPlanning", t.secForecastingPlanning || "Forecasting & Planning", [
        ["prediction", t.tabPrediction || "Prediction"],
        ["events", t.tabEvents || "Events"],
        ["demand", language === "hi" ? "मांग एवं सिम्युलेटर" : "Demand & Simulator"],
      ]),
      S("secQualityIot", t.secQualityIot || "Quality & IoT", [
        ["vision", t.tabVision || "Vision QC"],
        ["iot", t.tabIot || "IoT Monitor"],
        ["fpu", t.tabFpu || "FPU Operations"],
        ["quality", language === "hi" ? "भोजन गुणवत्ता (FSSAI)" : "Food Quality (FSSAI)"],
        ["monitoring", language === "hi" ? "आईओटी हार्डवेयर स्टेशन" : "IoT Hardware Station"],
      ]),
      S("secRedistributionLogistics", t.secRedistributionLogistics || "Redistribution & Logistics", [
        ["matching", t.tabMatching || "Smart Matching"],
        ["clusters", t.tabClusters || "Clusters"],
        ["cvrp", t.tabCvrp || "CVRP Routes"],
        ["dispatch", t.tabDispatch || "Dispatch Tracker"],
        ["ivr", language === "hi" ? "आईवीआर फोन प्रेषण" : "IVR Phone Dispatch"],
        ["circular", t.tabCircular || "Circular Market"],
        ["restaurants", t.tabRestaurants || "Restaurant Portal"],
        ["redistribution", language === "hi" ? "साझा रसद (Pooled Fleet)" : "Pooled Fleet Route"],
      ]),
      S("secGovernanceAudit", t.secGovernanceAudit || "Governance & Audit", [
        ["receivers", t.tabReceivers || "Receivers"],
        ["analytics", t.tabAnalytics || "Analytics"],
        ["esg", t.tabEsg || "ESG Compliance"],
        ["passport", t.tabPassport || "Food Passport"],
        ["inventory", language === "hi" ? "5-स्तरीय अपशिष्ट ऑडिट" : "5-Tier Waste Audit"],
        ["reports", language === "hi" ? "संस्थागत रिपोर्ट" : "Institutional Reports"],
        ["admin", language === "hi" ? "प्रशासन एवं भूमिकाएं" : "Facility & Roles (RBAC)"],
        ["integrations", t.tabIntegrations || "Integrations"],
      ]),
      S("secSihSuite", language === "hi" ? "रसोई एवं सुविधा संचालन" : "Kitchen & Facility Operations", [
        ["dashboard", language === "hi" ? "कार्यकारी कमान" : "Institutional Command"],
        ["demand", language === "hi" ? "मांग एवं सिम्युलेटर" : "Demand & Simulator"],
        ["inventory", language === "hi" ? "इन्वेंट्री एवं अपशिष्ट" : "Inventory & Waste"],
        ["quality", language === "hi" ? "खाद्य गुणवत्ता (FSSAI)" : "Quality & Holding"],
        ["redistribution", language === "hi" ? "साझा रसद मार्ग" : "Pooled Logistics"],
        ["fpu", language === "hi" ? "प्रसंस्करण इकाई" : "FPU Operations"],
        ["monitoring", language === "hi" ? "आईओटी स्टेशन" : "IoT Telemetry"],
        ["sustainability", language === "hi" ? "ईएसजी स्थिरता" : "ESG Sustainability"],
        ["reports", language === "hi" ? "ऑडिट रिपोर्ट शीट" : "Formal Audit Sheets"],
        ["admin", language === "hi" ? "प्रशासन एवं सेटिंग्स" : "Institutional Admin"],
      ]),
      S("secAiCopilot", t.secAiCopilot || "AI Copilot & Voice", [
        ["chatbot", t.tabChatbot || "AaharBot AI"],
        ["voice", language === "hi" ? "एआई वॉयस असिस्टेंट" : "AI Voice Assistance"],
        ["ivr", language === "hi" ? "आईवीआर फोन कॉल" : "IVR Automated Call"],
      ]),
    ];
  };

  const sections = getRoleSections();
  const currentGroup =
    activeGroup && sections.find((s) => s.key === activeGroup)
      ? sections.find((s) => s.key === activeGroup)!
      : sections.find((s) => s.items.some((i) => i.id === currentTab)) || sections[0];

  const handleRailClick = (section: NavSection) => {
    setActiveGroup(section.key);
    if (!section.items.some((i) => i.id === currentTab)) {
      onTabChange(section.items[0].id);
    }
  };

  const handleNav = (id: string) => {
    onTabChange(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile drawer backdrop */}
      {isOpenMobile ? (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden
        />
      ) : null}

      {/* ---- Icon rail (desktop ≥1024px) ---- */}
      <nav
        aria-label="Workflow groups"
        className="hidden lg:flex flex-col items-center gap-2 w-16 shrink-0 h-screen sticky top-0 py-4 px-3 border-r border-[var(--aa-line)]"
      >
        <div className="flex items-center justify-center shrink-0">
          <Logo size="sm" onlyImage language={language} />
        </div>
        {/* At least 40px clear space before first navigation control */}
        <div className="h-10 shrink-0" aria-hidden="true" />

        {sections.map((section) => {
          const Icon = GROUP_ICONS[section.key] ?? LayoutDashboard;
          const isCurrent = currentGroup?.key === section.key;
          return (
            <button
              key={section.key}
              type="button"
              className="ui-rail-btn"
              aria-current={isCurrent ? "page" : undefined}
              aria-label={section.title}
              title={section.title}
              onClick={() => handleRailClick(section)}
            >
              <Icon className="w-5 h-5" />
            </button>
          );
        })}

        <div className="mt-auto flex flex-col gap-3 relative" ref={helpRef}>
          {/* Quiet Help Popover */}
          {isHelpOpen && (
            <div
              role="menu"
              aria-label="Help and support options"
              className="absolute left-[56px] bottom-12 z-50 w-56 p-1.5 rounded-xl border border-[var(--aa-border)] bg-[var(--aa-surface)] shadow-[var(--aa-floating-shadow)] animate-fadeIn"
            >
              <div className="px-3 py-2 text-[12px] font-semibold text-[var(--aa-text-secondary)] border-b border-[var(--aa-border)] mb-1">
                {language === "hi" ? "सहायता एवं समर्थन" : "Help & Support"}
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsHelpOpen(false);
                  onOpenChatbot?.();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[var(--aa-text-primary)] hover:bg-[var(--aa-hover)] rounded-lg transition-colors text-left cursor-pointer"
              >
                <Bot className="w-4 h-4 text-[var(--aa-accent)]" />
                <span>{language === "hi" ? "आहारबॉट वॉयस एआई" : "AaharBot Voice AI"}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsHelpOpen(false);
                  onOpenWhatsApp?.();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[var(--aa-text-primary)] hover:bg-[var(--aa-hover)] rounded-lg transition-colors text-left cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-emerald-500" />
                <span>{language === "hi" ? "व्हाट्सएप त्वरित बचाव" : "WhatsApp Quick Rescue"}</span>
              </button>
              <a
                href="tel:18002242724"
                role="menuitem"
                onClick={() => setIsHelpOpen(false)}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[var(--aa-text-secondary)] hover:bg-[var(--aa-hover)] rounded-lg transition-colors text-left"
              >
                <PhoneCall className="w-4 h-4" />
                <span>1800-AAHAR-24</span>
              </a>
            </div>
          )}

          <button
            type="button"
            className={`ui-rail-btn ${isHelpOpen ? "bg-[var(--aa-selected)] text-[var(--aa-text-primary)]" : ""}`}
            onClick={() => setIsHelpOpen(!isHelpOpen)}
            aria-expanded={isHelpOpen}
            aria-haspopup="menu"
            aria-label={language === "hi" ? "सहायता एवं समर्थन" : "Help & Support"}
            title={language === "hi" ? "सहायता एवं समर्थन" : "Help & Support"}
          >
            <HelpCircle className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="ui-rail-btn hidden lg:inline-flex"
            onClick={toggleNav}
            aria-expanded={!navCollapsed}
            aria-controls="secondary-nav"
            aria-label={navCollapsed ? "Expand navigation" : "Collapse navigation"}
            title={navCollapsed ? "Expand navigation" : "Collapse navigation"}
          >
            {navCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
          <button
            type="button"
            className="ui-rail-btn"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            type="button"
            className="ui-rail-btn"
            onClick={onLogout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </nav>

      {/* ---- Destination sidebar (desktop ≥1024px) ---- */}
      <aside
        id="secondary-nav"
        aria-label={currentGroup?.title || "Primary navigation"}
        aria-hidden={navCollapsed}
        {...(navCollapsed ? { inert: "" as any } : {})}
        className={`hidden lg:flex flex-col shrink-0 h-screen sticky top-0 py-4 overflow-hidden border-r border-[var(--aa-line)] transition-[width] duration-200 ease-out ${
          navCollapsed ? "w-0 border-r-0" : "w-[240px] px-3"
        }`}
      >
        <div className="px-2 pb-2">
          <div className="ui-section-title">{currentGroup?.title}</div>
        </div>
        <div className="flex-1 overflow-y-auto space-y-1 min-w-0 pr-0.5">
          {currentGroup?.items.map((item) => {
            const Icon = TAB_ICONS[item.id];
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? "page" : undefined}
                className={`ui-nav-item ${active ? "is-active" : ""}`}
              >
                {Icon ? <Icon className="w-4 h-4 shrink-0 opacity-80" /> : null}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {currentUser ? (
          <button
            type="button"
            onClick={onOpenAccountModal}
            className="mt-2 flex items-center gap-2.5 p-2 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-white)] hover:bg-[var(--aa-panel)] transition-colors text-left shadow-[var(--aa-control-shadow)] cursor-pointer"
            title={t.switchRole}
          >
            <span className="w-7 h-7 rounded-full bg-slate-700 text-white font-semibold flex items-center justify-center text-xs shrink-0">
              {currentUser.name?.charAt(0) || "A"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold text-[var(--aa-ink)] truncate leading-tight">
                {currentUser.name}
              </span>
              <span className="block text-[11px] text-[var(--aa-muted)] truncate leading-tight">
                {userRole === "ADMIN"
                  ? (language === "hi" ? "संचालन व्यवस्थापक" : "Operations Admin")
                  : userRole === "DONOR"
                  ? (language === "hi" ? "दाता प्रतिनिधि" : "Donor Partner")
                  : userRole === "RECEIVER"
                  ? (language === "hi" ? "एनजीओ समन्वयक" : "NGO Coordinator")
                  : (language === "hi" ? "लॉजिस्टिक्स चालक" : "Logistics Driver")}
              </span>
            </span>
          </button>
        ) : null}
      </aside>

      {/* ---- Mobile drawer (<1024px): full grouped navigation ---- */}
      {isOpenMobile ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] lg:hidden"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed top-0 left-0 z-50 h-[100dvh] w-[285px] max-w-[85vw] bg-[var(--aa-workspace)] border-r border-[var(--aa-line)] flex flex-col lg:hidden shadow-2xl"
          >
          <div className="flex items-center justify-between px-4 h-16 shrink-0 border-b border-[var(--aa-line)]">
            <Logo size="sm" showTagline={false} language={language} />
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close menu"
              className="ui-btn ui-btn-ghost ui-btn-sm"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
            {sections.map((section) => (
              <div key={section.key}>
                <div className="px-2.5 pb-1 text-[12px] font-bold text-[var(--aa-muted)]">
                  {section.title}
                </div>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const Icon = TAB_ICONS[item.id];
                    const active = currentTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        aria-current={active ? "page" : undefined}
                        className={`ui-nav-item ${active ? "is-active" : ""}`}
                      >
                        {Icon ? <Icon className="w-4 h-4 shrink-0 opacity-80" /> : null}
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="shrink-0 border-t border-[var(--aa-line)] p-3 flex items-center gap-2">
            <button
              type="button"
              className="ui-btn ui-btn-secondary ui-btn-sm flex-1"
              onClick={onToggleTheme}
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {theme === "dark" ? "Light" : "Dark"}
            </button>
            <button
              type="button"
              className="ui-btn ui-btn-danger ui-btn-sm flex-1"
              onClick={onLogout}
            >
              <LogOut className="w-4 h-4" />
              Log out
            </button>
          </div>
          </div>
        </>
      ) : null}
    </>
  );
};
