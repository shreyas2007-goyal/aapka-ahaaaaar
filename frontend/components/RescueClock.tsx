"use client";

import React, { useState, useEffect } from "react";
import { Clock, AlertTriangle, ShieldCheck, Info } from "lucide-react";
import { Language, useLanguage, getTranslation } from "../lib/i18n";

interface RescueClockProps {
  batchId: string;
  foodName: string;
  meals: number;
  initialSecondsRemaining: number;
  urgency: string;
  safetyStatus: string;
  isVegetarian: boolean;
  status: string;
  onUrgencyExceeded?: () => void;
  language?: Language;
}

export const RescueClock: React.FC<RescueClockProps> = ({
  batchId,
  foodName,
  meals,
  initialSecondsRemaining,
  urgency,
  safetyStatus,
  isVegetarian,
  status,
  onUrgencyExceeded,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const [secondsLeft, setSecondsLeft] = useState(initialSecondsRemaining);

  useEffect(() => {
    setSecondsLeft(initialSecondsRemaining);
  }, [initialSecondsRemaining]);

  useEffect(() => {
    if (secondsLeft <= 0 || status === "DELIVERED") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (onUrgencyExceeded) onUrgencyExceeded();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsLeft, status, onUrgencyExceeded]);

  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  const formattedTime = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const isCritical = secondsLeft < 3600 || urgency === "CRITICAL";
  const isDelivered = status === "DELIVERED";

  return (
    <div
      className={`tech-panel p-4 transition-all ${ isDelivered ? "border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/20" : isCritical ? "border-rose-500/40 bg-rose-50/60 dark:bg-rose-950/20" : "border-darkBorder bg-surface" }`}
    >
      <div className="flex items-center justify-between border-b border-darkBorder/70 pb-2 mb-3 text-[12px]">
        <div className="flex items-center space-x-2">
          <Clock className={`w-3.5 h-3.5 ${isCritical ? "text-brightRed animate-spin" : "text-amber-400 font-bold"}`} />
          <span className="text-textSecondary font-semibold tracking-wider">{t.rescueClockEngine}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-textMuted">{t.batchTag}</span>
          <span className="text-textPrimary font-bold">{batchId}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        {/* Countdown display */}
        <div>
          <div className="text-[12px] text-textMuted mb-1">
            {isDelivered ? t.missionAccomplished : t.rescueWindowRemaining}
          </div>
          <div
            className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${ isDelivered ? "text-statusGreen" : isCritical ? "text-brightRed animate-pulse" : "text-amber-400 font-bold" }`}
          >
            {isDelivered ? "00:00:00" : formattedTime}
          </div>
          <div className="mt-1 flex items-center space-x-2">
            <span
              className={`px-2 py-0.5 text-[12px]st font-bold ${ isDelivered ? "bg-statusGreen/20 text-statusGreen border border-statusGreen/30" : isCritical ? "bg-brightRed/20 text-brightRed border border-brightRed/40" : "bg-neutral-200 dark:bg-neutral-800 text-amber-400 font-bold border border-[var(--border-color-light)]" }`}
            >
              {isDelivered ? t.statusDelivered : urgency === "CRITICAL" ? t.criticalPriority : t.highPriority}
            </span>
            <span className="text-[12px] text-textMuted">
              {isVegetarian ? t.vegLabel.toUpperCase() : t.nonVegLabel.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Operational Context */}
        <div className="border-t sm:border-t-0 sm:border-l border-darkBorder sm:pl-4 pt-2 sm:pt-0 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-textMuted">{t.batchPortionLabel}</span>
            <span className="text-textPrimary font-semibold">{meals} {t.mealsCountLabel} ({foodName})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-textMuted">{t.operationalStatusLabel}</span>
            <span className="text-amber-400 font-bold font-bold">{status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-textMuted">{t.safetyStatusLabel}</span>
            <span className="text-statusGreen flex items-center space-x-1">
              <ShieldCheck className="w-3 h-3" />
              <span>{safetyStatus.replace(/_/g, " ")}</span>
            </span>
          </div>
          <div className="text-[12px] text-textMuted/80 italic pt-1 border-t border-darkBorder/40">
            {t.rescueClockFootnote}
          </div>
        </div>
      </div>
    </div>
  );
};
