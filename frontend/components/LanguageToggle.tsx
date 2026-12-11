"use client";

import React from "react";
import { Languages } from "lucide-react";
import { Language } from "../lib/i18n";

interface LanguageToggleProps {
  currentLanguage: Language;
  onLanguageChange: (lang: Language) => void;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  currentLanguage,
  onLanguageChange,
}) => {
  return (
    <div
      className="inline-flex items-center rounded-xl border border-[var(--aa-line)] bg-[var(--aa-surface)] p-1 shadow-xs text-xs"
      role="group"
      aria-label="Language selector"
    >
      <div className="pl-1.5 pr-1 text-[var(--aa-muted)]" aria-hidden>
        <Languages className="w-3.5 h-3.5" />
      </div>

      <button
        type="button"
        onClick={() => onLanguageChange("en")}
        className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all duration-150 cursor-pointer ${
          currentLanguage === "en"
            ? "bg-[var(--aa-action)] text-[var(--aa-on-action)] shadow-sm"
            : "text-[var(--aa-text-secondary)] hover:text-[var(--aa-text-primary)] hover:bg-[var(--aa-hover)]"
        }`}
        title="Switch all dashboard text to English"
      >
        English
      </button>

      <button
        type="button"
        onClick={() => onLanguageChange("hi")}
        className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all duration-150 cursor-pointer ${
          currentLanguage === "hi"
            ? "bg-[var(--aa-action)] text-[var(--aa-on-action)] shadow-sm"
            : "text-[var(--aa-text-secondary)] hover:text-[var(--aa-text-primary)] hover:bg-[var(--aa-hover)]"
        }`}
        title="डैशबोर्ड की सभी सामग्री हिन्दी में बदलें"
      >
        हिन्दी
      </button>
    </div>
  );
};
