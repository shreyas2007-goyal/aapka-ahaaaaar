"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Phone,
  PhoneCall,
  PhoneOff,
  Volume2,
  VolumeX,
  Radio,
  CheckCircle2,
  Clock,
  Building2,
  RotateCcw,
  AlertCircle,
  X,
} from "lucide-react";
import { triggerNgoVoiceCall, fetchIvrCalls, simulateIvrCall } from "../lib/api";
import { Language, useLanguage } from "../lib/i18n";

interface IVRDispatchModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  embeddedMode?: boolean;
  language?: Language;
  onDispatchConfirmed?: (batchId: string) => void;
}

export const IVRDispatchModal: React.FC<IVRDispatchModalProps> = ({
  isOpen = true,
  onClose,
  embeddedMode = false,
  language: propLanguage,
  onDispatchConfirmed,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const hi = language === "hi";

  const [callState, setCallState] = useState<
    "IDLE" | "DIALING" | "RINGING" | "CONNECTED" | "ACCEPTED" | "DEFERRED" | "ENDED"
  >("IDLE");
  const [targetNgo, setTargetNgo] = useState("Aasra Anathalaya & Vridh Ashram");
  const [phoneNumber, setPhoneNumber] = useState("+91 98710 24000");
  const [ringTier, setRingTier] = useState(1);
  const [surplusMeals, setSurplusMeals] = useState(80);
  const [venueName, setVenueName] = useState("Grand Crystal Banquet, Haldwani");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [callLogs, setCallLogs] = useState<Array<{ time: string; text: string; type: "info" | "success" | "warning" }>>([]);

  const [mode, setMode] = useState<'outbound' | 'inbound'>('inbound');
  const [inboundCalls, setInboundCalls] = useState<any[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  
  const [simPhone, setSimPhone] = useState("+91 98765 43210");
  const [simLocation, setSimLocation] = useState("");
  const [simFood, setSimFood] = useState("");
  const [simMeals, setSimMeals] = useState(50);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const speakVoice = (text: string) => {
    if (isMuted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = hi ? "hi-IN" : "en-IN";
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("SpeechSynthesis error:", e);
    }
  };

  useEffect(() => {
    if (callState === "CONNECTED") {
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callState]);

  const loadInboundCalls = async () => {
    try {
      const data = await fetchIvrCalls(20);
      setInboundCalls(data);
    } catch (e) {
      console.error("Failed to load inbound calls", e);
    }
  };

  const handleSimulateCall = async () => {
    if (!simLocation || !simFood) return;
    setIsSimulating(true);
    try {
      const res = await simulateIvrCall({
        caller_phone: simPhone || "+91 98765 43210",
        location: simLocation,
        food_description: simFood,
        estimated_meals: simMeals,
        language: hi ? "hi" : "en",
      });
      await loadInboundCalls();

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("ivrSurplusReported", {
            detail: {
              location: simLocation,
              food: simFood,
              meals: simMeals,
              batchId: res?.batch_id || `AA-${new Date().getFullYear()}-IVR01`,
              time: new Date().toLocaleTimeString(),
            },
          })
        );
      }

      setSimLocation('');
      setSimFood('');
      setSimMeals(50);
    } catch (e) {
      console.error("Failed to simulate call", e);
    } finally {
      setIsSimulating(false);
    }
  };

  useEffect(() => {
    if (mode === 'inbound') {
      loadInboundCalls();
    }
  }, [mode]);

  const addLog = (text: string, type: "info" | "success" | "warning" = "info") => {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setCallLogs((prev) => [{ time, text, type }, ...prev]);
  };

  const handleStartCall = async () => {
    setCallState("DIALING");
    setCallDuration(0);
    setSelectedKey(null);
    addLog(hi ? `कॉल शुरू की गई: ${phoneNumber} (${targetNgo})` : `Initiating IVR outbound call to ${phoneNumber} (${targetNgo})`, "info");

    setTimeout(() => {
      setCallState("RINGING");
      addLog(hi ? "फ़ोन बज रहा है..." : "Ringing...", "info");

      setTimeout(() => {
        setCallState("CONNECTED");
        const prompt = hi
          ? `नमस्ते! यह आपका आहार स्वचालित बचाव नियंत्रण है। ग्रांड क्रिस्टल बैंक्वेट से ${surplusMeals} भोजन उपलब्ध हैं। भोजन स्वीकार करने के लिए 1 दबाएं। रिंग 2 को पास करने के लिए 2 दबाएं।`
          : `Namaste! This is Aapka Aahar automated dispatch. ${surplusMeals} meals of fresh surplus food are available from ${venueName}. Press 1 to claim meals. Press 2 to defer to Ring 2. Press 9 for courier assistance.`;
        addLog(hi ? "कॉल कनेक्टेड। आईवीआर स्क्रिप्ट सक्रिय।" : "Call connected. IVR prompt active.", "info");
        speakVoice(prompt);
      }, 2000);
    }, 1500);

    try {
      await triggerNgoVoiceCall({
        phone_number: phoneNumber,
        ngo_name: targetNgo,
        venue_name: venueName,
        ring_tier: ringTier,
        surplus_meals: surplusMeals,
        language: hi ? "hi" : "en",
      });
    } catch (e) {
      console.warn("Backend trigger-voice-call non-blocking notice:", e);
    }
  };

  const handleDtmfInput = (digit: string) => {
    if (callState !== "CONNECTED") return;
    setSelectedKey(digit);

    if (digit === "1") {
      setCallState("ACCEPTED");
      const confirmText = hi
        ? "धन्यवाद! आपका दावा दर्ज हो गया है। निकटतम कूरियर को प्रेषण असाइन कर दिया गया है।"
        : "Thank you! Meals confirmed. Nearest EV courier has been dispatched with thermal Cambro containers.";
      addLog(hi ? "डीटीएमएफ 1 प्राप्त: भोजन सफलतापूर्वक स्वीकार किया गया!" : "DTMF 1 received: Meals accepted by shelter!", "success");
      speakVoice(confirmText);
      if (onDispatchConfirmed) onDispatchConfirmed("AA-2026-00081");
    } else if (digit === "2") {
      setCallState("DEFERRED");
      const deferText = hi
        ? "नोट किया गया। अधिशेष स्वचालित रूप से रिंग 2 आश्रयों को अग्रेषित किया जा रहा है।"
        : "Noted. Surplus automatically cascaded to Ring 2 (5-10 km radius).";
      addLog(hi ? "डीटीएमएफ 2 प्राप्त: अनुरोध रिंग 2 को भेजा गया।" : "DTMF 2 received: Cascading to Ring 2 shelters.", "warning");
      speakVoice(deferText);
    } else if (digit === "9") {
      const agentText = hi ? "कृपया प्रतीक्षा करें, संचालन अधिकारी से जोड़ा जा रहा है।" : "Connecting to central operations officer.";
      addLog(hi ? "डीटीएमएफ 9 प्राप्त: ऑपरेटर सहायता अनुरोध।" : "DTMF 9 received: Operator assistance requested.", "info");
      speakVoice(agentText);
    }
  };

  const handleEndCall = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setCallState("ENDED");
    addLog(hi ? "कॉल समाप्त।" : "Call terminated.", "info");
    setTimeout(() => {
      setCallState("IDLE");
    }, 1200);
  };

  if (!isOpen && !embeddedMode) return null;

  const content = (
    <div className="w-full max-w-4xl mx-auto bg-[var(--aa-workspace)] border border-[var(--aa-line)] rounded-[24px] p-4 sm:p-6 lg:p-8 shadow-md space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <PhoneCall className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--aa-ink)] flex items-center gap-2">
              <span>{hi ? "आईवीआर स्वचालित वॉयस प्रेषण" : "IVR Automated Voice Dispatch"}</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                TELCO PIPELINE READY
              </span>
            </h2>
            <p className="text-xs text-[var(--aa-ink-muted)] mt-0.5">
              {hi
                ? "दूरदराज के एनजीओ और आश्रयों को स्वचालित फोन कॉल द्वारा तुरंत अधिशेष भोजन आवंटित करें (बिना स्मार्टफोन / इंटरनेट की आवश्यकता)।"
                : "Instantly alert feature phones & shelter directors via automated interactive voice response without needing internet."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className={`p-2 rounded-xl border transition-colors ${
              isMuted
                ? "bg-rose-50 border-rose-200 text-rose-600"
                : "bg-[var(--aa-surface)] border-[var(--aa-line)] text-[var(--aa-ink)]"
            }`}
            title={isMuted ? "Unmute Voice" : "Mute Voice"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {!embeddedMode && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-[var(--aa-line)] hover:bg-[var(--aa-hover)] text-[var(--aa-ink-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-[var(--aa-line)] pb-4">
        <button
          onClick={() => setMode('inbound')}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
            mode === 'inbound'
              ? 'bg-[var(--aa-pink)] text-white'
              : 'bg-[var(--aa-workspace)] border border-[var(--aa-line)] text-[var(--aa-ink)]'
          }`}
        >
          📞 {hi ? "इनबाउंड रिपोर्ट" : "Inbound Reports"}
        </button>
        <button
          onClick={() => setMode('outbound')}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
            mode === 'outbound'
              ? 'bg-[var(--aa-pink)] text-white'
              : 'bg-[var(--aa-workspace)] border border-[var(--aa-line)] text-[var(--aa-ink)]'
          }`}
        >
          📲 {hi ? "आउटबाउंड प्रेषण" : "Outbound Dispatch"}
        </button>
      </div>

      {mode === 'outbound' ? (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Telecom Mobile Simulator */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="w-full max-w-[320px] bg-slate-900 text-white rounded-[32px] p-5 shadow-2xl border-4 border-slate-700 relative overflow-hidden flex flex-col items-center justify-between min-h-[480px]">
            <div className="w-20 h-3 bg-slate-800 rounded-full mb-4" />

            <div className="w-full flex-1 flex flex-col items-center justify-center text-center space-y-3">
              {callState === "IDLE" && (
                <div className="space-y-2">
                  <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-emerald-400">
                    <Phone className="w-8 h-8" />
                  </div>
                  <div className="font-semibold text-sm text-slate-200">{targetNgo}</div>
                  <div className="text-xs font-mono text-slate-400">{phoneNumber}</div>
                  <div className="text-[11px] text-slate-500 pt-2">
                    {hi ? "कॉल प्रारंभ करने हेतु हरा बटन दबाएं" : "Ready for automated outbound trigger"}
                  </div>
                </div>
              )}

              {(callState === "DIALING" || callState === "RINGING") && (
                <div className="space-y-3 animate-pulse">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
                    <Radio className="w-8 h-8 animate-spin" />
                  </div>
                  <div className="font-semibold text-sm text-white">{targetNgo}</div>
                  <div className="text-xs text-emerald-400 font-mono">
                    {callState === "DIALING" ? (hi ? "डायल हो रहा है..." : "Dialing...") : (hi ? "घंटी बज रही है..." : "Ringing...")}
                  </div>
                </div>
              )}

              {callState === "CONNECTED" && (
                <div className="space-y-3 w-full">
                  <div className="flex items-center justify-center gap-2 text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-xs font-mono font-bold">
                      00:{callDuration.toString().padStart(2, "0")}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white">{targetNgo}</div>
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-[11px] text-slate-200 text-left leading-relaxed">
                    <span className="font-semibold text-amber-300 block mb-1">IVR Audio Prompt:</span>
                    &ldquo;{surplusMeals} meals ready at {venueName}. Press 1 to claim. Press 2 to defer.&rdquo;
                  </div>

                  {/* DTMF Keypad */}
                  <div className="grid grid-cols-3 gap-2 pt-2 w-full max-w-[240px] mx-auto">
                    {[
                      { key: "1", label: "Accept" },
                      { key: "2", label: "Pass" },
                      { key: "3", label: "Cold" },
                      { key: "4", label: "" },
                      { key: "5", label: "" },
                      { key: "6", label: "" },
                      { key: "7", label: "" },
                      { key: "8", label: "" },
                      { key: "9", label: "Agent" },
                      { key: "*", label: "" },
                      { key: "0", label: "" },
                      { key: "#", label: "" },
                    ].map((k) => (
                      <button
                        key={k.key}
                        type="button"
                        onClick={() => handleDtmfInput(k.key)}
                        className={`h-10 rounded-xl flex flex-col items-center justify-center text-xs font-bold transition-transform active:scale-90 ${
                          selectedKey === k.key
                            ? "bg-emerald-500 text-white"
                            : "bg-slate-800 text-slate-100 hover:bg-slate-700"
                        }`}
                      >
                        <span className="text-sm">{k.key}</span>
                        {k.label && <span className="text-[8px] text-slate-400">{k.label}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {callState === "ACCEPTED" && (
                <div className="space-y-2 py-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="font-bold text-emerald-400 text-sm">{hi ? "भोजन स्वीकार हुआ!" : "Meals Accepted!"}</div>
                  <div className="text-xs text-slate-300">
                    {hi ? "कूरियर को प्रेषण सूचना भेज दी गई है।" : "Courier runner notified for immediate pickup."}
                  </div>
                </div>
              )}

              {callState === "DEFERRED" && (
                <div className="space-y-2 py-4">
                  <div className="w-16 h-16 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center mx-auto">
                    <AlertCircle className="w-8 h-8" />
                  </div>
                  <div className="font-bold text-amber-400 text-sm">{hi ? "रिंग 2 को पास किया गया" : "Cascaded to Ring 2"}</div>
                  <div className="text-xs text-slate-300">
                    {hi ? "अगले आश्रय को कॉल किया जा रहा है।" : "Routing call to secondary radial shelter."}
                  </div>
                </div>
              )}

              {callState === "ENDED" && (
                <div className="text-xs text-slate-400">{hi ? "कॉल समाप्त" : "Call Disconnected"}</div>
              )}
            </div>

            <div className="w-full pt-4 flex items-center justify-center gap-3">
              {callState === "IDLE" ? (
                <button
                  type="button"
                  onClick={handleStartCall}
                  className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                  title="Call NGO (IVR)"
                >
                  <Phone className="w-6 h-6" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                  title="End Call"
                >
                  <PhoneOff className="w-6 h-6" />
                </button>
              )}
              <a
                href={`tel:${phoneNumber.replace(/\s+/g, "")}`}
                className="px-3.5 py-2 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-semibold text-white flex items-center gap-1.5"
                title="Open Phone Dialer"
              >
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                <span>{hi ? "फ़ोन से कॉल" : "Dial Phone"}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right: Outbound Configuration & Telephony Event Logs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--aa-surface)] border border-[var(--aa-line)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--aa-ink)] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--aa-pink)]" />
              <span>{hi ? "प्राप्तकर्ता एनजीओ संपर्क पैरामीटर" : "Target Shelter & Outbound Parameters"}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[var(--aa-ink-muted)] block mb-1 font-medium">{hi ? "लक्षित आश्रय (NGO)" : "Target Shelter / NGO"}</label>
                <input
                  type="text"
                  value={targetNgo}
                  onChange={(e) => setTargetNgo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-workspace)] text-[var(--aa-ink)]"
                />
              </div>

              <div>
                <label className="text-[var(--aa-ink-muted)] block mb-1 font-medium">{hi ? "फ़ोन नंबर" : "Phone Number (E.164)"}</label>
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-workspace)] font-mono text-[var(--aa-ink)]"
                />
              </div>

              <div>
                <label className="text-[var(--aa-ink-muted)] block mb-1 font-medium">{hi ? "अधिशेष भोजन (मात्रा)" : "Surplus Meals Quantity"}</label>
                <input
                  type="number"
                  value={surplusMeals}
                  onChange={(e) => setSurplusMeals(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-workspace)] text-[var(--aa-ink)] font-bold"
                />
              </div>

              <div>
                <label className="text-[var(--aa-ink-muted)] block mb-1 font-medium">{hi ? "स्रोत स्थल" : "Pickup Venue Source"}</label>
                <input
                  type="text"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-workspace)] text-[var(--aa-ink)]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <span className="text-xs text-[var(--aa-ink-muted)]">{hi ? "रिंग स्तर:" : "Geofence Tier:"}</span>
              {[1, 2, 3, 4].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setRingTier(tier)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    ringTier === tier
                      ? "bg-[var(--aa-pink)] text-white"
                      : "bg-[var(--aa-workspace)] border border-[var(--aa-line)] text-[var(--aa-ink)]"
                  }`}
                >
                  Ring {tier} ({tier === 1 ? "0-5km" : tier === 2 ? "5-10km" : tier === 3 ? "10-15km" : "15-20km"})
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--aa-surface)] border border-[var(--aa-line)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--aa-ink)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--aa-pink)]" />
                <span>{hi ? "आईवीआर कॉल ऑडिट लॉग" : "Live IVR Telephony Event Stream"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setCallLogs([])}
                className="text-[11px] text-[var(--aa-ink-muted)] hover:text-[var(--aa-ink)] flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{hi ? "लॉग साफ करें" : "Clear Logs"}</span>
              </button>
            </div>

            <div className="h-40 overflow-y-auto space-y-2 pr-1 font-mono text-xs">
              {callLogs.length === 0 ? (
                <div className="text-[var(--aa-ink-muted)] py-10 text-center italic font-sans text-xs">
                  {hi ? "कोई कॉल इवेंट दर्ज नहीं है। कॉल शुरू करने के लिए डायल करें।" : "No telephony events recorded. Press dial to begin."}
                </div>
              ) : (
                callLogs.map((log, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border text-[11px] flex items-start gap-2 ${
                      log.type === "success"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                        : log.type === "warning"
                        ? "bg-amber-50 border-amber-200 text-amber-900"
                        : "bg-[var(--aa-workspace)] border-[var(--aa-line)] text-[var(--aa-ink)]"
                    }`}
                  >
                    <span className="opacity-60 shrink-0">{log.time}</span>
                    <span className="font-sans font-medium leading-tight">{log.text}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-5">
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--aa-surface)] border border-[var(--aa-line)] space-y-4">
              <h3 className="text-sm font-bold text-[var(--aa-ink)] flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[var(--aa-pink)]" />
                <span>{hi ? "कॉल सिमुलेट करें" : "Simulate Call"}</span>
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[var(--aa-ink-muted)] block mb-1 font-medium">{hi ? "कॉलर फ़ोन नंबर" : "Caller Phone Number"}</label>
                  <input
                    type="tel"
                    value={simPhone}
                    onChange={(e) => setSimPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-workspace)] font-mono text-[var(--aa-ink)]"
                  />
                </div>
                <div>
                  <label className="text-[var(--aa-ink-muted)] block mb-1 font-medium">{hi ? "स्थान" : "Location"}</label>
                  <input
                    type="text"
                    value={simLocation}
                    onChange={(e) => setSimLocation(e.target.value)}
                    placeholder={hi ? "उदा. राजीव चौक" : "e.g. Connaught Place"}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-workspace)] text-[var(--aa-ink)]"
                  />
                </div>
                <div>
                  <label className="text-[var(--aa-ink-muted)] block mb-1 font-medium">{hi ? "भोजन विवरण" : "Food Description"}</label>
                  <input
                    type="text"
                    value={simFood}
                    onChange={(e) => setSimFood(e.target.value)}
                    placeholder={hi ? "उदा. 20 रोटियाँ, दाल" : "e.g. 50 Roti, Rice"}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-workspace)] text-[var(--aa-ink)]"
                  />
                </div>
                <div>
                  <label className="text-[var(--aa-ink-muted)] block mb-1 font-medium">{hi ? "भोजन मात्रा" : "Meals Quantity"}</label>
                  <input
                    type="number"
                    value={simMeals}
                    onChange={(e) => setSimMeals(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-workspace)] text-[var(--aa-ink)]"
                  />
                </div>
                <button
                  onClick={handleSimulateCall}
                  disabled={isSimulating}
                  className="w-full py-2 bg-[var(--aa-pink)] text-white rounded-lg font-bold hover:bg-opacity-90 disabled:opacity-50 transition"
                >
                  {isSimulating ? (hi ? "सिमुलेट कर रहा है..." : "Simulating...") : (hi ? "इनबाउंड कॉल सिमुलेट करें" : "Simulate Inbound Call")}
                </button>
              </div>
            </div>
          </div>
          <div className="lg:col-span-8">
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--aa-surface)] border border-[var(--aa-line)]">
              <h3 className="text-sm font-bold text-[var(--aa-ink)] flex items-center gap-2 mb-4">
                <Clock className="w-4 h-4 text-[var(--aa-pink)]" />
                <span>{hi ? "हालिया आईवीआर कॉल" : "Recent IVR Calls"}</span>
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--aa-line)] text-[var(--aa-ink-muted)]">
                      <th className="pb-2 font-medium">{hi ? "समय" : "Time"}</th>
                      <th className="pb-2 font-medium">{hi ? "फ़ोन" : "Phone"}</th>
                      <th className="pb-2 font-medium">{hi ? "स्थान" : "Location"}</th>
                      <th className="pb-2 font-medium">{hi ? "विवरण" : "Details"}</th>
                      <th className="pb-2 font-medium">{hi ? "भोजन" : "Meals"}</th>
                      <th className="pb-2 font-medium">{hi ? "बैच आईडी" : "Batch ID"}</th>
                      <th className="pb-2 font-medium">{hi ? "स्थिति" : "Status"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--aa-line)] text-[var(--aa-ink)]">
                    {inboundCalls.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[var(--aa-ink-muted)] italic">
                          {hi ? "कोई हालिया कॉल नहीं" : "No recent calls"}
                        </td>
                      </tr>
                    ) : (
                      inboundCalls.map((call, i) => (
                        <tr key={i} className="hover:bg-[var(--aa-workspace)] transition-colors">
                          <td className="py-3 pr-2 whitespace-nowrap">{new Date(call.created_at).toLocaleTimeString()}</td>
                          <td className="py-3 pr-2 whitespace-nowrap font-mono">{call.caller_phone}</td>
                          <td className="py-3 pr-2">{call.location}</td>
                          <td className="py-3 pr-2">{call.food_description}</td>
                          <td className="py-3 pr-2 font-bold">{call.estimated_meals}</td>
                          <td className="py-3 pr-2 font-mono text-[var(--aa-pink)]">{call.batch_id}</td>
                          <td className="py-3">
                            <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              {call.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (embeddedMode) return content;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fadeIn">
      {content}
    </div>
  );
};