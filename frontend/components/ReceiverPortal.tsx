"use client";

import React, { useState, useEffect } from "react";
import { fetchReceivers, updateReceiverDemand, fetchReceiverInbound, scanPassportQR, fetchBatches } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";

interface ReceiverPortalProps {
  currentReceiverId?: string;
  onReceiptConfirmed?: () => void;
  onRedirectToCourier?: (batchId?: string, requestInfo?: any) => void;
  language?: Language;
}

const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "SF Pro", "Helvetica Neue", Helvetica, Arial, sans-serif';

export const ReceiverPortal: React.FC<ReceiverPortalProps> = ({
  currentReceiverId = "rec-ngo-01",
  onReceiptConfirmed,
  onRedirectToCourier,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);

  const [receivers, setReceivers] = useState<any[]>([]);
  const [selectedReceiver, setSelectedReceiver] = useState<any | null>(null);
  const [inboundRescues, setInboundRescues] = useState<any[]>([]);
  const [availableBatches, setAvailableBatches] = useState<any[]>([]);
  const [isEditingDemand, setIsEditingDemand] = useState(false);
  const [demandForm, setDemandForm] = useState({
    demand_meals: 50,
    capacity_meals: 80,
    vegetarian_only: true,
    has_vehicle: true,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [redirectNotice, setRedirectNotice] = useState<{ active: boolean; message: string; batchId?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"surplus" | "inbound">("surplus");

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [receiverList, batchesList] = await Promise.all([
        fetchReceivers(),
        fetchBatches().catch(() => [])
      ]);

      setReceivers(receiverList);
      setAvailableBatches(batchesList);

      const current = receiverList.find((r: any) => r.id === currentReceiverId) || receiverList[0];
      if (current) {
        setSelectedReceiver(current);
        setDemandForm({
          demand_meals: current.demand_meals,
          capacity_meals: current.capacity_meals,
          vegetarian_only: current.vegetarian_only,
          has_vehicle: current.has_vehicle,
        });
        const inbound = await fetchReceiverInbound(current.id).catch(() => []);
        setInboundRescues(inbound);
      }
    } catch (e: any) {
      console.error("Failed to load receiver portal data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentReceiverId]);

  const handleSelectReceiver = async (r: any) => {
    setSelectedReceiver(r);
    setDemandForm({
      demand_meals: r.demand_meals,
      capacity_meals: r.capacity_meals,
      vegetarian_only: r.vegetarian_only,
      has_vehicle: r.has_vehicle,
    });
    try {
      const inbound = await fetchReceiverInbound(r.id);
      setInboundRescues(inbound);
    } catch (e) {
      setInboundRescues([]);
    }
  };

  const handleUpdateDemand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReceiver) return;
    try {
      setIsLoading(true);
      await updateReceiverDemand(selectedReceiver.id, demandForm);
      setStatusMessage(
        language === "hi"
          ? "मांग एवं क्षमता सेटिंग्स डेटाबेस में अद्यतन की गईं।"
          : "Demand and capacity parameters successfully updated in database."
      );
      setIsEditingDemand(false);
      await loadData();
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (e: any) {
      setStatusMessage(`Error: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmReceipt = async (batchId: string) => {
    try {
      setIsLoading(true);
      await scanPassportQR(batchId, "DELIVERY", `${selectedReceiver?.name} Staff`);
      setStatusMessage(
        language === "hi"
          ? `बैच ${batchId} की सुपुर्दगी सत्यापित। डिजिटल पासपोर्ट हस्ताक्षरित।`
          : `Delivery confirmed for batch ${batchId}. Digital food passport signed off.`
      );
      await loadData();
      if (onReceiptConfirmed) onReceiptConfirmed();
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (e: any) {
      setStatusMessage(`Error: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyForCourier = (batch: any) => {
    const noticeText =
      language === "hi"
        ? `प्रेषण अनुरोध केंद्रीय व्यवस्थापक एवं त्वरित कूरियर बेड़े को प्रसारित किया गया। कूरियर चालक कंसोल पर पुनर्निर्देशित किया जा रहा है...`
        : `Dispatch request broadcast to Central Admin and Rapid Courier Fleet. Redirecting to Courier Driver Console...`;

    setRedirectNotice({
      active: true,
      message: noticeText,
      batchId: batch.id
    });

    const requestPayload = {
      batchId: batch.id,
      foodName: batch.food_name,
      meals: batch.estimated_meals || 80,
      origin: batch.donor_name || batch.location || "Grand Crystal Banquet Hall, Ring Road",
      receiverName: selectedReceiver?.name || "Aahar Mitra Foundation",
      receiverAddress: selectedReceiver?.address || "Lajpat Nagar IV, New Delhi",
      timestamp: new Date().toLocaleTimeString(),
      source: "Receiver Portal Direct Apply"
    };

    setTimeout(() => {
      if (onRedirectToCourier) {
        onRedirectToCourier(batch.id, requestPayload);
      }
    }, 1200);
  };

  return (
    <div
      style={{ fontFamily: appleFontFamily }}
      className="space-y-6 max-w-6xl mx-auto p-4 sm:p-6 text-[var(--aa-ink)] antialiased"
    >
      {/* Top Header Panel */}
      <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-[var(--aa-muted)]">
              {language === "hi" ? "प्राप्तकर्ता एवं आश्रय मांग समन्वय" : "Receiver & Shelter Logistics Hub"}
            </span>
            <span className="text-neutral-300 dark:text-[var(--text-secondary)]">•</span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {language === "hi" ? "" : ""}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--aa-ink)] mt-1">
            {language === "hi" ? "आहार प्राप्तकर्ता मांग एवं अधिशेष पोर्टल" : "Receiver Demand & Surplus Intake Portal"}
          </h1>
          <p className="text-sm text-[var(--aa-muted)] mt-1">
            {language === "hi"
              ? "दैनिक आश्रय क्षमता कॉन्फ़िगर करें, निकटतम अधिशेष भोजन हेतु कूरियर प्रेषण आवेदन करें, और आगमन सत्यापित करें।"
              : "Manage live shelter demand capacities, apply for instant courier food rescue dispatch, and verify safe intake."}
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={isLoading}
          className="self-start md:self-auto px-4 py-2 text-xs font-medium rounded-full bg-[var(--aa-panel)] hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[var(--text-secondary)] border border-[var(--aa-line)] transition-colors disabled:opacity-50"
        >
          {isLoading
            ? (language === "hi" ? "अद्यतन हो रहा है..." : "Syncing...")
            : (language === "hi" ? "डेटाबेस पुनः लोड करें" : "Refresh Database")}
        </button>
      </div>

      {/* Broadcast Redirection Notice */}
      {redirectNotice?.active && (
        <div className="p-4 rounded-xl ui-btn ui-btn-primary border border-neutral-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-md animate-fadeIn">
          <div>
            <div className="text-[12px] text-[var(--aa-muted)] dark:text-[var(--text-secondary)]">
              [ BROADCAST NOTIFICATION • COURIER & CENTRAL ADMIN ]
            </div>
            <div className="text-sm font-semibold mt-0.5">
              {redirectNotice.message}
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded bg-neutral-800 dark:bg-[var(--aa-panel)] text-neutral-300 dark:text-[var(--text-secondary)] self-start sm:self-auto">
            Batch: {redirectNotice.batchId}
          </span>
        </div>
      )}

      {/* General Status Message */}
      {statusMessage && (
        <div className="p-4 rounded-xl bg-[var(--aa-panel)] dark:bg-neutral-900/60 border border-[var(--aa-line)] text-xs text-[var(--text-secondary)] flex items-center justify-between animate-fadeIn">
          <span>{statusMessage}</span>
          <span className="text-[12px] text-[var(--aa-muted)]">{new Date().toLocaleTimeString()}</span>
        </div>
      )}

      {/* Verified Receiver / NGO Selector */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[var(--aa-muted)]">
          {language === "hi" ? "पंजीकृत एनजीओ एवं आश्रय केंद्र (दिल्ली एनसीआर एवं उत्तराखंड)" : "Registered NGOs & Shelters (Delhi NCR & Uttarakhand)"}
        </div>
        <div className="ui-framed !p-0 overflow-x-auto">
          <table className="ui-table">
            <thead>
              <tr>
                <th>{language === "hi" ? "संगठन" : "Organisation"}</th>
                <th>{language === "hi" ? "क्षेत्र" : "Area"}</th>
                <th className="num">{language === "hi" ? "आज की मांग" : "Need today"}</th>
                <th className="num">{language === "hi" ? "क्षमता" : "Capacity"}</th>
                <th>{language === "hi" ? "विश्वसनीयता" : "Reliability"}</th>
              </tr>
            </thead>
            <tbody>
              {receivers.slice(0, 12).map((r) => {
                const isSelected = selectedReceiver?.id === r.id;
                return (
                  <tr
                    key={r.id}
                    onClick={() => handleSelectReceiver(r)}
                    className={`cursor-pointer ${isSelected ? "is-selected" : ""}`}
                  >
                    <td>
                      <div className="cell-main">{r.name}</div>
                      <div className="cell-sub ui-id">{r.id}</div>
                    </td>
                    <td>
                      <div className="truncate max-w-[240px]">{r.address || "Delhi NCR"}</div>
                    </td>
                    <td className="num">
                      <span className="cell-main ui-numeric">{(r.demand_meals ?? 0).toLocaleString()}</span>
                      <span className="cell-sub"> {language === "hi" ? "भोजन" : "meals"}</span>
                    </td>
                    <td className="num ui-numeric">{(r.capacity_meals ?? 0).toLocaleString()}</td>
                    <td>
                      {r.reliability_score != null ? (
                        <span className="ui-numeric">{Math.round(r.reliability_score * 100)}%</span>
                      ) : (
                        <span className="text-[var(--aa-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedReceiver && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (5 cols): Live Demand & Capacity Profile */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--aa-line)]/80">
                <div>
                  <span className="text-xs font-semibold text-[var(--aa-muted)]">
                    {language === "hi" ? "सक्रिय प्राप्तकर्ता प्रोफाइल" : "Active Shelter Profile"}
                  </span>
                  <h2 className="ui-card-title mt-0.5">
                    {selectedReceiver.name}
                  </h2>
                </div>
                <button
                  onClick={() => setIsEditingDemand(!isEditingDemand)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium border border-[var(--aa-line)] bg-[var(--aa-panel)] dark:bg-neutral-900 hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800 text-[var(--text-secondary)] transition-colors"
                >
                  {isEditingDemand
                    ? (language === "hi" ? "रद्द करें" : "Cancel")
                    : (language === "hi" ? "मांग संपादित करें" : "Edit Intake")}
                </button>
              </div>

              {isEditingDemand ? (
                <form onSubmit={handleUpdateDemand} className="space-y-4 text-xs">
                  <div>
                    <label className="text-[var(--aa-muted)] block text-[12px] font-medium mb-1">
                      {language === "hi" ? "वर्तमान सक्रिय मांग (आवश्यक भोजन)" : "Target Live Demand (Meals Needed Today)"}
                    </label>
                    <input
                      type="number"
                      value={demandForm.demand_meals}
                      onChange={(e) => setDemandForm({ ...demandForm, demand_meals: Number(e.target.value) })}
                      className="w-full bg-[var(--aa-panel)] dark:bg-neutral-900 border border-[var(--border-color-light)] rounded-xl p-3 text-[var(--aa-ink)] font-medium focus:outline-none focus:border-neutral-900 dark:focus:border-white"
                    />
                  </div>

                  <div>
                    <label className="text-[var(--aa-muted)] block text-[12px] font-medium mb-1">
                      {language === "hi" ? "अधिकतम भंडारण क्षमता (प्लेटें)" : "Maximum Holding Capacity (Plates)"}
                    </label>
                    <input
                      type="number"
                      value={demandForm.capacity_meals}
                      onChange={(e) => setDemandForm({ ...demandForm, capacity_meals: Number(e.target.value) })}
                      className="w-full bg-[var(--aa-panel)] dark:bg-neutral-900 border border-[var(--border-color-light)] rounded-xl p-3 text-[var(--aa-ink)] font-medium focus:outline-none focus:border-neutral-900 dark:focus:border-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <label className="flex items-center space-x-2 text-[var(--text-secondary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={demandForm.vegetarian_only}
                        onChange={(e) => setDemandForm({ ...demandForm, vegetarian_only: e.target.checked })}
                        className="rounded border-neutral-300 text-[var(--aa-ink)] focus:ring-0"
                      />
                      <span className="font-medium text-[12px]">{language === "hi" ? "केवल शाकाहारी" : "Vegetarian Only"}</span>
                    </label>

                    <label className="flex items-center space-x-2 text-[var(--text-secondary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={demandForm.has_vehicle}
                        onChange={(e) => setDemandForm({ ...demandForm, has_vehicle: e.target.checked })}
                        className="rounded border-neutral-300 text-[var(--aa-ink)] focus:ring-0"
                      />
                      <span className="font-medium text-[12px]">{language === "hi" ? "स्वयं पिकअप वाहन" : "Self-Pickup Ready"}</span>
                    </label>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3 px-4 rounded-xl ui-btn ui-btn-primary font-medium text-xs tracking-tight transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {language === "hi" ? "डेटाबेस में मांग सहेजें" : "Save Demand to Database"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[var(--aa-panel)] p-4 rounded-xl border border-[var(--aa-line)]">
                      <span className="text-[12px] font-semibold text-[var(--aa-muted)] block">
                        {language === "hi" ? "सक्रिय मांग" : "Active Demand"}
                      </span>
                      <span className="text-3xl font-semibold text-[var(--aa-ink)] block my-1">
                        {selectedReceiver.demand_meals}
                      </span>
                      <span className="text-[12px] text-[var(--aa-muted)]">
                        {language === "hi" ? "आज आवश्यक भोजन" : "Meals needed today"}
                      </span>
                    </div>

                    <div className="bg-[var(--aa-panel)] p-4 rounded-xl border border-[var(--aa-line)]">
                      <span className="text-[12px] font-semibold text-[var(--aa-muted)] block">
                        {language === "hi" ? "अधिकतम क्षमता" : "Max Capacity"}
                      </span>
                      <span className="text-3xl font-semibold text-[var(--aa-ink)] block my-1">
                        {selectedReceiver.capacity_meals}
                      </span>
                      <span className="text-[12px] text-[var(--aa-muted)]">
                        {language === "hi" ? "सुरक्षित भंडारण सीमा" : "Storage holding limit"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[var(--aa-line)] text-xs">
                    <div className="flex justify-between py-1">
                      <span className="text-[var(--aa-muted)]">Address / Zone:</span>
                      <span className="font-medium text-[var(--text-secondary)]">{selectedReceiver.address}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-[var(--aa-muted)]">Dietary Filter:</span>
                      <span className="font-medium text-[var(--aa-ink)]">
                        {selectedReceiver.vegetarian_only ? "Vegetarian Only" : "Standard All Categories"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-[var(--aa-muted)]">Verification Rating:</span>
                      <span className="font-medium text-[var(--aa-ink)]">
                        {Math.round(selectedReceiver.reliability_score * 100)}% Verified
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-[var(--aa-muted)]">Logistics Support:</span>
                      <span className="font-medium text-[var(--text-secondary)]">
                        {selectedReceiver.has_vehicle ? "Self-Fleet Available" : "Rapid Courier Fleet Required"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (7 cols): Available Surplus Batches to Apply & Inbound Rescues */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--aa-line)]/80">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setActiveTab("surplus")}
                    className={`text-xs font-semibold pb-1 transition-all border-b-2 ${ activeTab === "surplus" ? "border-neutral-900 text-[var(--aa-ink)] dark:border-white dark:text-white" : "border-transparent text-[var(--aa-muted)] hover:text-[var(--text-secondary)]" }`}
                  >
                    {language === "hi" ? "उपलब्ध अधिशेष भोजन (आवेदन करें)" : "Available Surplus Batches (Apply)"}
                  </button>
                  <button
                    onClick={() => setActiveTab("inbound")}
                    className={`text-xs font-semibold pb-1 transition-all border-b-2 ${ activeTab === "inbound" ? "border-neutral-900 text-[var(--aa-ink)] dark:border-white dark:text-white" : "border-transparent text-[var(--aa-muted)] hover:text-[var(--text-secondary)]" }`}
                  >
                    {language === "hi" ? "आने वाली सुपुर्दगियां" : "Inbound Rescue Deliveries"} ({inboundRescues.length})
                  </button>
                </div>
                <span className="text-[12px] text-[var(--aa-muted)]">
                  {activeTab === "surplus" ? `${availableBatches.length} Batches` : `${inboundRescues.length} Active`}
                </span>
              </div>

              {/* TAB 1: AVAILABLE SURPLUS BATCHES WITH 1-CLICK APPLY TO COURIER */}
              {activeTab === "surplus" && (
                <div className="space-y-3">
                  {availableBatches.length > 0 ? (
                    availableBatches.slice(0, 5).map((batch) => (
                      <div
                        key={batch.id}
                        className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] text-xs space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-[12px] font-semibold text-[var(--aa-ink)]">
                                {batch.id}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[12px] font-medium bg-neutral-200 dark:bg-neutral-800 text-[var(--text-secondary)]">
                                {batch.status || "AVAILABLE"}
                              </span>
                            </div>
                            <div className="text-sm font-semibold text-[var(--aa-ink)] mt-0.5">
                              {batch.food_name || "Assorted Fresh Meal"}
                            </div>
                            <div className="text-[12px] text-[var(--aa-muted)]">
                              Donor: {batch.donor_name || batch.location || "Grand Crystal Banquet Hall, South Ext II"}
                            </div>
                          </div>

                          <div className="text-right sm:text-right">
                            <span className="text-base font-semibold text-[var(--aa-ink)] block">
                              {batch.estimated_meals || 80} Meals
                            </span>
                            <span className="text-[12px] text-[var(--aa-muted)]">
                              Golden Hour: 85 mins safe
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[var(--aa-line)]/60 flex items-center justify-between">
                          <span className="text-[12px] text-[var(--aa-muted)]">
                            {language === "hi"
                              ? "आवेदन करने पर निकटतम कूरियर एवं व्यवस्थापक को सूचित किया जाएगा।"
                              : "Applying triggers instant dispatch to nearest courier driver."}
                          </span>

                          <button
                            onClick={() => handleApplyForCourier(batch)}
                            className="px-4 py-2 rounded-xl ui-btn ui-btn-primary font-medium text-xs tracking-tight transition-colors cursor-pointer"
                          >
                            {language === "hi" ? "कूरियर प्रेषण हेतु आवेदन करें" : "Apply for Food Rescue Dispatch"}
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-12 text-center text-[var(--aa-muted)] text-xs">
                      {language === "hi" ? "कोई सक्रिय अधिशेष बैच उपलब्ध नहीं।" : "No surplus batches currently active in database."}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: INBOUND RESCUES TRACKING & CONFIRMATION */}
              {activeTab === "inbound" && (
                <div className="space-y-3">
                  {inboundRescues.length > 0 ? (
                    inboundRescues.map((rescue) => (
                      <div
                        key={rescue.allocation_id || rescue.batch_id}
                        className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] text-xs space-y-3"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-semibold text-[var(--aa-ink)]">
                              {rescue.batch_id}
                            </div>
                            <div className="text-sm font-semibold text-[var(--aa-ink)] mt-0.5">
                              {rescue.allocated_meals} Meals ({rescue.food_name || "Nutritious Food"})
                            </div>
                            <div className="text-[12px] text-[var(--aa-muted)]">
                              Assigned Shelter: {selectedReceiver.name}
                            </div>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[12px] font-semibold ${ rescue.batch_status === "DELIVERED" ? "bg-neutral-200 dark:bg-neutral-800 text-[var(--text-secondary)]" : "ui-btn ui-btn-primary" }`}>
                            {rescue.batch_status}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-[var(--aa-line)]/60 flex items-center justify-between">
                          <span className="text-[12px] text-[var(--aa-muted)]">
                            Urgency: <b className="text-[var(--aa-ink)]">{rescue.urgency || "HIGH"}</b>
                          </span>

                          {rescue.batch_status !== "DELIVERED" ? (
                            <button
                              onClick={() => handleConfirmReceipt(rescue.batch_id)}
                              disabled={isLoading}
                              className="px-4 py-2 rounded-xl ui-btn ui-btn-primary font-medium text-xs tracking-tight transition-colors cursor-pointer"
                            >
                              {language === "hi" ? "आगमन पुष्टि एवं साइन-ऑफ" : "Confirm Receipt & Sign Off"}
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-[var(--text-secondary)]">
                              DELIVERED & VERIFIED ON-CHAIN
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-12 text-center text-[var(--aa-muted)] text-xs">
                      {language === "hi"
                        ? "इस आश्रय को वर्तमान में कोई सक्रिय सुपुर्दगी आवंटित नहीं है।"
                        : "No active inbound deliveries currently in transit to this shelter."}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
