"use client";

import React from "react";

import { Language, useLanguage, getTranslation } from "../lib/i18n";

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showTagline?: boolean;
  onlyImage?: boolean;
  className?: string;
  onClick?: () => void;
  language?: Language;
}

export const Logo: React.FC<LogoProps> = ({
  size = "md",
  showTagline = true,
  onlyImage = false,
  className = "",
  onClick,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const dimensions = {
    sm: { img: 30, title: "text-sm", tag: "text-[9px]" },
    md: { img: 40, title: "text-lg", tag: "text-[12px]" },
    lg: { img: 56, title: "text-2xl", tag: "text-xs" },
    xl: { img: 88, title: "text-3xl", tag: "text-sm" },
  }[size];

  return (
    <div
      onClick={onClick}
      className={`flex items-center space-x-2.5 ${onClick ? "cursor-pointer select-none hover:opacity-90 transition-opacity" : ""} ${className}`}
    >
      {/* Clean Modern Logo Emblem */}
      <div
        className="relative rounded-full overflow-hidden flex-shrink-0 border border-[var(--aa-line)] bg-[var(--aa-white)] shadow-xs"
        style={{ width: dimensions.img, height: dimensions.img }}
      >
        <img
          src="/logo.png"
          alt="Aapka Aahar Logo"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Brand Text — Clean Two-Tone Typography in Royal Blue */}
      {!onlyImage && (
        <div className="flex flex-col text-left">
          <div className="flex items-center space-x-1 font-sans font-black tracking-tight leading-tight">
            {language === "hi" ? (
              <span className={`text-[var(--aa-ink)] ${dimensions.title}`}>
                आपका <span className="text-amber-500 dark:text-amber-400">आहार</span>
              </span>
            ) : (
              <>
                <span className={`text-[var(--aa-ink)] ${dimensions.title}`}>
                  Aapka
                </span>
                <span className={`text-amber-500 dark:text-amber-400 ${dimensions.title}`}>
                  Aahar
                </span>
              </>
            )}
          </div>

          {showTagline && (
            <div className={`font-medium text-[var(--aa-muted)] font-sans tracking-wide ${dimensions.tag}`}>
              <span>{t.b2bPlatform}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
