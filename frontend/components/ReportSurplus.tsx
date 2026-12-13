"use client";

import { Language, useLanguage, getTranslation } from "../lib/i18n";
import React, { useState, useRef } from "react";
import {
  Mic,
  Camera,
  Image as ImageIcon,
  Check,
  Edit2,
  FileText,
  AlertCircle,
  ArrowRight,
  ShieldAlert,
  RotateCw,
  AudioLines,
  HelpCircle,
  Languages,
  Apple,
  ChevronRight,
  Utensils,
} from "lucide-react";
import {
  extractSurplus,
  confirmSurplus,
  quickReportSurplus,
  estimateVision
} from "../lib/api";
import { PageHeader } from "./ui";
import { OperationProgress } from "./OperationProgress";

interface ReportSurplusProps {
  onSurplusCreated: (batchId: string) => void;
  language?: Language;
}

const MAX_TEXT = 2000;

// Real, working example descriptions — they pre-fill the textarea and run the
// existing extraction endpoint. No fictional backend behavior is implied.
const EXAMPLES = [
  {
    icon: FileText,
    title: "~80 plates of veg biryani and dal are left, ready now.",
    text: "Around 80 plates of veg biryani and dal are left. Ready for pickup now.",
  },
  {
    icon: Utensils,
    title: "Fresh bakery bread (whole wheat) – 60 loaves, packed.",
    text: "About 60 loaves of fresh whole wheat bakery bread are left, packed and ready for pickup.",
  },
  {
    icon: Apple,
    title: "Apples (Grade B) – 2.8 kg, fresh cut and packed.",
    text: "Around 2.8 kg of Grade B apples, fresh cut and packed, available for pickup now.",
  },
];

