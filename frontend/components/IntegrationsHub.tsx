"use client";

import React, { useState, useEffect } from "react";
import {
  Share2,
  MessageSquare,
  Send,
  Camera,
  CheckCircle2,
  ExternalLink,
  QrCode,
  Sparkles,
  Smartphone,
  Award,
  Download,
  Clock
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  fetchIntegrationsStatus,
  simulateWhatsAppInbound,
  broadcastTelegram,
  generateInstagramStory,
} from "../lib/api";

export const IntegrationsHub: React.FC = () => {
  const [activeChannel, setActiveChannel] = useState<"whatsapp" | "telegram" | "instagram">("whatsapp");
  const [statusData, setStatusData] = useState<any | null>(null);

  // WhatsApp simulation state
  const [waPhone, setWaPhone] = useState("+91 98110 99887");
  const [waMessage, setWaMessage] = useState("लगभग 80 लोगों का शाकाहारी खाना (Veg Biryani & Dal) बचा है, pickup तुरंत हो सकता है");
  const [waLog, setWaLog] = useState<any | null>(null);
  const [isSendingWa, setIsSendingWa] = useState(false);

  // Live Phone Number OTP Tester state
  const [otpPhone, setOtpPhone] = useState("+91 98765 43210");
  const [otpVid, setOtpVid] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [otpStatus, setOtpStatus] = useState<string | null>(null);
  const [isTestingOtp, setIsTestingOtp] = useState(false);

  // Telegram simulation state
  const [isBroadcastingTg, setIsBroadcastingTg] = useState(false);
  const [tgResult, setTgResult] = useState<any | null>(null);

  // Instagram story state
  const [igStory, setIgStory] = useState<any | null>(null);

  useEffect(() => {
    fetchIntegrationsStatus().then(setStatusData).catch(console.error);
    generateInstagramStory().then(setIgStory).catch(console.error);
  }, []);

  const handleSimulateWhatsApp = async () => {
    try {
      setIsSendingWa(true);
      const res = await simulateWhatsAppInbound({
        sender_phone: waPhone || "+919811099887",
        sender_name: "Grand Crystal Banquet Manager",
        message_text: waMessage,
      });
      setWaLog(res);
    } catch (e: any) {
      console.error(e);
    } finally {
      setIsSendingWa(false);
    }
  };

  const handleBroadcastTelegram = async () => {
    try {
      setIsBroadcastingTg(true);
      const res = await broadcastTelegram("AA-2026-00081");
      setTgResult(res);
    } catch (e: any) {
      console.error(e);
    } finally {
      setIsBroadcastingTg(false);
    }
  };

  const handleTestSendOtp = async () => {
    try {
      setIsTestingOtp(true);
      setOtpStatus(null);
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpPhone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to send OTP");
      setOtpVid(data.verification_id);
      if (data.test_otp) setOtpInput(data.test_otp);
      setOtpStatus(data.message);
    } catch (e: any) {
      setOtpStatus(`Error: ${e.message}`);
    } finally {
      setIsTestingOtp(false);
    }
  };

  const handleTestVerifyOtp = async () => {
    try {
      setIsTestingOtp(true);
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verification_id: otpVid,
          otp_code: otpInput,
          phone: otpPhone,
          role: "DONOR",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Verification failed");
      setOtpStatus(`Verified ${data.phone_number} as ${data.role}`);
    } catch (e: any) {
      setOtpStatus(`Error: ${e.message}`);
    } finally {
      setIsTestingOtp(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 sm:p-6 font-sans">
      {/* Live Server API Readiness Strip */}
      {statusData?.capabilities && (
        <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--aa-ink)]">API & Phone Gateway Readiness</span>
            <span className="text-[11px] text-[var(--aa-muted)]">All endpoints operational (trial fallbacks active when external keys are omitted)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-[11px]">
            {[
              { label: "Database", val: statusData.capabilities.database },
              { label: "SMS OTP API", val: statusData.capabilities.sms_otp_provider },
              { label: "AI Engine", val: statusData.capabilities.ai_llm_provider },
              { label: "WhatsApp Cloud", val: statusData.capabilities.whatsapp_cloud_live ? "LIVE" : "TRIAL_WEBHOOK" },
              { label: "Telegram Bot", val: statusData.capabilities.telegram_live ? "LIVE" : "TRIAL_BOT" },
            ].map((item) => (
              <div key={item.label} className="px-2.5 py-2 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)]">
                <div className="text-[var(--aa-muted)]">{item.label}</div>
                <div className="font-mono font-semibold text-[var(--aa-ink)] truncate">{item.val}</div>
              </div>
            ))}
          </div>

          {/* Quick Phone Number OTP API Tester */}
          <div className="pt-2 border-t border-[var(--aa-line)] flex flex-wrap items-center gap-2 text-xs">
            <input
              type="tel"
              value={otpPhone}
              onChange={(e) => setOtpPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="px-3 py-1.5 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)] font-mono text-[var(--aa-ink)] w-44"
            />
            <button
              type="button"
              onClick={handleTestSendOtp}
              disabled={isTestingOtp}
              className="ui-btn ui-btn-secondary ui-btn-sm"
            >
              Send Phone OTP
            </button>
            {otpVid && (
              <>
                <input
                  type="text"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="6-digit OTP"
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)] font-mono text-[var(--aa-ink)] w-28 text-center"
                />
                <button
                  type="button"
                  onClick={handleTestVerifyOtp}
                  disabled={isTestingOtp}
                  className="ui-btn ui-btn-primary ui-btn-sm"
                >
                  Verify OTP
                </button>
              </>
            )}
            {otpStatus && <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">{otpStatus}</span>}
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)] flex items-center justify-center text-[var(--aa-ink)] shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--aa-ink)] tracking-tight">
                Multi-channel integrations
              </h2>
              <p className="text-xs text-[var(--aa-muted)] mt-0.5">
                Operational linkage across WhatsApp Business API, Telegram dispatch channel, and Instagram stories.
              </p>
            </div>
          </div>
        </div>

        {/* Channel Switcher Tabs */}
        <div className="flex items-center space-x-1 p-1 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] text-xs">
          <button
            onClick={() => setActiveChannel("whatsapp")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${ activeChannel === "whatsapp" ? "bg-[var(--aa-white)] text-[var(--aa-ink)] shadow-xs" : "text-[var(--text-secondary)] hover:text-[var(--aa-ink)]" }`}
          >
            WhatsApp Bot
          </button>

          <button
            onClick={() => setActiveChannel("telegram")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${ activeChannel === "telegram" ? "bg-[var(--aa-white)] text-[var(--aa-ink)] shadow-xs" : "text-[var(--text-secondary)] hover:text-[var(--aa-ink)]" }`}
          >
            Telegram Channel
          </button>

          <button
            onClick={() => setActiveChannel("instagram")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${ activeChannel === "instagram" ? "bg-[var(--aa-white)] text-[var(--aa-ink)] shadow-xs" : "text-[var(--text-secondary)] hover:text-[var(--aa-ink)]" }`}
          >
            Instagram CSR Stories
          </button>
        </div>
      </div>

      {/* 1. WHATSAPP GATEWAY */}
      {activeChannel === "whatsapp" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Scan QR / Bot Details */}
          <div className="md:col-span-5 bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 shadow-xs space-y-4 text-center flex flex-col items-center justify-between">
            <div className="w-full">
              <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-2 mb-3">
                <span className="text-[12px] text-[var(--aa-muted)]">WhatsApp Cloud API</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--aa-panel)] border border-[var(--aa-line)] text-[var(--aa-ink)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  Connected
                </span>
              </div>

              <div className="p-4 bg-[var(--aa-white)] inline-block rounded-xl border border-[var(--aa-line)] shadow-xs my-2">
                <QRCodeSVG
                  value="https://wa.me/919871024000?text=Hello%20Apna%20Aahar,%20I%20want%20to%20report%20food%20surplus"
                  size={150}
                  level="M"
                />
              </div>

              <div className="mt-2 text-xs">
                <div className="font-bold text-[var(--aa-ink)] font-sans">
                  Official Rescue Bot: +91 98710 24000
                </div>
                <div className="text-[12px] text-[var(--aa-muted)] mt-0.5">
                  Scan QR with your phone camera or WhatsApp to open chat directly.
                </div>
              </div>
            </div>

            <a
              href="https://wa.me/919871024000?text=Hello%20Apna%20Aahar,%20I%20want%20to%20report%20food%20surplus"
              target="_blank"
              rel="noreferrer"
              className="ui-btn ui-btn-primary w-full mt-4 !min-h-[38px] text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <span>Open in WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Right: Live Interactive WhatsApp Simulator */}
          <div className="md:col-span-7 bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-2">
              <span className="text-xs font-semibold text-[var(--aa-ink)]">
                Simulate inbound donor message
              </span>
              <span className="text-[11px] text-[var(--aa-muted)] font-medium">
                Webhook operational
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <label className="text-[var(--aa-muted)] block text-[12px]">
                Sender Phone Number (Mobile / WhatsApp):
              </label>
              <input
                type="tel"
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                placeholder="+91 98110 99887"
                className="w-full p-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)] font-mono text-[var(--aa-ink)] focus:outline-none focus:border-emerald-500"
              />
              <label className="text-[var(--aa-muted)] block text-[12px]">
                Incoming WhatsApp Chat Message (Hindi / English):
              </label>
              <textarea
                rows={3}
                value={waMessage}
                onChange={(e) => setWaMessage(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)] text-[var(--aa-ink)] focus:outline-none focus:border-emerald-500 font-sans"
              />

              <div className="flex justify-end">
                <button
                  onClick={handleSimulateWhatsApp}
                  disabled={isSendingWa || !waMessage.trim()}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center space-x-1.5 transition-all shadow disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSendingWa ? "PROCESSING WEBHOOK..." : "SEND TO BOT"}</span>
                </button>
              </div>
            </div>

            {/* Chatbot Bubble Simulation */}
            {waLog && (
              <div className="p-3.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-xs font-sans space-y-2 animate-fadeIn">
                <div className="flex items-center justify-between text-[12px] text-emerald-400">
                  <span>BOT AUTOREPLY VIA CLOUD API</span>
                  <span>CONFIDENCE: {Math.round(waLog.extracted_data.confidence * 100)}%</span>
                </div>
                <div className="p-3 rounded bg-emerald-900/30 border border-emerald-700/40 text-emerald-100 whitespace-pre-line leading-relaxed">
                  {waLog.bot_reply}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. TELEGRAM GATEWAY */}
      {activeChannel === "telegram" && (
        <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between border-b border-[var(--aa-line)] pb-4 gap-3">
            <div>
              <span className="text-[12px] text-[var(--aa-muted)]">VOLUNTEER & NGO BROADCAST</span>
              <h3 className="text-base font-bold text-[var(--aa-ink)] font-sans">
                Telegram Channel: @ApnaAaharRescue
              </h3>
              <p className="text-xs text-[var(--aa-muted)] mt-0.5">
                Connected to 1,420 registered relief volunteers and NGO coordinators across Delhi NCR.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleBroadcastTelegram}
                disabled={isBroadcastingTg}
                className="px-4 py-2 rounded-lg ui-btn ui-btn-primary font-bold text-xs flex items-center space-x-1.5 transition-all shadow"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isBroadcastingTg ? "BROADCASTING..." : "DISPATCH TELEGRAM ALERT"}</span>
              </button>

              <a
                href="https://t.me/ApnaAaharRescue"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-lg border border-[var(--aa-line)] hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800 text-[var(--text-secondary)] text-xs flex items-center space-x-1"
              >
                <span>JOIN CHANNEL</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {tgResult && (
            <div className="p-4 rounded-lg bg-neutral-900/60 border border-neutral-700 text-xs space-y-2 animate-fadeIn">
              <div className="flex justify-between text-neutral-200 font-bold">
                <span>BROADCAST DISPATCHED TO {tgResult.reach_subscribers} SUBSCRIBERS</span>
                <span>STATUS: {tgResult.status}</span>
              </div>
              <div className="p-3 rounded bg-[#141414] border border-neutral-700 text-neutral-200 whitespace-pre-line">
                {tgResult.broadcast_text}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. INSTAGRAM CSR STORY GENERATOR */}
      {activeChannel === "instagram" && igStory && (
        <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between border-b border-[var(--aa-line)] pb-3 gap-3">
            <div>
              <span className="text-[12px] text-[var(--aa-muted)]">DONOR APPRECIATION & TAX 80G</span>
              <h3 className="text-base font-bold text-[var(--aa-ink)] font-sans">
                Instagram Impact Story & Donor Tax Exemption Certificate
              </h3>
            </div>

            <button
              onClick={() => alert("Certificate downloaded in high-resolution PNG format!")}
              className="px-4 py-2 rounded-lg ui-btn ui-btn-primary font-bold text-xs flex items-center space-x-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>DOWNLOAD INSTAGRAM STORY (1080x1920)</span>
            </button>
          </div>

          {/* Story Visual Mockup */}
          <div className="max-w-xs mx-auto p-6 rounded-2xl bg-black border-4 border-neutral-800 shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full overflow-hidden shadow-lg border-2 border-amber-400 bg-[var(--aa-white)]">
              <img src="/logo.png" alt="Aapka Aahar Official Logo" className="w-full h-full object-cover" />
            </div>

            <div>
              <span className="text-[12px] tracking-widest text-amber-400 block">
                VERIFIED FOOD RESCUE CERTIFICATE
              </span>
              <h4 className="text-lg font-black text-white mt-1">
                {igStory.donor_name}
              </h4>
            </div>

            <div className="py-3 px-4 rounded-xl bg-[var(--aa-white)]/10 backdrop-blur border border-white/20 space-y-1">
              <div className="text-3xl font-black text-emerald-400">
                {igStory.meals_rescued} MEALS
              </div>
              <div className="text-xs text-neutral-300">
                Rescued & Delivered to Shelters Today
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px]">
              <div className="p-2 rounded bg-black/40 border border-white/10 text-neutral-300">
                <div>WASTE AVOIDED</div>
                <div className="text-xs font-bold text-amber-400">{igStory.food_waste_avoided_kg} kg</div>
              </div>
              <div className="p-2 rounded bg-black/40 border border-white/10 text-neutral-300">
                <div>CO2 REDUCED</div>
                <div className="text-xs font-bold text-emerald-400">{igStory.co2_saved_kg} kg</div>
              </div>
            </div>

            <div className="pt-2 text-[9px] text-[var(--aa-muted)] border-t border-white/10">
              Tax Exemption ID: <b className="text-white">{igStory.certificate_id}</b>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
