"use client";

import React, { useState, useEffect } from "react";
import {
  RefreshCw,
  ShoppingBag,
  Clock,
  MapPin,
  ShieldCheck,
  Tag,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Layers
} from "lucide-react";
import { fetchCircularMarketplace, claimCircularListing } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";

interface CircularMarketplaceProps {
  language?: Language;
}

export const CircularMarketplace: React.FC<CircularMarketplaceProps> = ({ language: propLanguage }) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [claimingId, setClaimingId] = useState<string | null>(null);

  useEffect(() => {
    loadMarketplace();
  }, []);

  const loadMarketplace = async () => {
    try {
      setLoading(true);
      const res = await fetchCircularMarketplace();
      setData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async (listingId: string) => {
    try {
      setClaimingId(listingId);
      await claimCircularListing({
        listing_id: listingId,
        buyer_name: language === "hi" ? "सत्यापित वाणिज्यिक हब / आश्रय" : "Verified Commercial Hub / Shelter",
        buyer_type: "COMMERCIAL_BUYER",
      });
      loadMarketplace();
    } catch (e: any) {
      alert((language === "hi" ? "दावा विफल: " : "Failed to claim: ") + e.message);
    } finally {
      setClaimingId(null);
    }
  };

  const filteredListings = data?.listings?.filter((l: any) => {
    if (activeTab === "ALL") return true;
    return l.grade === activeTab;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <RefreshCw className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold tracking-tight text-[var(--aa-ink)]">
              {t.circularMarketTitle}
            </h2>
          </div>
          <p className="text-sm text-[var(--aa-muted)] mt-1 max-w-2xl">
            {t.circularMarketSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[12px] text-[var(--aa-muted)]">{t.economicRecoveredValue}</span>
            <div className="text-lg font-black text-emerald-500">
              ₹{data?.economic_value_recovered_inr?.toLocaleString()}
            </div>
          </div>
          <button
            onClick={loadMarketplace}
            className="p-2 rounded-xl border border-[var(--aa-line)] hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800 text-[var(--aa-muted)] transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-emerald-500" : ""}`} />
          </button>
        </div>
      </div>

      {/* Grade Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "ALL", label: `${t.filterAllChannels} (${data?.total_active_listings || 0})` },
          { id: "GRADE_B", label: `${t.filterGradeBSecondary} (${data?.grade_b_secondary_count || 0})` },
          { id: "GRADE_C", label: `${t.filterGradeCAnimal} (${data?.grade_c_animal_count || 0})` },
          { id: "GRADE_D", label: `${t.filterGradeDBiogas} (${data?.grade_d_biogas_count || 0})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${ activeTab === tab.id ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25" : "border-[var(--aa-line)] hover:border-neutral-300 dark:hover:border-neutral-700 text-[var(--text-secondary)]" }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredListings?.map((item: any) => (
          <div
            key={item.listing_id}
            className="p-5 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] space-y-4 shadow-xs"
          >
            <div className="flex items-start justify-between">
              <div>
                <span
                  className={`text-[12px] px-2.5 py-0.5 rounded-full font-bold ${ item.grade === "GRADE_B" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20" : item.grade === "GRADE_C" ? "bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" }`}
                >
                  {item.grade_label}
                </span>
                <h3 className="text-base font-bold text-[var(--aa-ink)] mt-1.5">
                  {item.food_name}
                </h3>
              </div>

              {item.discount_pct > 0 && (
                <span className="flex items-center gap-1 text-xs font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 font-bold px-2.5 py-1 rounded-lg">
                  <Tag className="w-3.5 h-3.5" /> -{item.discount_pct}% {language === "hi" ? "छूट" : "OFF"}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 py-2 border-y border-[var(--aa-line)] text-xs">
              <div>
                <div className="text-[var(--aa-muted)] text-[12px]">{language === "hi" ? "मात्रा" : "Quantity"}</div>
                <div className="font-bold text-[var(--text-secondary)]">
                  {item.quantity_kg} {t.metricUnitsKg}
                </div>
              </div>
              <div>
                <div className="text-[var(--aa-muted)] text-[12px]">{language === "hi" ? "मूल्य" : "Price"}</div>
                <div className="font-bold text-emerald-500">
                  {item.current_price_inr > 0 ? `₹${item.current_price_inr}` : (language === "hi" ? "निःशुल्क पुनः चक्रण" : "FREE RE-UPCYCLE")}
                </div>
              </div>
              <div>
                <div className="text-[var(--aa-muted)] text-[12px]">{language === "hi" ? "शेष समय" : "Countdown"}</div>
                <div className="font-bold text-amber-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {item.minutes_remaining}{language === "hi" ? "मि" : "m"}
                </div>
              </div>
            </div>

            <div className="space-y-1 text-xs text-[var(--aa-muted)]">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--aa-muted)]" />
                <span>{item.donor_name} • {item.distance_km} {language === "hi" ? "किमी" : "km"}</span>
              </div>
              <p className="text-[12px] leading-relaxed pt-1">
                <strong>{language === "hi" ? "गुणवत्ता आश्वासन:" : "Quality Assurance:"}</strong> {item.safety_certification}
              </p>
            </div>

            <div className="pt-2 flex justify-between items-center">
              <span className="text-[12px] text-[var(--aa-muted)]">
                {t.statusLabel}: <strong>{item.status}</strong>
              </span>

              {item.status === "AVAILABLE" ? (
                <button
                  onClick={() => handleClaim(item.listing_id)}
                  disabled={claimingId === item.listing_id}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  {claimingId === item.listing_id ? t.claimingBtn : t.claimListingBtn}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-xl bg-[var(--aa-panel)] text-[var(--aa-muted)] text-xs font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {language === "hi" ? "आरक्षित / प्रेषित" : "Reserved / Dispatched"}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