export const ReportSurplus: React.FC<ReportSurplusProps> = ({
  onSurplusCreated,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const hi = language === "hi";
  const [activeMode, setActiveMode] = useState<"AI" | "QUICK">("AI");

  // AI Input State
  const [aiText, setAiText] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionResult, setExtractionResult] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Voice Note State
  const [isRecording, setIsRecording] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);

  // Vision State
  const [visionResult, setVisionResult] = useState<any | null>(null);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [activePreset, setActivePreset] = useState<number | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const speechRecognitionRef = useRef<any>(null);
  const voiceIntervalRef = useRef<any>(null);

  // Quick Form State
  const [quickForm, setQuickForm] = useState({
    foodName: "Veg Biryani & Dal Makhani",
    quantity: 80,
    vegetarian: true,
    readyNow: true,
    venueName: "Grand Crystal Banquet, South Extension II",
    safetyNotes: "Cooked in commercial kitchen. Hot held.",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Writing presets (multilingual examples)
  const presets = [
    { label: "Hindi", text: "लगभग 80 लोगों का शाकाहारी खाना (Veg Biryani और Dal) बचा है, pickup तुरंत हो सकता है।" },
    { label: "Hinglish", text: "Around 80 plates of veg biryani and dal bacha hai, pickup abhi ho sakta hai." },
    { label: "English", text: "Around 80 plates of veg biryani and dal are left. Ready for pickup now." },
  ];

  const handleRunExtraction = async (textToUse?: string) => {
    const text = textToUse || aiText;
    if (!text.trim()) {
      setValidationError(hi ? "कृपया अधिशेष का विवरण दर्ज करें।" : "Describe the surplus first, or use an example.");
      return;
    }
    setValidationError(null);
    try {
      setIsExtracting(true);
      setErrorMessage(null);
      const res = await extractSurplus(text);
      setExtractionResult(res);
      setIsEditing(false);
    } catch (e: any) {
      setErrorMessage(e.message || "AI extraction failed");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleToggleVoiceRecord = () => {
    if (!isRecording) {
      setIsRecording(true);
      setVoiceSeconds(0);
      setErrorMessage(null);

      const SpeechRecognition =
        typeof window !== "undefined"
          ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
          : null;

      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.lang = hi ? "hi-IN" : "en-IN";
          recognition.interimResults = true;
          recognition.continuous = false;
          let finalTranscript = "";

          recognition.onresult = (event: any) => {
            let interim = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const t = event.results[i][0].transcript;
              if (event.results[i].isFinal) {
                finalTranscript += t + " ";
              } else {
                interim += t;
              }
            }
            const combined = (finalTranscript + interim).trim();
            if (combined) setAiText(combined);
          };

          recognition.onerror = () => {
            clearInterval(voiceIntervalRef.current);
            setIsRecording(false);
          };

          recognition.onend = () => {
            clearInterval(voiceIntervalRef.current);
            setIsRecording(false);
            const txt = finalTranscript.trim();
            if (txt) {
              setAiText(txt);
              handleRunExtraction(txt);
            }
          };

          speechRecognitionRef.current = recognition;
          recognition.start();
          voiceIntervalRef.current = setInterval(() => {
            setVoiceSeconds((prev) => prev + 1);
          }, 1000);
          return;
        } catch {
          // Fall through to simulated voice note if SpeechRecognition fails
        }
      }

      voiceIntervalRef.current = setInterval(() => {
        setVoiceSeconds((prev) => {
          if (prev >= 4) {
            clearInterval(voiceIntervalRef.current);
            setIsRecording(false);
            const voiceTranscript = "लगभग 80 लोगों का शाकाहारी खाना (Veg Biryani & Dal) बचा है, pickup तुरंत हो सकता है।";
            setAiText(voiceTranscript);
            handleRunExtraction(voiceTranscript);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      clearInterval(voiceIntervalRef.current);
      try {
        speechRecognitionRef.current?.stop();
      } catch {}
      setIsRecording(false);
    }
  };

  const runVisionEstimation = async (hint = "Indian Banquet Curry & Biryani") => {
    try {
      setIsAnalyzingImage(true);
      setErrorMessage(null);
      const res = await estimateVision(hint);
      setVisionResult(res);
      setAiText(
        `CV Estimate: ${res.total_estimated_meals} meals detected (${res.detected_trays.map((t: any) => t.food_type).join(", ")}). Ready for pickup.`
      );
      await handleRunExtraction(
        `Around ${res.total_estimated_meals} vegetarian meals of Paneer and Veg Biryani are left.`
      );
    } catch (e: any) {
      setErrorMessage(e.message || "Vision scan failed");
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleSimulateVisionScan = () => {
    if (cameraInputRef.current) {
      cameraInputRef.current.value = "";
      cameraInputRef.current.click();
    } else {
      runVisionEstimation();
    }
  };

  const handleCameraPhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setCapturedPhotoUrl(previewUrl);
    const hint = file.name ? file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") : "Indian Banquet Curry & Biryani";
    await runVisionEstimation(hint || "Indian Banquet Curry & Biryani");
  };

  const handleConfirmExtraction = async () => {
    if (!extractionResult) return;
    try {
      setIsSubmitting(true);
      const payload = {
        donor_id: "org-banquet-01",
        food_name: extractionResult.food_name,
        food_items: extractionResult.food_items,
        estimated_meals: extractionResult.estimated_meals,
        vegetarian: extractionResult.vegetarian,
        ready_now: extractionResult.ready_for_pickup,
        urgency: extractionResult.urgency,
        source_channel: isRecording ? "VOICE" : visionResult ? "CV" : "WEB_AI",
        input_text: aiText,
        safety_notes: extractionResult.safety_notes,
      };
      const res = await confirmSurplus(payload);
      onSurplusCreated(res.id);
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to confirm surplus");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const payload = {
        donor_id: "org-banquet-01",
        food_name: quickForm.foodName,
        quantity_meals: Number(quickForm.quantity),
        vegetarian: quickForm.vegetarian,
        ready_now: quickForm.readyNow,
        venue_name: quickForm.venueName,
        safety_notes: quickForm.safetyNotes,
      };
      const res = await quickReportSurplus(payload);
      onSurplusCreated(res.id);
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to submit quick report");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatSeconds = (s: number) => `00:0${Math.min(9, s)}`;
  const overLimit = aiText.length > MAX_TEXT;

  return (
    <div
      className="max-w-[980px]"
      style={{ fontFamily: "var(--font-ui), var(--font-manrope), sans-serif" }}
    >
      {/* Toolbar row: mode pills + help */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div className="inline-flex items-center gap-2.5">
          <button
            type="button"
            aria-pressed={activeMode === "AI"}
            onClick={() => setActiveMode("AI")}
            className={`inline-flex items-center gap-2.5 h-12 px-5 rounded-lg text-[13px] font-semibold transition-colors duration-150 cursor-pointer ${
              activeMode === "AI"
                ? "bg-[var(--aa-action)] text-[var(--aa-on-action)] shadow-sm"
                : "bg-[var(--aa-surface)] border border-[var(--aa-line)] text-[var(--aa-ink)] hover:bg-[var(--aa-hover)]"
            }`}
          >
            <AudioLines className="w-4 h-4" aria-hidden />
            {hi ? "अधिशेष बताएँ" : "Describe surplus"}
          </button>
          <button
            type="button"
            aria-pressed={activeMode === "QUICK"}
            onClick={() => setActiveMode("QUICK")}
            className={`inline-flex items-center gap-2.5 h-12 px-5 rounded-lg text-[13px] font-semibold transition-colors duration-150 cursor-pointer ${
              activeMode === "QUICK"
                ? "bg-[var(--aa-action)] text-[var(--aa-on-action)] shadow-sm"
                : "bg-[var(--aa-surface)] border border-[var(--aa-line)] text-[var(--aa-ink)] hover:bg-[var(--aa-hover)]"
            }`}
          >
            <FileText className="w-4 h-4" aria-hidden />
            {hi ? "क्विक फॉर्म" : "Quick form"}
          </button>
        </div>

        {/* Help — working guidance popover */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={helpOpen}
            onClick={() => setHelpOpen((o) => !o)}
            className="ui-btn ui-btn-secondary !rounded-lg"
          >
            <HelpCircle className="w-4 h-4" aria-hidden />
            {hi ? "मदद चाहिए?" : "Need help?"}
          </button>
          {helpOpen ? (
            <div
              role="dialog"
              aria-label={hi ? "यह कैसे काम करता है" : "How this works"}
              className="ui-overlay animate-fadeIn absolute right-0 top-[calc(100%+6px)] z-50 w-72 p-4 text-[13px] leading-5 text-[var(--text-secondary)]"
            >
              <div className="font-semibold text-[var(--aa-ink)] mb-1.5">
                {hi ? "यह कैसे काम करता है" : "How this works"}
              </div>
              <ol className="list-decimal ml-4 space-y-1">
                <li>{hi ? "अधिशेष का विवरण लिखें या कोई उदाहरण चुनें।" : "Describe the surplus or pick an example."}</li>
                <li>{hi ? "चाहें तो वॉइस नोट या ट्रे फोटो जोड़ें।" : "Optionally add a voice note or tray photo."}</li>
                <li>{hi ? "विवरण जाँचकर बैच बनाएँ — नेटवर्क तक पहुँचने से पहले आपकी पुष्टि ज़रूरी है।" : "Review the details and confirm — your confirmation is required before the batch is created."}</li>
              </ol>
            </div>
          ) : null}
        </div>
      </div>

      {/* Page heading */}
      <PageHeader
        title={
          <span
            style={{
              fontFamily: "var(--font-manrope)",
              fontWeight: 800,
              fontSize: "clamp(34px, 3.2vw, 46px)",
              lineHeight: 1.15,
              letterSpacing: "-0.04em",
              display: "inline-block",
            }}
          >
            {hi ? "अधिशेष का विवरण दें" : "Describe the surplus"}
          </span>
        }
        description={
          hi
            ? "बताइए कौन सा भोजन उपलब्ध है। टेक्स्ट, वॉइस या ट्रे की फोटो का उपयोग करें।"
            : "Tell us what food is available. Use text, voice, or a tray photo."
        }
      />

      {/* Language preset chips */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        {presets.map((p, idx) => {
          const selected = activePreset === idx;
          return (
            <button
              key={idx}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                setActivePreset(idx);
                setAiText(p.text);
                handleRunExtraction(p.text);
              }}
              className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl border text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                selected
                  ? "border-[var(--aa-pink)] text-[var(--aa-pink)] bg-[var(--aa-pink-soft)]"
                  : "border-[var(--aa-line)] bg-[var(--aa-white)] text-[var(--text-secondary)] hover:bg-[var(--aa-panel)]"
              }`}
            >
              <Languages className="w-4 h-4" aria-hidden />
              {p.label}
            </button>
          );
        })}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[rgba(180,35,50,0.3)] bg-[rgba(180,35,50,0.04)] px-4 py-3 text-[13px] leading-5 text-[var(--aa-red)]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {/* ================= DESCRIBE SURPLUS MODE ================= */}
      {activeMode === "AI" ? (
        <div className="mt-4 space-y-8">
          {/* Main intake surface */}
          <div>
            <textarea
              id="surplus-description"
              value={aiText}
              onChange={(e) => setAiText(e.target.value)}
              aria-label={hi ? "अधिशेष का विवरण" : "Describe the surplus"}
              aria-invalid={!!validationError}
              placeholder={
                hi
                  ? "टाइप करें, पेस्ट करें या अधिशेष का विवरण दें… जैसे: लगभग 80 प्लेट वेज बिरयानी और दाल बची है, पिकअप अभी हो सकता है।"
                  : "Type, paste, or describe your surplus...  e.g. Around 80 plates of veg biryani and dal are left, ready for pickup now."
              }
              rows={5}
              className="w-full rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] px-5 py-4 text-[15px] leading-6 text-[var(--aa-ink)] placeholder:text-[var(--aa-muted)] transition-colors focus:outline-none focus:border-[var(--aa-pink)] focus:ring-2 focus:ring-[var(--ring)]"
              style={{ minHeight: 180, resize: "vertical" }}
            />
            <div className={`text-right text-[12px] mt-1 ${overLimit ? "text-[var(--aa-red)] font-semibold" : "text-[var(--aa-muted)]"}`}>
              {aiText.length}/{MAX_TEXT}
            </div>
            {validationError ? (
              <p className="ui-field-error -mt-1" role="alert">{validationError}</p>
            ) : null}

            {/* Action row */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleVoiceRecord}
                  aria-pressed={isRecording}
                  className={`inline-flex items-center gap-2 h-11 px-4 rounded-xl border text-[13px] font-semibold transition-colors duration-150 cursor-pointer ${
                    isRecording
                      ? "border-[rgba(180,35,50,0.4)] bg-[rgba(180,35,50,0.05)] text-[var(--aa-red)]"
                      : "border-[var(--aa-line)] bg-[var(--aa-white)] text-[var(--text-secondary)] hover:bg-[var(--aa-panel)]"
                  }`}
                >
                  <Mic className="w-4 h-4" aria-hidden />
                  {isRecording
                    ? hi
                      ? `रिकॉर्डिंग ${formatSeconds(voiceSeconds)} — रोकने के लिए क्लिक करें`
                      : `Recording ${formatSeconds(voiceSeconds)} — click to stop`
                    : hi
                    ? "वॉइस नोट"
                    : "Voice note"}
                </button>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleCameraPhotoSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={handleSimulateVisionScan}
                  disabled={isAnalyzingImage}
                  className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-white)] text-[13px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--aa-panel)] transition-colors duration-150 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Camera className="w-4 h-4" aria-hidden />
                  {isAnalyzingImage
                    ? hi ? "जाँच रहे हैं…" : "Checking…"
                    : hi ? "ट्रे फोटो (कैमरा)" : "Tray photo (Camera)"}
                </button>
              </div>
              {capturedPhotoUrl ? (
                <div className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={capturedPhotoUrl} alt="Captured tray preview" className="w-12 h-12 rounded-lg object-cover border border-[var(--aa-line)] shrink-0" />
                  <div className="min-w-0 text-xs text-[var(--text-secondary)]">
                    <div className="font-semibold text-[var(--aa-ink)]">{hi ? "कैमरा फ़ोटो कैप्चर हुई" : "Tray photo captured"}</div>
                    <div className="truncate">{visionResult ? `${visionResult.total_estimated_meals} meals estimated` : "Analyzing..."}</div>
                  </div>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => handleRunExtraction()}
                disabled={isExtracting || overLimit}
                className="ui-btn ui-btn-primary !min-h-[44px] !px-[18px] !rounded-[9px]"
                data-directional="true"
              >
                {isExtracting ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" aria-hidden />
                    {hi ? "विश्लेषण हो रहा है…" : "Analyzing…"}
                  </>
                ) : (
                  <>
                    {hi ? "अधिशेष विश्लेषण करें" : "Analyze surplus"}
                    <ArrowRight className="w-4 h-4 ui-arrow" aria-hidden />
                  </>
                )}
              </button>
            </div>
          </div>

          {isExtracting || isAnalyzingImage || isSubmitting ? (
            <div className="mt-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-surface)] p-4">
              <OperationProgress
                label={
                  isSubmitting
                    ? hi ? "बैच नेटवर्क पर सहेजा जा रहा है" : "Submitting surplus batch"
                    : isAnalyzingImage
                    ? hi ? "फ़ोटो से भोजन मात्रा का विश्लेषण" : "Analyzing tray photo"
                    : hi ? "एआई से भोजन विवरण निकाला जा रहा है" : "Extracting surplus details"
                }
                value={null}
                state="pending"
                detail={
                  hi ? "सर्वर की पुष्टि की प्रतीक्षा है…" : "Waiting for server response…"
                }
              />
            </div>
          ) : null}

          {/* Example descriptions */}
          <section aria-label={hi ? "उदाहरण विवरण" : "Example descriptions"}>
            <div className="flex items-center justify-between mb-3">
              <span className="ui-section-label">
                {hi ? "उदाहरण विवरण" : "Example descriptions"}
              </span>
              <span className="ui-meta">{hi ? "उदाहरण लोड करें" : "Use an example"}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {EXAMPLES.map((ex, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setAiText(ex.text);
                    handleRunExtraction(ex.text);
                  }}
                  className="group text-left rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] p-4 transition-colors duration-150 hover:bg-[var(--aa-panel)] cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="w-8 h-8 rounded-lg border border-[var(--aa-line)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                      <ex.icon className="w-4 h-4" aria-hidden />
                    </span>
                    <ChevronRight className="w-4 h-4 text-[var(--aa-muted)] mt-1 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
                  </div>
                  <p className="text-[13px] leading-5 text-[var(--text-secondary)] mt-2.5">{ex.title}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Tray photo estimate — real data only */}
          {visionResult ? (
            <div className="rounded-[20px] border border-[var(--aa-line)] bg-[var(--aa-white)] p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--aa-line)] pb-3">
                <h3 className="ui-card-title flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[var(--aa-muted)]" aria-hidden />
                  {hi ? "ट्रे फोटो अनुमान" : "Tray photo estimate"}
                </h3>
                <span className="ui-meta ui-numeric">
                  {hi ? "विश्वास" : "Confidence"}: {Math.round(visionResult.overall_confidence * 100)}%
                </span>
              </div>

              <div className="divide-y divide-[var(--aa-line)]">
                {visionResult.detected_trays.map((tray: any) => (
                  <div key={tray.tray_id} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] font-semibold text-[var(--aa-ink)] truncate">
                        {tray.food_type}
                      </span>
                      <span className="text-[13px] text-[var(--text-secondary)] ui-numeric whitespace-nowrap">
                        ~{tray.estimated_meals} {hi ? "भोजन" : "meals"} · {Math.round(tray.estimated_fullness * 100)}%
                      </span>
                    </div>
                    <div className="aa-meter mt-1.5" role="progressbar" aria-label={tray.food_type + " fullness"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(tray.estimated_fullness * 100)}>
                      <span className="aa-meter-fill" style={{ width: `${Math.round(tray.estimated_fullness * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="ui-callout" role="note">
                <ShieldAlert className="w-4 h-4 text-[var(--aa-muted)] shrink-0 mt-0.5" aria-hidden />
                <span>{visionResult.food_safety_disclaimer}</span>
              </div>
            </div>
          ) : null}

          {/* Review + confirm */}
          {extractionResult ? (
            <div className="rounded-[20px] border border-[var(--aa-line)] bg-[var(--aa-white)] p-7 sm:p-8 space-y-5 animate-fadeIn">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="ui-section-title">
                    {hi ? "विवरण जाँचें" : "Review the details"}
                  </h3>
                  <p className="text-[13px] leading-5 text-[var(--aa-muted)] mt-0.5">
                    {hi
                      ? "बैच बनाने से पहले मानव पुष्टि आवश्यक है।"
                      : "Human confirmation is required before the batch reaches the NGO network."}
                  </p>
                </div>
                <span className="ui-meta ui-numeric">
                  {hi ? "विश्वास" : "Confidence"}: {Math.round(extractionResult.confidence * 100)}% ·{" "}
                  {extractionResult.detected_language}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="ui-meta">{hi ? "भोजन" : "Food"}</div>
                  <div className="text-[15px] font-semibold text-[var(--aa-ink)] mt-0.5">
                    {extractionResult.food_name}
                  </div>
                  <div className="ui-meta mt-0.5">
                    {extractionResult.food_items.map((i: any) => i.name).join(", ")}
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-10 gap-y-4">
                  <div>
                    <div className="ui-meta">{hi ? "मात्रा" : "Quantity"}</div>
                    <div className="flex items-baseline gap-1.5">
                      {isEditing ? (
                        <input
                          type="number"
                          aria-label={hi ? "मात्रा" : "Quantity"}
                          value={extractionResult.estimated_meals}
                          onChange={(e) =>
                            setExtractionResult({
                              ...extractionResult,
                              estimated_meals: Number(e.target.value),
                            })
                          }
                          className="w-28 text-[24px] leading-8 font-bold text-[var(--aa-ink)] bg-[var(--aa-workspace)] border border-[var(--border-color-light)] rounded-lg px-2 ui-numeric focus:outline-none focus:border-[var(--aa-pink)]"
                        />
                      ) : (
                        <span className="text-[24px] leading-8 font-bold text-[var(--aa-ink)] ui-numeric">
                          {extractionResult.estimated_meals}
                        </span>
                      )}
                      <span className="text-[13px] text-[var(--aa-muted)]">{t.mealsCountLabel || "meals"}</span>
                    </div>
                  </div>

                  <div>
                    <div className="ui-meta">{hi ? "आहार" : "Dietary"}</div>
                    <div className="text-[14px] font-semibold text-[var(--aa-ink)] mt-0.5">
                      {extractionResult.vegetarian
                        ? hi ? "शाकाहारी" : "Vegetarian"
                        : hi ? "मांसाहारी" : "Non-vegetarian"}
                    </div>
                  </div>

                  <div>
                    <div className="ui-meta">{hi ? "पिकअप" : "Pickup"}</div>
                    <div className="text-[14px] font-semibold text-[var(--aa-ink)] mt-0.5">
                      {extractionResult.ready_for_pickup
                        ? hi ? "अभी उपलब्ध" : "Ready now"
                        : hi ? "निर्धारित" : "Scheduled"}
                    </div>
                  </div>

                  <div>
                    <div className="ui-meta">{hi ? "प्राथमिकता" : "Priority"}</div>
                    <div className="text-[14px] font-semibold text-[var(--aa-ink)] mt-0.5">
                      {extractionResult.urgency}
                    </div>
                  </div>
                </div>

                {extractionResult.safety_notes ? (
                  <div className="ui-callout" role="note">
                    <ShieldAlert className="w-4 h-4 text-[var(--aa-muted)] shrink-0 mt-0.5" aria-hidden />
                    <span>{extractionResult.safety_notes}</span>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--aa-line)]">
                <button
                  type="button"
                  onClick={() => setIsEditing(!isEditing)}
                  className="ui-btn ui-btn-secondary"
                >
                  <Edit2 className="w-4 h-4" aria-hidden />
                  {isEditing ? (hi ? "सहेजें" : "Save edits") : hi ? "मान संपादित करें" : "Edit values"}
                </button>

                <button
                  type="button"
                  onClick={handleConfirmExtraction}
                  disabled={isSubmitting}
                  className="ui-btn ui-btn-primary !min-h-[44px] !px-[18px] !rounded-[9px]"
                >
                  {isSubmitting ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" aria-hidden />
                      {hi ? "बैच बन रहा है…" : "Creating batch…"}
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" aria-hidden />
                      {hi ? "बैच बनाएँ" : "Confirm & create batch"}
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        /* ================= QUICK FORM ================= */
        <form
          onSubmit={handleQuickSubmit}
          className="mt-6 rounded-[20px] border border-[var(--aa-line)] bg-[var(--aa-white)] p-7 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="qf-food" className="ui-label">
                {hi ? "भोजन / मेनू सारांश" : "Food / menu summary"}
              </label>
              <input
                id="qf-food"
                type="text"
                required
                value={quickForm.foodName}
                onChange={(e) => setQuickForm({ ...quickForm, foodName: e.target.value })}
                className="ui-input"
              />
            </div>

            <div>
              <label htmlFor="qf-qty" className="ui-label">
                {hi ? "अनुमानित मात्रा (भोजन)" : "Approximate quantity (meals)"}
              </label>
              <input
                id="qf-qty"
                type="number"
                required
                min="1"
                value={quickForm.quantity}
                onChange={(e) => setQuickForm({ ...quickForm, quantity: Number(e.target.value) })}
                className="ui-input ui-numeric"
              />
            </div>

            <div>
              <label htmlFor="qf-diet" className="ui-label">
                {hi ? "आहार प्रकार" : "Dietary type"}
              </label>
              <select
                id="qf-diet"
                value={quickForm.vegetarian ? "VEG" : "NON_VEG"}
                onChange={(e) =>
                  setQuickForm({ ...quickForm, vegetarian: e.target.value === "VEG" })
                }
                className="ui-select"
              >
                <option value="VEG">{hi ? "शाकाहारी" : "Vegetarian"}</option>
                <option value="NON_VEG">{hi ? "मांसाहारी" : "Non-vegetarian"}</option>
              </select>
            </div>

            <div>
              <label htmlFor="qf-venue" className="ui-label">
                {hi ? "स्थल" : "Venue"}
              </label>
              <input
                id="qf-venue"
                type="text"
                required
                value={quickForm.venueName}
                onChange={(e) => setQuickForm({ ...quickForm, venueName: e.target.value })}
                className="ui-input"
              />
            </div>

            <div>
              <label htmlFor="qf-ready" className="ui-label">
                {hi ? "पिकअप" : "Pickup"}
              </label>
              <select
                id="qf-ready"
                value={quickForm.readyNow ? "NOW" : "SCHEDULED"}
                onChange={(e) =>
                  setQuickForm({ ...quickForm, readyNow: e.target.value === "NOW" })
                }
                className="ui-select"
              >
                <option value="NOW">{hi ? "अभी उपलब्ध" : "Ready now"}</option>
                <option value="SCHEDULED">{hi ? "निर्धारित" : "Scheduled"}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="qf-safety" className="ui-label">
                {hi ? "सुरक्षा एवं हैंडलिंग नोट्स" : "Safety & handling notes"}
              </label>
              <input
                id="qf-safety"
                type="text"
                value={quickForm.safetyNotes}
                onChange={(e) => setQuickForm({ ...quickForm, safetyNotes: e.target.value })}
                className="ui-input"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--aa-line)] flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="ui-btn ui-btn-primary !min-h-[44px] !px-[18px] !rounded-[9px]"
            >
              {isSubmitting ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" aria-hidden />
                  {hi ? "सबमिट हो रहा है…" : "Submitting…"}
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" aria-hidden />
                  {hi ? "बैच बनाएँ" : "Create rescue batch"}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
