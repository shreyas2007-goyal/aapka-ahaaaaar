"use client";

import React from "react";
import { Language, useLanguage, getTranslation } from "../lib/i18n";
import { LogOut, X } from "lucide-react";

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  onSwitchAccount?: (user: any) => void;
  onSelectUser?: (user: any) => void;
  onLogout?: () => void;
  language?: Language;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSwitchAccount,
  onSelectUser,
  onLogout,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  if (!isOpen) return null;

  const accounts = [
    {
      role: "ADMIN",
      name: "Aarav Sharma",
      email: "aarav.ops@aapkaaahar.in",
      title: language === "hi" ? "केंद्रीय संचालन प्रबंधक" : "Operations Manager & Admin",
      org: language === "hi" ? "केंद्रीय परिचालन केंद्र" : "Central Kitchen Operations",
      desc: language === "hi" ? "शहर-व्यापी बेड़ा मानचित्र, मिलान इंजन, लाइव बैच रजिस्ट्री एवं सीएसआर ऑडिट" : "City-wide fleet map, matching engine, live batch registry & CSR audit",
    },
    {
      role: "DONOR",
      name: "Vikramaditya Singhania",
      email: "banquet@crystalgrand.in",
      title: language === "hi" ? "भोजन विक्रेता / पार्टी आयोजक" : "Food Seller / Party Organizer",
      org: language === "hi" ? "ग्रैंड क्रिस्टल बैंक्वेट एवं कन्वेंशन" : "Grand Crystal Banquet & Convention",
      desc: language === "hi" ? "अतिरिक्त भोजन रिपोर्ट, एआई एमएल उपस्थिति पूर्वानुमान, इवेंट कैम्ब्रोस एवं सेंसर" : "Report surplus, AI ML attendance forecast, event cambros & sensors",
    },
    {
      role: "RECEIVER",
      name: "Dr. Sunita Deshmukh",
      email: "sunita@aaharmitra.org",
      title: language === "hi" ? "सत्यापित एनजीओ प्राप्तकर्ता" : "Verified NGO Receiver",
      org: language === "hi" ? "आहार मित्र फाउंडेशन (एनजीओ ए)" : "Aahar Mitra Foundation (NGO A)",
      desc: language === "hi" ? "आश्रय भूख मांग दर्ज, 5-20 किमी क्षेत्र दावे एवं क्यूआर सत्यापन" : "Shelter hunger demand intake, 5-20km zone claims & QR verification",
    },
    {
      role: "VOLUNTEER",
      name: "Rahul Sharma",
      email: "rahul@aapkaaahar.in",
      title: language === "hi" ? "त्वरित कूरियर चालक" : "Rapid Courier Driver",
      org: language === "hi" ? "दक्षिण दिल्ली त्वरित खाद्य बचाव बेड़ा" : "South Delhi Rapid Food Rescue Fleet",
      desc: language === "hi" ? "5-चरणीय सत्यापित मार्ग नेविगेशन एवं दोहरा क्यूआर ऑप्टिकल हैंडओवर स्कैनर" : "5-step verified route navigation & dual QR optical handover scanner",
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs font-sans animate-fadeIn">
      <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[88vh] flex flex-col p-4 sm:p-6 shadow-2xl animate-scaleUp overflow-hidden">
        {/* Header - Clean Apple-style without decorative icon boxes */}
        <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-3 flex-shrink-0">
          <div>
            <h3 className="text-base font-semibold text-[var(--aa-ink)]">
              {t.accountModalTitle}
            </h3>
            <p className="text-xs text-[var(--aa-muted)] mt-0.5">
              {language === "hi" ? "डैशबोर्ड भूमिका बदलें अथवा सत्र से लॉगआउट करें" : "Switch dashboard role or sign out of session"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[var(--aa-muted)] hover:text-[var(--text-secondary)] dark:hover:text-neutral-200 hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="overflow-y-auto flex-1 pr-1 space-y-3 my-2.5">
          {/* Current Active Account Card */}
          {currentUser && (
            <div className="p-3 sm:p-3.5 bg-[var(--aa-panel)]/80 dark:bg-[#0a0a0a]/60 rounded-xl sm:rounded-2xl border border-[var(--aa-line)] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] sm:text-xs text-[var(--aa-muted)] font-medium">
                  {language === "hi" ? "वर्तमान में लॉग इन खाता" : "Signed in as"}
                </span>
                <span className="flex items-center space-x-1.5 text-[11px] sm:text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>{language === "hi" ? "सक्रिय सत्र" : "Active session"}</span>
                </span>
              </div>
              <div className="text-sm sm:text-base font-semibold text-[var(--aa-ink)]">
                {currentUser.name}
              </div>
              <div className="text-[11px] sm:text-xs text-[var(--aa-muted)]">
                {currentUser.email}
              </div>
              <div className="text-[11px] sm:text-xs font-medium text-[var(--text-secondary)] pt-0.5">
                {currentUser.role} • {currentUser.organization || "Apna Aahar Network"}
              </div>
            </div>
          )}

          {/* Persona Options */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[var(--text-secondary)] block">
              {language === "hi" ? "डैशबोर्ड पोर्टल चुनें:" : "Switch dashboard role:"}
            </span>

            <div className="space-y-1.5 sm:space-y-2">
              {accounts.map((acc) => {
                const isActive = currentUser?.role === acc.role;
                return (
                  <button
                    key={acc.role}
                    onClick={() => {
                      const switchFn = onSwitchAccount || onSelectUser;
                      if (switchFn) {
                        switchFn(acc);
                      }
                      onClose();
                    }}
                    className={`w-full p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border text-left flex items-center justify-between gap-2.5 sm:gap-3 transition-all ${ isActive ? "border-neutral-900 dark:border-white bg-[var(--aa-panel)]/90 shadow-xs" : "border-[var(--aa-line)] bg-[var(--aa-panel)]/60 dark:bg-[#0a0a0a]/40 hover:bg-[var(--aa-panel)]/80 dark:hover:bg-neutral-800/60 hover:border-neutral-300 dark:hover:border-neutral-700" }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold text-[var(--aa-ink)] truncate">
                        {acc.title}
                      </div>
                      <div className="text-[11px] sm:text-xs text-[var(--aa-muted)] truncate mt-0.5">
                        {acc.org} • {acc.email}
                      </div>
                      <div className="text-[11px] text-[var(--aa-muted)] truncate mt-0.5">
                        {acc.desc}
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex-shrink-0 transition-all ${ isActive ? "bg-[var(--accent-electric)] text-white font-semibold shadow-none" : "border border-[var(--aa-line)] text-[var(--text-secondary)] hover:text-[var(--aa-ink)] dark:hover:text-white hover:border-neutral-300" }`}
                    >
                      {isActive ? (language === "hi" ? "सक्रिय" : "Active") : (language === "hi" ? "चुनें" : "Switch")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Actions - flex-shrink-0 */}
        <div className="pt-3 border-t border-[var(--aa-line)] flex items-center justify-between gap-3 flex-shrink-0">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--aa-ink)] dark:hover:text-neutral-100 transition-colors cursor-pointer"
          >
            {language === "hi" ? "रद्द करें" : "Cancel"}
          </button>

          <button
            onClick={() => {
              onClose();
              if (onLogout) {
                onLogout();
              }
            }}
            className="ui-btn ui-btn-primary ui-btn-sm"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{language === "hi" ? "लॉगआउट" : "Sign out"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
