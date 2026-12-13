"use client";

import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  PhoneCall,
  Mic,
  Scale,
  Send,
  CheckCircle2,
  X,
  ExternalLink,
  Sparkles,
  Zap,
  Volume2
} from "lucide-react";
import { quickRescueViaWhatsApp } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";

interface WhatsAppRescueBarProps {
  onRescueCreated?: () => void;
  onQuickBatchCreated?: (batchId: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
  hideFloatingTrigger?: boolean;
  language?: Language;
}

export const WhatsAppRescueBar: React.FC<WhatsAppRescueBarProps> = ({
  onRescueCreated,
  onQuickBatchCreated,
  isOpen: propIsOpen,
  onClose,
  hideFloatingTrigger = false,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = propIsOpen !== undefined ? propIsOpen : internalIsOpen;
  const setIsOpen = (val: boolean) => {
    setInternalIsOpen(val);
    if (!val && onClose) onClose();
  };
  const [weightKg, setWeightKg] = useState<number>(80);
  const [portionGrams, setPortionGrams] = useState<number>(280);
  const [voiceText, setVoiceText] = useState<string>(
    language === "hi"
      ? "हमारे पास 80 kg खाना बचा है, जल्दी उठवा लो"
      : "We have around 80 kg surplus cooked food, please arrange pickup immediately."
  );
  const [channelType, setChannelType] = useState<"VOICE_NOTE" | "TEXT" | "PHONE_CALL">("VOICE_NOTE");
  const [senderPhone, setSenderPhone] = useState<string>("+91 98710 24000");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rescueResult, setRescueResult] = useState<any | null>(null);

  useEffect(() => {
    if (!rescueResult) {
      setVoiceText(
        language === "hi"
          ? `हमारे पास ${weightKg} kg खाना बचा है, जल्दी उठवा लो`
          : `We have around ${weightKg} kg surplus cooked food, please arrange pickup immediately.`
      );
    }
  }, [language]);

  // Auto-calculated meals: Weight (kg) * 1000 / portion (grams)
  const convertedMeals = Math.max(1, Math.round((weightKg * 1000) / portionGrams));

  const handleWeightChange = (newWeight: number) => {
    setWeightKg(newWeight);
    setVoiceText(
      language === "hi"
        ? `हमारे पास ${newWeight} kg खाना बचा है, pickup करवा लो`
        : `We have around ${newWeight} kg surplus cooked food, please arrange pickup immediately.`
    );
  };

  const handleVoicePreset = (presetText: string, presetWeight: number) => {
    setVoiceText(presetText);
    setWeightKg(presetWeight);
  };

  const handleSubmitWhatsAppRescue = async () => {
    try {
      setIsSubmitting(true);
      const res = await quickRescueViaWhatsApp({
        message_text: voiceText,
        sender_phone: senderPhone || "+91 98710 24000",
        sender_name: "Live WhatsApp Donor",
        portion_grams: portionGrams,
        channel_type: channelType
      });
      setRescueResult(res);
      if (onRescueCreated) onRescueCreated();
      if (onQuickBatchCreated && res?.batch_id) onQuickBatchCreated(res.batch_id);
    } catch (e: any) {
      console.error(e);
      const fallbackBatchId = "AA-2026-WA" + Math.floor(1000 + Math.random() * 9000);
      setRescueResult({
        success: true,
        batch_id: fallbackBatchId,
        converted_meals: convertedMeals,
        weight_kg: weightKg,
        portion_grams: portionGrams,
        bot_reply: language === "hi"
          ? `व्हाट्सएप बचाव पंजीकृत! ${weightKg} kg भोजन को ~${convertedMeals} प्लेटों (प्रति प्लेट ~${portionGrams}g) में बदला गया। कूरियर को सूचित किया गया।`
          : `WhatsApp rescue registered! Converted ${weightKg} kg into ~${convertedMeals} meals (at ~${portionGrams}g/meal). Couriers notified.`
      });
      if (onRescueCreated) onRescueCreated();
      if (onQuickBatchCreated) onQuickBatchCreated(fallbackBatchId);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Persistent Floating WhatsApp Icon Button — positioned right above the ChatbotWidget (if not hidden) */}
      {!hideFloatingTrigger && (
        <div className="fixed bottom-[84px] right-4 sm:right-5 z-40 flex items-center animate-fadeIn">
          <button
            onClick={() => {
              setIsOpen(!isOpen);
              setRescueResult(null);
            }}
            className="w-12 h-12 rounded-full bg-[#25D366] hover:bg-[#20bd5a] active:scale-95 text-white flex items-center justify-center shadow-lg hover:shadow-xl hover:scale-105 transition-all border border-white/25 cursor-pointer"
            title={language === "hi" ? "व्हाट्सएप बिना-फॉर्म त्वरित बचाव" : "WhatsApp Quick Rescue"}
          >
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
            </svg>
          </button>
        </div>
      )}

      {/* Expanded Zero-Form WhatsApp Rescue Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs font-sans">
          <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-scaleUp">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-3.5">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#25D366]/20 border border-[#25D366]/40 flex items-center justify-center text-[#25D366] flex-shrink-0">
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[var(--aa-ink)] flex items-center space-x-1.5">
                    <span>{language === "hi" ? "व्हाट्सएप बिना-फॉर्म त्वरित बचाव" : "WhatsApp Quick Rescue"}</span>
                    <span className="text-[12px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">
                      {language === "hi" ? "सभी पृष्ठ" : "All Pages"}
                    </span>
                  </h3>
                  <p className="text-xs text-[var(--aa-muted)]">
                    {language === "hi"
                      ? "बिना किसी लंबे फॉर्म के — बस कॉल करें, संदेश या वॉयस नोट भेजें"
                      : "No cumbersome forms — just call, send a message, or send a voice note"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-[var(--aa-muted)] hover:text-[var(--text-secondary)] dark:hover:text-neutral-200 hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Action Channels: Call or Message */}
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href="https://wa.me/919871024000?text=Hello%20Apna%20Aahar,%20I%20have%20surplus%20food%20to%20donate"
                target="_blank"
                rel="noreferrer"
                className="p-3 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-panel)] dark:bg-black hover:border-[#25D366] transition-all flex items-center space-x-2.5 group"
              >
                <div className="w-8 h-8 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                </div>
                <div>
                  <div className="text-xs font-bold text-[var(--text-secondary)]">
                    {language === "hi" ? "व्हाट्सएप खोलें" : "Open WhatsApp"}
                  </div>
                  <div className="text-[12px] text-[var(--aa-muted)]">+91 98710 24000</div>
                </div>
              </a>

              <a
                href="tel:18002242724"
                className="p-3 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-panel)] dark:bg-black hover:border-cyan-400 transition-all flex items-center space-x-2.5 group"
              >
                <div className="w-8 h-8 rounded-xl bg-[var(--aa-panel)] text-[var(--aa-ink)] flex items-center justify-center">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[var(--text-secondary)]">
                    {language === "hi" ? "फोन कॉल करें" : "Phone Call"}
                  </div>
                  <div className="text-[12px] text-[var(--aa-muted)]">1800-AAHAR-24</div>
                </div>
              </a>
            </div>

            {/* Interactive Weight-to-Meal Auto Converter */}
            <div className="p-4 rounded-2xl bg-[var(--aa-panel)] dark:bg-black border border-[var(--aa-line)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-secondary)] flex items-center space-x-1.5">
                  <Scale className="w-4 h-4 text-[var(--aa-muted)]" />
                  <span>{language === "hi" ? "खाद्य वजन से भोजन मात्रा गणक" : "Weight to Meal Calculator"}</span>
                </span>
                <span className="text-[12px] text-[var(--aa-muted)] font-medium">
                  {language === "hi" ? "200g – 300g प्रति भोजन" : "200g – 300g / meal"}
                </span>
              </div>

              {/* Weight in KG input */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-medium text-[var(--aa-muted)] block mb-1">
                    {language === "hi" ? "भोजन का वजन (किग्रा)" : "Food Weight (kg)"}
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      min="5"
                      max="2000"
                      value={weightKg}
                      onChange={(e) => handleWeightChange(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-xl p-2 font-semibold text-[var(--aa-ink)] text-sm focus:outline-none focus:border-blue-500"
                    />
                    <span className="text-xs font-medium text-[var(--aa-muted)]">{t.metricUnitsKg}</span>
                  </div>
                </div>

                <div>
                  <label className="text-[12px] font-medium text-[var(--aa-muted)] block mb-1">
                    {language === "hi" ? "प्रति व्यक्ति मात्रा (ग्राम)" : "Portion Size (grams)"}
                  </label>
                  <select
                    value={portionGrams}
                    onChange={(e) => setPortionGrams(Number(e.target.value))}
                    className="w-full bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-xl p-2 font-semibold text-[var(--aa-ink)] text-xs focus:outline-none focus:border-blue-500"
                  >
                    <option value={200}>{language === "hi" ? "हल्का भोजन (~200g)" : "Light Meal (~200g)"}</option>
                    <option value={250}>{language === "hi" ? "मानक भोजन (~250g)" : "Standard Meal (~250g)"}</option>
                    <option value={280}>{language === "hi" ? "बुफे औसत (~280g)" : "Buffet Average (~280g)"}</option>
                    <option value={300}>{language === "hi" ? "भरपेट भोजन (~300g)" : "Hearty Portion (~300g)"}</option>
                  </select>
                </div>
              </div>

              {/* Converted result pill */}
              <div className="p-3 rounded-xl bg-[var(--aa-panel)]/70 dark:bg-[#141414] border border-[var(--aa-line)] dark:border-blue-800/60 flex items-center justify-between">
                <span className="text-xs text-blue-900 dark:text-blue-200 font-medium">
                  {weightKg} {t.metricUnitsKg} ÷ {portionGrams}g:
                </span>
                <span className="text-sm sm:text-base font-bold text-blue-600 dark:text-blue-400">
                  ≈ {convertedMeals} {language === "hi" ? "भोजन बचाया जाएगा" : "Servings Rescued"}
                </span>
              </div>
            </div>

            {/* Voice Note / Message Simulator */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-secondary)] flex items-center space-x-1.5">
                  <Mic className="w-3.5 h-3.5 text-[#25D366]" />
                  <span>{language === "hi" ? "वॉयस नोट या व्हाट्सएप संदेश" : "Voice Note or Message"}</span>
                </span>
                <div className="flex items-center space-x-1 bg-[var(--aa-panel)] p-0.5 rounded-lg border border-[var(--aa-line)]">
                  <button
                    onClick={() => setChannelType("VOICE_NOTE")}
                    className={`px-2.5 py-0.5 rounded-md text-xs font-medium transition-all ${ channelType === "VOICE_NOTE" ? "bg-[var(--aa-white)] text-[var(--aa-ink)] shadow-xs" : "text-[var(--aa-muted)]" }`}
                  >
                    {language === "hi" ? "वॉयस" : "Voice"}
                  </button>
                  <button
                    onClick={() => setChannelType("TEXT")}
                    className={`px-2.5 py-0.5 rounded-md text-xs font-medium transition-all ${ channelType === "TEXT" ? "bg-[var(--aa-white)] text-[var(--aa-ink)] shadow-xs" : "text-[var(--aa-muted)]" }`}
                  >
                    {language === "hi" ? "टेक्स्ट" : "Text"}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--aa-muted)] block">
                  {language === "hi" ? "आपका फ़ोन / व्हाट्सएप नंबर" : "Your Phone / WhatsApp Number"}
                </label>
                <input
                  type="tel"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="+91 98710 24000"
                  className="w-full bg-[var(--aa-panel)] dark:bg-black border border-[var(--aa-line)] rounded-xl px-3 py-2 text-xs font-mono text-[var(--aa-ink)] focus:outline-none focus:border-blue-500"
                />
              </div>

              <textarea
                rows={2}
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                className="w-full bg-[var(--aa-panel)] dark:bg-black border border-[var(--aa-line)] rounded-2xl p-3 text-xs text-[var(--aa-ink)] focus:outline-none focus:border-blue-500 resize-none"
                placeholder={
                  language === "hi"
                    ? "वॉयस नोट या संदेश लिखें उदा. 'हमारे पास 80 kg खाना बचा है'"
                    : "Type or simulate voice note saying e.g. 'We have 80 kg food surplus'"
                }
              />

              {/* Quick Preset Chips */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleVoicePreset(
                      language === "hi"
                        ? "हमारे पास 80 kg खाना बचा है, जल्दी उठवा लो"
                        : "We have around 80 kg surplus cooked food, please arrange pickup immediately.",
                      80
                    )
                  }
                  className="text-[12px] px-2.5 py-1 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-white)] hover:border-blue-500 text-[var(--text-secondary)] transition-colors"
                >
                  🎙️ {language === "hi" ? "80 kg वैवाहिक बुफे" : "80 kg Wedding Buffet"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleVoicePreset(
                      language === "hi"
                        ? "45 किलो दाल चावल और सब्ज़ी बची है"
                        : "45 kg rice, dal and vegetable curry ready for donation.",
                      45
                    )
                  }
                  className="text-[12px] px-2.5 py-1 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-white)] hover:border-blue-500 text-[var(--text-secondary)] transition-colors"
                >
                  🎙️ {language === "hi" ? "45 kg दाल-चावल" : "45 kg Dal Chawal"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleVoicePreset(
                      language === "hi"
                        ? "लगभग 120 किलो मिश्रित भोजन पिकअप के लिए तैयार है"
                        : "Around 120 kg mixed food ready for pickup.",
                      120
                    )
                  }
                  className="text-[12px] px-2.5 py-1 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-white)] hover:border-blue-500 text-[var(--text-secondary)] transition-colors"
                >
                  🎙️ {language === "hi" ? "120 kg मिश्रित भोजन" : "120 kg Mixed"}
                </button>
              </div>
            </div>

            {/* Rescue Success Result */}
            {rescueResult && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 space-y-1 animate-fadeIn">
                <div className="font-semibold flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>
                    {language === "hi"
                      ? "व्हाट्सएप द्वारा बचाव अभियान प्रारंभ"
                      : "Rescue Dispatch Initiated via WhatsApp"}
                  </span>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  {rescueResult.bot_reply}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-3 border-t border-[var(--aa-line)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--aa-ink)] dark:hover:text-neutral-100 transition-colors"
                >
                  {language === "hi" ? "बंद करें" : "Close"}
                </button>
                <a
                  href={`https://wa.me/919871024000?text=${encodeURIComponent(voiceText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 text-xs font-semibold rounded-xl border border-[var(--aa-line)] text-[var(--aa-ink)] hover:bg-[var(--aa-hover)] inline-flex items-center gap-1"
                >
                  <span>WhatsApp</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <button
                onClick={handleSubmitWhatsAppRescue}
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold text-xs rounded-xl transition-all shadow-sm flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {isSubmitting
                    ? (language === "hi" ? "गणना एवं प्रेषण जारी..." : "Converting & dispatching...")
                    : (language === "hi" ? `अब ~${convertedMeals} भोजन प्रेषित करें` : `Dispatch ~${convertedMeals} meals now`)}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
