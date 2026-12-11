"use client";

import React, { useState } from "react";
import {
  RotateCcw,
  Play,
  Activity,
  MapPin,
  Shield,
  Layers,
  Clock,
  Radio,
  CheckCircle2,
  Cpu,
  LogIn,
  LogOut,
  User,
  MessageSquare,
  Calendar,
  HeartHandshake
} from "lucide-react";
import { runRescueDemo, resetDemo } from "../lib/api";

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  userRole: string;
  onRoleChange: (role: string) => void;
  onDataMutated?: () => void;
  currentUser?: any;
  onOpenLogin?: () => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onTabChange,
  userRole,
  onRoleChange,
  onDataMutated,
  currentUser,
  onOpenLogin,
  onLogout,
}) => {
  const [isRunningDemo, setIsRunningDemo] = useState(false);
  const [demoBanner, setDemoBanner] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string>("haldwani");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("aapka_aahar_region");
      if (saved) setSelectedRegion(saved);
      const handleEv = (e: any) => {
        if (e?.detail?.region) setSelectedRegion(e.detail.region);
      };
      window.addEventListener("regionChanged", handleEv);
      return () => window.removeEventListener("regionChanged", handleEv);
    }
  }, []);

  const handleRegionSwitch = (reg: string) => {
    setSelectedRegion(reg);
    if (typeof window !== "undefined") {
      localStorage.setItem("aapka_aahar_region", reg);
      window.dispatchEvent(new CustomEvent("regionChanged", { detail: { region: reg } }));
    }
  };

  const handleRunDemo = async () => {
    try {
      setIsRunningDemo(true);
      setDemoBanner("Executing 10-Step Judging Rescue Workflow...");
      const res = await runRescueDemo();
      setDemoBanner(`SUCCESS: Rescued ${res.meals_rescued} meals to NGO A & Shelter B via Volunteer Rahul!`);
      if (onDataMutated) onDataMutated();
      setTimeout(() => setDemoBanner(null), 6000);
    } catch (e: any) {
      setDemoBanner(`Demo error: ${e.message}`);
    } finally {
      setIsRunningDemo(false);
    }
  };

  const handleReset = async () => {
    try {
      await resetDemo();
      setDemoBanner("System reset to clean deterministic judging baseline.");
      if (onDataMutated) onDataMutated();
      setTimeout(() => setDemoBanner(null), 4000);
    } catch (e: any) {
      setDemoBanner(`Reset error: ${e.message}`);
    }
  };

  const navItems = [
    { id: "overview", label: "Operations Map", icon: Activity },
    { id: "report", label: "Report Surplus", icon: Radio },
    { id: "batches", label: "Rescue Batches", icon: Clock },
    { id: "matching", label: "Smart Matching", icon: Layers },
    { id: "dispatch", label: "Dispatch & Routes", icon: MapPin },
    { id: "passport", label: "Food Passport", icon: Shield },
    { id: "prediction", label: "Surplus Predictor", icon: Cpu },
    { id: "events", label: "Events", icon: Calendar },
    { id: "receivers", label: "Receivers & NGOs", icon: HeartHandshake },
    { id: "iot", label: "IoT Telemetry", icon: Radio },
    { id: "analytics", label: "Impact & Audit", icon: CheckCircle2 },
    { id: "chatbot", label: "AaharBot AI", icon: MessageSquare },
  ];

  return (
    <header className="border-b border-darkBorder bg-darkBg sticky top-0 z-50">
      {/* Top Telemetry Strip */}
      <div className="bg-[#0A0C0D] border-b border-darkBorder px-4 py-1.5 flex flex-wrap items-center justify-between text-[12px] text-textMuted">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1.5 text-statusGreen">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-statusGreen opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-statusGreen"></span>
            </span>
            <span className="font-semibold tracking-wider">CORE: ONLINE</span>
          </div>
          <span className="text-darkBorder">|</span>
          <div className="flex items-center space-x-1.5">
            <span className="text-textSecondary">REGION:</span>
            <select
              value={selectedRegion}
              onChange={(e) => handleRegionSwitch(e.target.value)}
              className="bg-surface text-textPrimary text-[12px] border border-darkBorder px-1.5 py-0.5 rounded-none focus:outline-none focus:border-primaryRed"
            >
              <option value="haldwani">UTTARAKHAND (HALDWANI)</option>
              <option value="nainital">UTTARAKHAND (NAINITAL)</option>
              <option value="delhi">DELHI NCR (SOUTH CORRIDOR)</option>
              <option value="all">ALL INDIA (NATIONAL GRID)</option>
            </select>
          </div>
          <span className="text-darkBorder hidden md:inline">|</span>
          <div className="hidden md:flex items-center space-x-1 text-[var(--text-secondary)]">
            <span>TELEMETRY:</span>
            <span className="font-mono">SMART IOT PROBE (SIMULATED)</span>
          </div>
        </div>

        {/* User Profile Pill & Quick Role Switcher */}
        <div className="flex items-center space-x-3 mt-1 sm:mt-0">
          {currentUser ? (
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1.5 px-2 py-0.5 bg-surface border border-darkBorder text-textSecondary text-[12px]">
                <User className="w-3 h-3 text-[var(--text-secondary)]" />
                <span className="text-textPrimary font-semibold">{currentUser.name}</span>
                <span className="text-textMuted">({currentUser.role})</span>
              </div>
              <button
                onClick={onLogout}
                className="text-textMuted hover:text-brightRed text-[12px] flex items-center space-x-0.5 transition-colors"
                title="Sign out of current account"
              >
                <LogOut className="w-3 h-3" />
                <span>EXIT</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="flex items-center space-x-1 px-2 py-0.5 bg-primaryRed/10 hover:bg-primaryRed/20 text-brightRed border border-primaryRed/40 text-[12px] font-bold transition-colors"
            >
              <LogIn className="w-3 h-3" />
              <span>SIGN IN</span>
            </button>
          )}

          <span className="text-darkBorder">|</span>
          <div className="flex items-center space-x-1.5">
            <span className="text-textMuted text-[12px]">ROLE:</span>
            <select
              value={userRole}
              onChange={(e) => onRoleChange(e.target.value)}
              className="bg-surface text-textPrimary text-xs border border-darkBorder px-2 py-0.5 rounded-none focus:outline-none focus:border-primaryRed"
            >
              <option value="ADMIN">ADMIN (Ops Tower)</option>
              <option value="DONOR">DONOR (Grand Crystal)</option>
              <option value="RECEIVER">RECEIVER (NGO A)</option>
              <option value="VOLUNTEER">VOLUNTEER (Rahul)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Brand Bar */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onTabChange("overview")}>
          <div className="w-8 h-8 bg-primaryRed flex items-center justify-center font-black text-white text-lg tracking-tighter shadow-md">
            AA
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-extrabold tracking-tight text-textPrimary font-sans">
                AAPKA AAHAR
              </h1>
              <span className="text-[12px] bg-primaryRed/20 text-brightRed border border-primaryRed/40 px-1.5 py-0.5st font-semibold">
                ORCHESTRATION LAYER
              </span>
            </div>
            <p className="text-xs text-textMuted tracking-tight">
              Predict the surplus. Rescue it in time.
            </p>
          </div>
        </div>


      </div>

      {/* Navigation Tabs */}
      <nav className="flex space-x-1 px-4 overflow-x-auto border-t border-darkBorder bg-surfaceMuted scrollbar-none">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs border-b-2 whitespace-nowrap transition-colors ${ isActive ? "border-primaryRed text-textPrimary bg-surface font-semibold" : "border-transparent text-textMuted hover:text-textSecondary hover:bg-surface/50" }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? "text-primaryRed" : "text-textMuted"}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Real-time Banner Alert */}
      {demoBanner && (
        <div className="bg-surfaceCard border-b border-primaryRed/50 px-4 py-2 text-xs flex items-center justify-between text-textPrimary animate-fadeIn">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-brightRed animate-pulse"></span>
            <span>{demoBanner}</span>
          </div>
          <button
            onClick={() => setDemoBanner(null)}
            className="text-textMuted hover:text-textPrimary text-xs"
          >
            ✕
          </button>
        </div>
      )}
    </header>
  );
};
