"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  ArrowUp,
  Mic,
  MicOff,
  Plus,
  ChevronRight,
  Square,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { sendChatMessage, confirmSurplus } from "../lib/api";
import { Language, useLanguage } from "../lib/i18n";

interface ChatbotWidgetProps {
  onActionTriggered?: (actionType: string, payload: any) => void;
  onChatAction?: (actionType: string, payload: any) => void;
  activeBatchId?: string;
  embeddedMode?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  hideFloatingTrigger?: boolean;
  language?: Language;
}

interface MessageItem {
  id: string;
  sender: "bot" | "user";
  text: string;
  timestamp: string;
  action?: any;
  structuredData?: any;
  isError?: boolean;
}

/**
 * Safe, robust Markdown renderer:
 * Handles **bold**, `code`, bullet lists, numbered lists, markdown tables, and paragraphs.
 * Completely safe against script injection (no raw dangerouslySetInnerHTML).
 */
function renderMarkdownContent(text: string) {
  if (!text) return null;

  // Split into paragraphs / blocks
  const blocks = text.split(/\n\s*\n/);

  return (
    <div className="space-y-3">
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim();

        // 1. Markdown Table detection
        if (trimmed.includes("|") && trimmed.split("\n").length >= 2) {
          const lines = trimmed.split("\n").filter((l) => l.includes("|"));
          if (lines.length >= 2) {
            const parseRow = (line: string) =>
              line
                .split("|")
                .map((c) => c.trim())
                .filter((c, i, arr) => (i === 0 && c === "" ? false : i === arr.length - 1 && c === "" ? false : true));

            const headerCells = parseRow(lines[0]);
            const isSeparator = (line: string) => /^\|?(\s*:?-+:?\s*\|?)+$/.test(line.trim());
            const bodyLines = lines.slice(1).filter((l) => !isSeparator(l));

            return (
              <div key={bIdx} className="overflow-x-auto my-2 rounded-xl border border-[var(--aa-line)]">
                <table className="w-full text-[13px] border-collapse bg-[var(--aa-surface)]">
                  <thead>
                    <tr className="border-b border-[var(--aa-line)] bg-[var(--aa-panel)]">
                      {headerCells.map((cell, cIdx) => (
                        <th key={cIdx} className="px-3 py-2 text-left font-semibold text-[var(--text-main)]">
                          {renderInlineMarkdown(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--aa-line)]">
                    {bodyLines.map((line, rIdx) => {
                      const cells = parseRow(line);
                      return (
                        <tr key={rIdx} className="hover:bg-[var(--aa-hover)] transition-colors">
                          {cells.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 text-[var(--text-secondary)]">
                              {renderInlineMarkdown(cell)}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          }
        }

        // 2. Bullet List detection
        const lines = trimmed.split("\n");
        const isBulletList = lines.every((l) => /^\s*[-*•]\s+/.test(l));
        if (isBulletList && lines.length > 0) {
          return (
            <ul key={bIdx} className="list-disc pl-5 space-y-1 my-2 text-[var(--text-main)]">
              {lines.map((l, lIdx) => (
                <li key={lIdx} className="text-[15px] leading-[24px]">
                  {renderInlineMarkdown(l.replace(/^\s*[-*•]\s+/, ""))}
                </li>
              ))}
            </ul>
          );
        }

        // 3. Numbered List detection
        const isNumberedList = lines.every((l) => /^\s*\d+\.\s+/.test(l));
        if (isNumberedList && lines.length > 0) {
          return (
            <ol key={bIdx} className="list-decimal pl-5 space-y-1 my-2 text-[var(--text-main)]">
              {lines.map((l, lIdx) => (
                <li key={lIdx} className="text-[15px] leading-[24px]">
                  {renderInlineMarkdown(l.replace(/^\s*\d+\.\s+/, ""))}
                </li>
              ))}
            </ol>
          );
        }

        // 4. Default paragraph with line breaks
        return (
          <p key={bIdx} className="text-[15px] leading-[24px] text-[var(--text-main)] break-words">
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {renderInlineMarkdown(line)}
                {lIdx < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Render inline markdown tokens: bold `**text**`, inline code `` `code` ``, italic `*text*`
 */
function renderInlineMarkdown(text: string): React.ReactNode {
  if (!text) return null;

  // Split by bold (**...**) and inline code (`...`)
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-[var(--text-main)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={index}
          className="px-1.5 py-0.5 rounded-md bg-[var(--aa-hover)] font-mono text-[13px] text-[var(--aa-accent)] border border-[var(--aa-line)]/50"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export const ChatbotWidget: React.FC<ChatbotWidgetProps> = ({
  onActionTriggered,
  onChatAction,
  activeBatchId = "AA-2026-UK01",
  embeddedMode = false,
  isOpen: propIsOpen,
  onClose,
  hideFloatingTrigger = false,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";

  const [internalIsOpen, setInternalIsOpen] = useState(embeddedMode);
  const isOpen = propIsOpen !== undefined ? propIsOpen : internalIsOpen;
  const setIsOpen = (val: boolean) => {
    setInternalIsOpen(val);
    if (!val && onClose) onClose();
  };

  // State: Conversation starts EMPTY to show the quiet, elegant empty state
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [, setSavedDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const triggerAction = useCallback(
    (type: string, payload: any) => {
      if (onActionTriggered) onActionTriggered(type, payload);
      if (onChatAction) onChatAction(type, payload);
    },
    [onActionTriggered, onChatAction]
  );

  // Auto-scroll logic: scroll to bottom only if user is near bottom
  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const distanceToBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollBottom(distanceToBottom > 160);
  };

  useEffect(() => {
    if (!showScrollBottom) {
      scrollToBottom();
    }
  }, [messages, isLoading, showScrollBottom, scrollToBottom]);

  // Speech Recognition (Dictation Input only; zero audio playback)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = language === "hi" ? "hi-IN" : "en-IN";

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInputMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setIsListening(false);
          if (textareaRef.current) {
            textareaRef.current.focus();
          }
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
  }, [language]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert(
        language === "hi"
          ? "इस ब्राउज़र में वॉयस पहचान समर्थित नहीं है। कृपया Chrome या Edge का उपयोग करें।"
          : "Speech recognition is not supported in this browser. Please use Chrome or Edge."
      );
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.lang = language === "hi" ? "hi-IN" : "en-IN";
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn("Could not start speech recognition:", err);
        setIsListening(false);
      }
    }
  };

  // Stop active response generation
  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setMessages((prev) => [
      ...prev,
      {
        id: `stopped-${Date.now()}`,
        sender: "bot",
        text: language === "hi" ? "उत्तर रोक दिया गया।" : "Response stopped.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  // Start a fresh new chat without losing the ability to use suggestions
  const handleNewChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setMessages([]);
    setInputMessage("");
    setSavedDraft("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.focus();
    }
  };

  // Send message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg: MessageItem = {
      id: `usr-${Date.now()}`,
      sender: "user",
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setSavedDraft(text);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await sendChatMessage(text, activeBatchId, { signal: controller.signal, language });
      const botMsg: MessageItem = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        action: res.action,
        structuredData: res.structured_data,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (e: any) {
      if (e.name === "AbortError") return;

      // Draft preservation on failure
      setInputMessage(text);

      const errorMsg: MessageItem = {
        id: `err-${Date.now()}`,
        sender: "bot",
        text:
          language === "hi"
            ? "क्षमा करें, बचाव संचालन इंजन से जुड़ने में समस्या हुई। कृपया पुनः प्रयास करें।"
            : "Apologies, I encountered an issue connecting to the rescue operations engine. Please try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  // Execute structured action returned by AI (e.g. confirm batch creation)
  const handleExecuteAction = async (action: any) => {
    if (action.action_type === "CONFIRM_SURPLUS") {
      try {
        setIsLoading(true);
        const payload = {
          donor_id: "org-banquet-01",
          food_name: action.payload.food_name || "Veg Surplus Buffet",
          estimated_meals: action.payload.estimated_meals || 70,
          vegetarian: action.payload.vegetarian ?? true,
          ready_now: true,
          urgency: action.payload.urgency || "HIGH",
          source_channel: "CHATBOT",
          input_text: action.payload.input_text,
        };
        const batch = await confirmSurplus(payload);
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-${Date.now()}`,
            sender: "bot",
            text:
              language === "hi"
                ? `बैच **${batch.id}** सफलतापूर्वक बनाया गया।\n\nरेस्क्यूक्लॉक काउंटडाउन शुरू हो गया है और स्मार्ट आश्रय मिलान सक्रिय है।`
                : `Batch **${batch.id}** successfully created.\n\nRescueClock countdown has started and intelligent shelter matching is active.`,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
        triggerAction("BATCH_CREATED", batch.id);
      } catch (e: any) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    } else if (action.action_type === "NAVIGATE_TAB") {
      triggerAction("NAVIGATE_TAB", action.payload.tab);
      if (!embeddedMode) setIsOpen(false);
    }
  };

  // Suggestions clicking: Populates textarea with practical actionable draft
  const handleSelectSuggestion = (suggestionKey: string) => {
    let draft = "";
    if (suggestionKey === "Report surplus") {
      draft =
        language === "hi"
          ? "हमारे बैंक्वेट हॉल में लगभग 80 लोगों का ताजा शाकाहारी खाना अधिशेष में उपलब्ध है, कृपया पिकअप प्लान करें।"
          : "We have around 80 plates of fresh vegetarian surplus food ready for immediate rescue pickup.";
    } else if (suggestionKey === "Review a batch") {
      draft =
        language === "hi"
          ? `बैच ${activeBatchId} की वर्तमान कोल्ड-चेन स्थिति और वितरण प्रगति की समीक्षा करें।`
          : `Review the operational status and cold-chain temperature telemetry for batch ${activeBatchId}.`;
    } else if (suggestionKey === "Find receivers") {
      draft =
        language === "hi"
          ? "हल्द्वानी क्षेत्र में हमारे अधिशेष के लिए निकटतम सत्यापित एनजीओ आश्रय और वितरण केंद्र खोजें।"
          : "Find verified nearby NGO shelters and distribution centers ready for meal dispatch in our area.";
    } else if (suggestionKey === "Delivery options") {
      draft =
        language === "hi"
          ? "डिलीवरी के क्या-क्या विकल्प उपलब्ध हैं? (हमारे द्वारा डिलीवरी चार्ज, एनजीओ सेल्फ पिकअप, थर्ड पार्टी कूरियर)"
          : "What are the available delivery options? (Delivery by us charges, NGO self pick up, third party courier)";
    } else if (suggestionKey === "IVR phone report") {
      draft =
        language === "hi"
          ? "आईवीआर फोन रिपोर्टिंग कैसे काम करती है? अगर कोई कॉल करके स्थान और भोजन की मात्रा बताता है तो वह डैशबोर्ड पर कैसे दिखता है?"
          : "How does IVR telephone intake work and how does a phone call surplus report reflect on the dashboard?";
    }

    setInputMessage(draft);
    if (textareaRef.current) {
      textareaRef.current.focus();
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.style.height = "auto";
          textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
        }
      }, 50);
    }
  };

  // Keyboard navigation & textarea growth
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      if ((e.nativeEvent as any).isComposing) return;
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
  };

  // ================= RENDER =================
  return (
    <>
      {/* Floating launcher trigger if closed and not embedded */}
      {!embeddedMode && !isOpen && !hideFloatingTrigger && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[rgba(255,255,255,0.85)] dark:bg-[rgba(30,30,34,0.85)] backdrop-blur-xl border border-[rgba(255,255,255,0.7)] dark:border-[rgba(255,255,255,0.12)] text-[var(--text-main)] shadow-xl hover:scale-105 active:scale-98 transition-all duration-150 cursor-pointer"
          aria-label="Open AaharBot"
        >
          <span className="w-2 h-2 rounded-full bg-[var(--aa-accent)] animate-pulse" />
          <span className="text-[13px] font-bold font-manrope">AaharBot</span>
        </button>
      )}

      {/* Main AaharBot Workspace */}
      {(embeddedMode || isOpen) && (
        <div
          className={`relative w-full flex flex-col justify-center items-center ${
            embeddedMode
              ? "py-2 sm:py-4 px-2 sm:px-4"
              : "fixed inset-0 z-50 bg-black/40 backdrop-blur-sm p-4 sm:p-6 flex items-center justify-center animate-fadeIn"
          }`}
        >
          {/* Outer Atmosphere Glow Container (subtle static rose tint matching TARGET reference) */}
          <div className="relative w-full max-w-[960px] flex flex-col items-center">
            {/* Ambient background blur circles */}
            <div
              className="absolute -top-12 -left-12 w-96 h-96 rounded-full pointer-events-none opacity-40 dark:opacity-20 blur-3xl"
              style={{
                background: "radial-gradient(circle, rgba(241, 139, 175, 0.25) 0%, transparent 70%)",
              }}
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-12 -right-12 w-96 h-96 rounded-full pointer-events-none opacity-40 dark:opacity-20 blur-3xl"
              style={{
                background: "radial-gradient(circle, rgba(241, 139, 175, 0.2) 0%, transparent 70%)",
              }}
              aria-hidden="true"
            />

            {/* ONE CHAT WORKSPACE (Frosted Glass Card) */}
            <div
              className="relative w-full h-[calc(100vh-140px)] min-h-[580px] max-h-[820px] rounded-[24px] overflow-hidden flex flex-col transition-colors duration-200"
              style={{
                backgroundColor: "var(--chatbot-card-bg, rgba(252, 252, 251, 0.94))",
                borderColor: "var(--chatbot-card-border, rgba(255, 255, 255, 0.80))",
                borderWidth: "1px",
                borderStyle: "solid",
                boxShadow: "var(--chatbot-card-shadow, 0 12px 36px rgba(30, 20, 25, 0.08))",
              }}
            >
              {/* CSS Variables for Light / Dark Frosted Glass Materials */}
              <style jsx>{`
                :global(:root) {
                  --chatbot-card-bg: rgba(252, 252, 251, 0.94);
                  --chatbot-card-border: rgba(255, 255, 255, 0.8);
                  --chatbot-card-shadow: 0 12px 36px rgba(30, 20, 25, 0.08);
                  --chatbot-glass-bg: rgba(255, 255, 255, 0.76);
                  --chatbot-glass-border: rgba(0, 0, 0, 0.06);
                  --chatbot-composer-bg: rgba(255, 255, 255, 0.85);
                  --chatbot-composer-border: rgba(0, 0, 0, 0.08);
                  --chatbot-composer-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
                  --chatbot-mic-bg: #eae7e5;
                  --chatbot-mic-text: #555250;
                  --chatbot-mic-hover: #ddd9d6;
                  --chatbot-send-bg: #191919;
                  --chatbot-send-text: #ffffff;
                  --chatbot-user-msg-bg: #e5e2df;
                  --chatbot-user-msg-text: #191919;
                }
                :global(.dark) {
                  --chatbot-card-bg: rgba(21, 21, 22, 0.96);
                  --chatbot-card-border: rgba(255, 255, 255, 0.12);
                  --chatbot-card-shadow: 0 16px 40px rgba(0, 0, 0, 0.24);
                  --chatbot-glass-bg: rgba(35, 35, 39, 0.8);
                  --chatbot-glass-border: rgba(255, 255, 255, 0.12);
                  --chatbot-composer-bg: rgba(30, 30, 34, 0.85);
                  --chatbot-composer-border: rgba(255, 255, 255, 0.12);
                  --chatbot-composer-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
                  --chatbot-mic-bg: #202023;
                  --chatbot-mic-text: #a0a0a7;
                  --chatbot-mic-hover: #28282c;
                  --chatbot-send-bg: #f18baf;
                  --chatbot-send-text: #171719;
                  --chatbot-user-msg-bg: #242427;
                  --chatbot-user-msg-text: #f2f2f3;
                }
              `}</style>

              {/* 1. SINGLE QUIET HEADER (64px) */}
              <header
                className="h-16 shrink-0 px-6 flex items-center justify-between border-b transition-colors duration-200 z-10"
                style={{
                  backgroundColor: "var(--chatbot-glass-bg)",
                  borderColor: "var(--chatbot-glass-border)",
                  backdropFilter: "blur(20px) saturate(115%)",
                  WebkitBackdropFilter: "blur(20px) saturate(115%)",
                }}
              >
                {/* Left: AaharBot Title */}
                <h1
                  className="text-[20px] leading-[28px] font-bold tracking-[-0.01em] text-[var(--text-main)]"
                  style={{ fontFamily: "var(--font-manrope), sans-serif" }}
                >
                  AaharBot
                </h1>

                {/* Right: New chat button (+ modal close if floating) */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[12px] text-[13px] leading-[20px] font-medium transition-all duration-120 active:scale-98 cursor-pointer border border-[#F18BAF]/25 bg-[#F18BAF]/10 hover:bg-[#F18BAF]/20 text-[#A13358] dark:text-[#F18BAF] dark:bg-[#F18BAF]/15 dark:hover:bg-[#F18BAF]/25"
                    title={language === "hi" ? "नई बातचीत शुरू करें" : "Start a new conversation"}
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
                    <span>{language === "hi" ? "नई बातचीत" : "New chat"}</span>
                  </button>

                  {!embeddedMode && (
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="p-2 rounded-xl text-[var(--aa-muted)] hover:text-[var(--text-main)] hover:bg-[var(--aa-hover)] transition-colors cursor-pointer"
                      title="Close"
                      aria-label="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </header>

              {/* 2. CONVERSATION REGION (Flexible, scrollable) */}
              <div
                ref={messagesContainerRef}
                onScroll={handleScroll}
                className="flex-1 min-h-0 overflow-y-auto relative flex flex-col"
              >
                {/* EMPTY STATE: Shown when no messages exist */}
                {messages.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center animate-fadeIn my-auto">
                    <h2
                      className="font-bold text-[30px] leading-[38px] tracking-[-0.025em] text-[var(--text-main)]"
                      style={{ fontFamily: "var(--font-manrope), sans-serif" }}
                    >
                      {language === "hi" ? "किस पर ध्यान देने की आवश्यकता है?" : "What needs attention?"}
                    </h2>
                    <p className="font-sans text-[15px] leading-[24px] text-[var(--text-secondary)] mt-2 mb-8 max-w-[420px]">
                      {language === "hi"
                        ? "अधिशेष पिकअप की योजना बनाएं और अपने संचालन की समीक्षा करें।"
                        : "Plan surplus pickups and review your operations."}
                    </p>

                    {/* Three Flat Suggestion Rows */}
                    <div className="w-full max-w-[420px] divide-y divide-[var(--aa-line)]/50 border-y border-[var(--aa-line)]/50">
                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion("Report surplus")}
                        className="w-full min-h-[48px] py-3 px-1 flex items-center justify-between text-left text-[14px] leading-[20px] font-medium text-[var(--text-main)] hover:text-[var(--aa-accent)] transition-all duration-140 group cursor-pointer"
                      >
                        <span>{language === "hi" ? "अधिशेष भोजन दर्ज करें" : "Report surplus"}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--aa-muted)] group-hover:text-[var(--text-main)] group-hover:translate-x-0.5 transition-transform duration-140 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion("Review a batch")}
                        className="w-full min-h-[48px] py-3 px-1 flex items-center justify-between text-left text-[14px] leading-[20px] font-medium text-[var(--text-main)] hover:text-[var(--aa-accent)] transition-all duration-140 group cursor-pointer"
                      >
                        <span>{language === "hi" ? "बैच की समीक्षा करें" : "Review a batch"}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--aa-muted)] group-hover:text-[var(--text-main)] group-hover:translate-x-0.5 transition-transform duration-140 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion("Find receivers")}
                        className="w-full min-h-[48px] py-3 px-1 flex items-center justify-between text-left text-[14px] leading-[20px] font-medium text-[var(--text-main)] hover:text-[var(--aa-accent)] transition-all duration-140 group cursor-pointer"
                      >
                        <span>{language === "hi" ? "सत्यापित प्राप्तकर्ता खोजें" : "Find receivers"}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--aa-muted)] group-hover:text-[var(--text-main)] group-hover:translate-x-0.5 transition-transform duration-140 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion("Delivery options")}
                        className="w-full min-h-[48px] py-3 px-1 flex items-center justify-between text-left text-[14px] leading-[20px] font-medium text-[var(--text-main)] hover:text-[var(--aa-accent)] transition-all duration-140 group cursor-pointer"
                      >
                        <span>{language === "hi" ? "🚚 3 डिलीवरी विकल्प (हमारे द्वारा / एनजीओ / थर्ड पार्टी)" : "🚚 3 Delivery Options (Our Fleet / NGO / 3rd Party)"}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--aa-muted)] group-hover:text-[var(--text-main)] group-hover:translate-x-0.5 transition-transform duration-140 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion("IVR phone report")}
                        className="w-full min-h-[48px] py-3 px-1 flex items-center justify-between text-left text-[14px] leading-[20px] font-medium text-[var(--text-main)] hover:text-[var(--aa-accent)] transition-all duration-140 group cursor-pointer"
                      >
                        <span>{language === "hi" ? "📞 आईवीआर फोन रिपोर्टिंग एवं डैशबोर्ड" : "📞 IVR Phone Intake to Live Dashboard"}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--aa-muted)] group-hover:text-[var(--text-main)] group-hover:translate-x-0.5 transition-transform duration-140 shrink-0" />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* CONVERSATION MESSAGE STREAM */
                  <div className="p-6 sm:p-8 space-y-6">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col animate-fadeIn ${
                          m.sender === "user" ? "items-end" : "items-start"
                        }`}
                      >
                        {/* Message Bubble / Block */}
                        {m.sender === "user" ? (
                          <div
                            className="max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-[16px] text-[15px] leading-[24px] font-sans break-words"
                            style={{
                              backgroundColor: "var(--chatbot-user-msg-bg)",
                              color: "var(--chatbot-user-msg-text)",
                            }}
                          >
                            {m.text}
                          </div>
                        ) : (
                          /* Assistant plain text block with readable line length */
                          <div className="max-w-[95%] sm:max-w-[85%] text-[15px] leading-[24px] font-sans">
                            {m.isError ? (
                              <div className="flex items-start gap-2 text-[var(--aa-red)] py-1">
                                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                                <div>{m.text}</div>
                              </div>
                            ) : (
                              renderMarkdownContent(m.text)
                            )}

                            {/* Structured Action Button if returned by agent */}
                            {m.action && (
                              <div className="mt-3 pt-2">
                                <button
                                  type="button"
                                  onClick={() => handleExecuteAction(m.action)}
                                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--aa-action)] text-[var(--aa-on-action)] shadow-sm hover:opacity-90 active:scale-98 transition-all cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{m.action.label}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Timestamp secondary */}
                        <span className="text-[11px] text-[var(--aa-muted)] mt-1 px-1 select-none">
                          {m.timestamp}
                        </span>
                      </div>
                    ))}

                    {/* Active Loading Indicator */}
                    {isLoading && (
                      <div className="flex items-center gap-2 text-[var(--text-secondary)] text-[14px] animate-fadeIn">
                        <span className="inline-block w-2 h-2 rounded-full bg-[var(--aa-accent)] animate-ping" />
                        <span>
                          {language === "hi"
                            ? "आहारबॉट उत्तर तैयार कर रहा है…"
                            : "AaharBot is processing response…"}
                        </span>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>
                )}

                {/* Floating 'Jump to latest' button when scrolled up */}
                {showScrollBottom && (
                  <button
                    type="button"
                    onClick={() => scrollToBottom("smooth")}
                    className="absolute bottom-4 right-6 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--aa-surface)] border border-[var(--aa-line)] shadow-lg text-[12px] font-medium text-[var(--text-main)] hover:bg-[var(--aa-hover)] transition-all cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>{language === "hi" ? "नवीनतम पर जाएं" : "Jump to latest"}</span>
                  </button>
                )}
              </div>

              {/* 3. COMPOSER (Frosted Glass Pill at Bottom) */}
              <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-2 shrink-0 z-10">
                <div
                  className="rounded-[20px] p-3 sm:p-3.5 flex items-center gap-2 transition-all duration-150"
                  style={{
                    backgroundColor: "var(--chatbot-composer-bg)",
                    borderColor: "var(--chatbot-composer-border)",
                    borderWidth: "1px",
                    borderStyle: "solid",
                    boxShadow: "var(--chatbot-composer-shadow)",
                    backdropFilter: "blur(20px) saturate(115%)",
                    WebkitBackdropFilter: "blur(20px) saturate(115%)",
                  }}
                >
                  {/* Microphone Button (Dictation input) */}
                  <button
                    type="button"
                    onClick={toggleListening}
                    aria-label={
                      isListening
                        ? language === "hi"
                          ? "माइक बंद करें"
                          : "Stop dictation"
                        : language === "hi"
                        ? "माइक से बोलें"
                        : "Dictate with microphone"
                    }
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all duration-120 active:scale-98 ${
                      isListening
                        ? "bg-rose-500 text-white animate-pulse"
                        : "hover:scale-105"
                    }`}
                    style={
                      !isListening
                        ? {
                            backgroundColor: "var(--chatbot-mic-bg)",
                            color: "var(--chatbot-mic-text)",
                          }
                        : undefined
                    }
                    title={
                      isListening
                        ? language === "hi"
                          ? "सुन रहे हैं... रोकने के लिए क्लिक करें"
                          : "Listening... click to stop"
                        : language === "hi"
                        ? "माइक से बोलें"
                        : "Dictate message"
                    }
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>

                  {/* Divider Line */}
                  <div className="w-[1px] h-6 bg-[var(--aa-line)] mx-1 sm:mx-2 shrink-0 opacity-60" />

                  {/* Textarea Input (grows up to 160px then scrolls) */}
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={inputMessage}
                    onChange={handleTextareaChange}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      language === "hi"
                        ? "बैच, पिकअप या आश्रय के बारे में पूछें…"
                        : "Ask about a batch, pickup, or receiver…"
                    }
                    className="flex-1 bg-transparent border-0 outline-none resize-none font-sans text-[15px] leading-[24px] text-[var(--text-main)] placeholder:text-[var(--aa-muted)] max-h-[160px] py-1 px-1 custom-scrollbar"
                    aria-label={language === "hi" ? "संदेश लिखें" : "Type a message"}
                  />

                  {/* Send or Stop Generation Button (40px round) */}
                  {isLoading ? (
                    <button
                      type="button"
                      onClick={handleStopGeneration}
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all duration-120 active:scale-98 hover:opacity-90"
                      style={{
                        backgroundColor: "var(--chatbot-send-bg)",
                        color: "var(--chatbot-send-text)",
                      }}
                      title={language === "hi" ? "उत्तर रोकें" : "Stop generation"}
                      aria-label="Stop generation"
                    >
                      <Square className="w-4 h-4 fill-current" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSendMessage()}
                      disabled={!inputMessage.trim()}
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all duration-120 active:scale-98 disabled:opacity-25 disabled:cursor-not-allowed hover:opacity-90"
                      style={{
                        backgroundColor: "var(--chatbot-send-bg)",
                        color: "var(--chatbot-send-text)",
                      }}
                      title={language === "hi" ? "संदेश भेजें" : "Send message"}
                      aria-label="Send message"
                    >
                      <ArrowUp className="w-5 h-5 stroke-[2.5]" />
                    </button>
                  )}
                </div>

                {/* Subtitle helper below composer */}
                <p className="text-center text-[12px] leading-[18px] text-[var(--text-secondary)] mt-2.5 select-none font-sans">
                  {language === "hi"
                    ? "भेजने के लिए Enter · नई पंक्ति के लिए Shift + Enter"
                    : "Enter to send · Shift + Enter for a new line"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
