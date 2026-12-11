"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  Command,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  X,
  Radio,
  Layers,
} from "lucide-react";
import { Language, useLanguage } from "../lib/i18n";
import { sendChatMessage } from "../lib/api";

interface VoiceAssistantModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  onNavigateTab?: (tab: string) => void;
  language?: Language;
  embeddedMode?: boolean;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen = true,
  onClose,
  onNavigateTab,
  language: propLanguage,
  embeddedMode = false,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const hi = language === "hi";

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [aiResponse, setAiResponse] = useState(
    hi
      ? "नमस्ते! मैं आपका आहार वॉयस असिस्टेंट हूँ। आप बोलकर भोजन अधिशेष दर्ज कर सकते हैं, तापमान पूछ सकते हैं या कोई भी पेज खोल सकते हैं।"
      : "Namaste! I am your Aapka Aahar Voice Assistant. Speak naturally to report surplus, check thermal safety, or jump directly to any operational portal."
  );
  const [voiceHistory, setVoiceHistory] = useState<Array<{ sender: "user" | "ai"; text: string; time: string }>>([
    {
      sender: "ai",
      text: hi
        ? "वॉयस कमांड तैयार है। बोलने के लिए नीचे माइक्रोफ़ोन पर टैप करें।"
        : "Voice system active. Tap the microphone below or say 'Overview', 'Batches', 'Report food' or 'Check safety'.",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const recognitionRef = useRef<any>(null);

  // Text-To-Speech
  const speakText = useCallback(
    (text: string) => {
      if (isMuted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/[*#`_]/g, ""));
        utterance.lang = hi ? "hi-IN" : "en-IN";
        utterance.rate = 1.0;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch (e) {
        console.warn("SpeechSynthesis error:", e);
        setIsSpeaking(false);
      }
    },
    [isMuted, hi]
  );

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = hi ? "hi-IN" : "en-IN";

        recognition.onresult = (event: any) => {
          const spoken = event.results[0][0].transcript;
          setTranscript(spoken);
          setIsListening(false);
          handleVoiceCommand(spoken);
        };

        recognition.onerror = (e: any) => {
          console.warn("Speech recognition error:", e);
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      }
    }
  }, [hi]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert(
        hi
          ? "इस ब्राउज़र में वॉयस पहचान उपलब्ध नहीं है। कृपया Google Chrome या Microsoft Edge का उपयोग करें।"
          : "Speech recognition not supported in this browser. Please use Chrome or Edge."
      );
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        recognitionRef.current.lang = hi ? "hi-IN" : "en-IN";
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn("Could not start recognition:", err);
        setIsListening(false);
      }
    }
  };

  // Voice command processor
  const handleVoiceCommand = async (command: string) => {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setVoiceHistory((prev) => [{ sender: "user", text: command, time }, ...prev]);

    const lower = command.toLowerCase();

    // 1. Navigation Commands
    if (lower.includes("overview") || lower.includes("अवलोकन") || lower.includes("dashboard") || lower.includes("डैशबोर्ड")) {
      const resp = hi ? "मुख्य ऑपरेशंस कमांड अवलोकन खोला जा रहा है।" : "Navigating to Operations Command Overview.";
      respond(resp);
      if (onNavigateTab) onNavigateTab("overview");
      return;
    }

    if (lower.includes("batch") || lower.includes("बैच") || lower.includes("list")) {
      const resp = hi ? "लाइव फूड बैच रजिस्ट्री खोली जा रही है।" : "Opening Live Food Batches Registry.";
      respond(resp);
      if (onNavigateTab) onNavigateTab("batches");
      return;
    }

    if (lower.includes("report") || lower.includes("दर्ज") || lower.includes("surplus") || lower.includes("अधिशेष")) {
      const resp = hi ? "अधिशेष भोजन रिपोर्टिंग पोर्टल खोला जा रहा है।" : "Opening Food Surplus Reporting form.";
      respond(resp);
      if (onNavigateTab) onNavigateTab("report");
      return;
    }

    if (lower.includes("matching") || lower.includes("मिलान") || lower.includes("ngo") || lower.includes("shelter")) {
      const resp = hi ? "7-फैक्टर स्मार्ट शेल्टर मैचिंग इंजन खोला जा रहा है।" : "Opening 7-Factor Smart Shelter Matching Engine.";
      respond(resp);
      if (onNavigateTab) onNavigateTab("matching");
      return;
    }

    if (lower.includes("dispatch") || lower.includes("कूरियर") || lower.includes("courier") || lower.includes("track")) {
      const resp = hi ? "रीयल-टाइम कूरियर प्रेषण ट्रैकर खोला जा रहा है।" : "Opening Real-Time Courier Dispatch Tracker.";
      respond(resp);
      if (onNavigateTab) onNavigateTab("dispatch");
      return;
    }

    if (lower.includes("ivr") || lower.includes("phone") || lower.includes("call") || lower.includes("फ़ोन")) {
      const resp = hi ? "आईवीआर स्वचालित टेलीफोनी नियंत्रण खोला जा रहा है।" : "Opening IVR Automated Voice Call Dispatcher.";
      respond(resp);
      if (onNavigateTab) onNavigateTab("ivr");
      return;
    }

    if (lower.includes("temperature") || lower.includes("temp") || lower.includes("safety") || lower.includes("सुरक्षा") || lower.includes("तापमान") || lower.includes("fssai")) {
      const resp = hi
        ? "एफएसएसएआई नियमों के अनुसार: गर्म भोजन 65 डिग्री सेल्सियस से ऊपर और ठंडा भोजन 4 डिग्री सेल्सियस से नीचे सुरक्षित है। 5 से 60 डिग्री का क्षेत्र बैक्टीरिया डेंजर जोन है।"
        : "According to FSSAI guidelines: Hot-holding safe zone is above 65°C, cold-holding is below 4°C. The bacterial danger zone is 5°C to 60°C.";
      respond(resp);
      return;
    }

    if (lower.includes("iot") || lower.includes("sensor") || lower.includes("सेंसर")) {
      const resp = hi ? "आईओटी हार्डवेयर टेलीमेट्री स्टेशन खोला जा रहा है।" : "Opening IoT Hardware Telemetry Station.";
      respond(resp);
      if (onNavigateTab) onNavigateTab("monitoring");
      return;
    }

    // 2. Query fallback via backend chat API
    try {
      const res = await sendChatMessage(command, "AA-2026-00081");
      respond(res.reply || (hi ? "आदेश समझ लिया गया।" : "Command acknowledged."));
    } catch {
      respond(
        hi
          ? "माफ़ कीजिए, वॉयस सर्वर से उत्तर प्राप्त नहीं हुआ। कृपया पुनः बोलें।"
          : "Voice operations engine acknowledged your speech. How else may I assist you?"
      );
    }
  };

  const respond = (text: string) => {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setAiResponse(text);
    setVoiceHistory((prev) => [{ sender: "ai", text, time }, ...prev]);
    speakText(text);
  };

  if (!isOpen && !embeddedMode) return null;

  const content = (
    <div className="w-full max-w-2xl mx-auto bg-[var(--aa-workspace)] border border-[var(--aa-line)] rounded-[24px] p-4 sm:p-6 lg:p-8 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-100 text-[var(--aa-pink)] flex items-center justify-center">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--aa-ink)] flex items-center gap-2">
              <span>{hi ? "एआई वॉयस असिस्टेंस" : "AI Voice Assistance"}</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--aa-pink-soft)] text-[var(--aa-pink)] border border-[#F9DCE3]">
                SPEECH-TO-ACTION
              </span>
            </h2>
            <p className="text-xs text-[var(--aa-ink-muted)] mt-0.5">
              {hi
                ? "हाथों से मुक्त वॉयस कमांड्स — बोलकर भोजन अधिशेष दर्ज करें, प्रेषण ट्रैक करें या तापमान सुरक्षा जांचें।"
                : "Hands-free voice assistant — speak to report surplus, check safe holding temps, or navigate anywhere."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!isMuted && typeof window !== "undefined" && "speechSynthesis" in window) {
                window.speechSynthesis.cancel();
              }
              setIsMuted(!isMuted);
            }}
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

      {/* Center Soundwave Visualizer & Active State */}
      <div className="p-6 rounded-2xl bg-gradient-to-b from-[var(--aa-surface)] to-[var(--aa-workspace)] border border-[var(--aa-line)] flex flex-col items-center justify-center text-center space-y-4">
        {/* Animated Soundwave Bars */}
        <div className="h-16 flex items-center justify-center gap-1.5 px-4">
          {[24, 40, 16, 52, 32, 60, 44, 20, 48, 28, 56, 36, 18, 44, 30].map((h, i) => (
            <div
              key={i}
              className={`w-1.5 rounded-full transition-all duration-150 ${
                isListening
                  ? "bg-[var(--aa-pink)] animate-pulse"
                  : isSpeaking
                  ? "bg-emerald-500 animate-pulse"
                  : "bg-slate-300 dark:bg-slate-700"
              }`}
              style={{
                height: isListening || isSpeaking ? `${Math.max(12, (h * (i % 3 + 1)) % 64)}px` : "10px",
                animationDelay: `${i * 60}ms`,
              }}
            />
          ))}
        </div>

        {/* Current Status Badge */}
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isListening
                ? "bg-rose-500 animate-ping"
                : isSpeaking
                ? "bg-emerald-500 animate-ping"
                : "bg-slate-400"
            }`}
          />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--aa-ink-muted)] font-mono">
            {isListening
              ? hi
                ? "सुन रहा है... बोलिए"
                : "Listening... Speak now"
              : isSpeaking
              ? hi
                ? "उत्तर दे रहा है..."
                : "Speaking response..."
              : hi
                ? "माइक्रोफ़ोन तैयार है"
                : "Microphone Ready"}
          </span>
        </div>

        {/* Dynamic Speech / AI Output Display */}
        <div className="w-full max-w-lg p-4 rounded-xl bg-[var(--aa-workspace)] border border-[var(--aa-line)] shadow-xs">
          <p className="text-sm font-medium text-[var(--aa-ink)] leading-relaxed">
            &ldquo;{aiResponse}&rdquo;
          </p>
          {transcript && (
            <div className="mt-2 pt-2 border-t border-[var(--aa-line)] text-xs text-[var(--aa-ink-muted)] flex items-center justify-center gap-1">
              <span className="font-semibold">{hi ? "सुना गया:" : "Heard:"}</span>
              <span>&ldquo;{transcript}&rdquo;</span>
            </div>
          )}
        </div>

        {/* Big Microphone Push Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={toggleListening}
            className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 transform hover:scale-105 active:scale-95 cursor-pointer ${
              isListening
                ? "bg-rose-600 text-white shadow-rose-500/30 animate-pulse ring-8 ring-rose-500/20"
                : "bg-[var(--aa-pink)] text-white shadow-[var(--aa-pink)]/30 hover:opacity-95"
            }`}
            title={isListening ? "Stop listening" : "Tap to speak"}
          >
            {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
          </button>
        </div>
      </div>

      {/* Suggested Spoken Phrases */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[var(--aa-ink-muted)] flex items-center gap-1.5 uppercase tracking-wide">
          <Sparkles className="w-3.5 h-3.5 text-[var(--aa-pink)]" />
          <span>{hi ? "सुझाए गए वॉयस कमांड्स" : "Suggested Voice Commands (Click to Test)"}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {[
            {
              cmd: hi ? "अवलोकन डैशबोर्ड दिखाओ" : "Show Overview Dashboard",
              desc: hi ? "लाइव मैप और बैच अवलोकन पर जाएं" : "Navigates to main operations overview",
            },
            {
              cmd: hi ? "लाइव बैच सूची खोलो" : "Open Live Batches",
              desc: hi ? "सभी अधिशेष बैच देखें" : "Lists all active surplus batches",
            },
            {
              cmd: hi ? "आईवीआर फोन कॉल डायल करो" : "Trigger IVR Phone Call",
              desc: hi ? "स्वचालित टेलीफोनी डायलर खोलें" : "Launches automated IVR phone dispatcher",
            },
            {
              cmd: hi ? "एफएसएसएआई तापमान सुरक्षा क्या है?" : "What is FSSAI holding temperature?",
              desc: hi ? "खाद्य सुरक्षा सुरक्षित क्षेत्र बताएं" : "Speaks safe hot & cold food zones",
            },
          ].map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleVoiceCommand(item.cmd)}
              className="p-2.5 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-surface)] hover:bg-[var(--aa-hover)] text-left flex items-center justify-between group transition-colors"
            >
              <div>
                <div className="font-semibold text-[var(--aa-ink)]">&ldquo;{item.cmd}&rdquo;</div>
                <div className="text-[11px] text-[var(--aa-ink-muted)]">{item.desc}</div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--aa-ink-muted)] group-hover:text-[var(--aa-pink)] group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Recent Voice Conversation Stream */}
      {voiceHistory.length > 0 && (
        <div className="space-y-2 border-t border-[var(--aa-line)] pt-3">
          <div className="flex items-center justify-between text-xs text-[var(--aa-ink-muted)]">
            <span className="font-semibold">{hi ? "संवाद इतिहास" : "Recent Voice Dialogue"}</span>
            <button
              type="button"
              onClick={() => setVoiceHistory([])}
              className="hover:text-[var(--aa-ink)] flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{hi ? "साफ करें" : "Clear"}</span>
            </button>
          </div>

          <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1 text-xs">
            {voiceHistory.map((item, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-lg text-xs flex items-start gap-2 ${
                  item.sender === "user"
                    ? "bg-slate-100 dark:bg-slate-800 text-[var(--aa-ink)] ml-4"
                    : "bg-[var(--aa-pink-soft)] text-[var(--aa-ink)] mr-4 border border-[#F9DCE3]"
                }`}
              >
                <span className="font-bold shrink-0">{item.sender === "user" ? (hi ? "आप:" : "You:") : "AaharBot:"}</span>
                <span className="flex-1">{item.text}</span>
                <span className="text-[10px] text-[var(--aa-ink-muted)] shrink-0">{item.time}</span>
              </div>
            ))}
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
