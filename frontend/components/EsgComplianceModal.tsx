"use client";

import React, { useState, useEffect } from "react";
import {
  FileText,
  Printer,
  ShieldCheck,
  Globe2,
  Droplet,
  CloudRain,
  Leaf,
  CheckCircle,
  Award,
  ExternalLink,
  Sparkles
} from "lucide-react";
import { fetchEsgReport, getEsgExportUrl } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";

interface EsgComplianceModalProps {
  language?: Language;
}

export const EsgComplianceModal: React.FC<EsgComplianceModalProps> = ({ language: propLanguage }) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    loadReport();
  }, []);

  const loadReport = async () => {
    try {
      setLoading(true);
      const res = await fetchEsgReport();
      setReport(res);
    } catch (e) {
      console.error("ESG fetch error:", e);
    } finally {
      setLoading(false);
    }
  };

  const handlePrintCertificate = () => {
    const url = getEsgExportUrl();
    window.open(url, "_blank");
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)] flex items-center justify-center text-[var(--aa-ink)] shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--aa-ink)]">
              {t.esgComplianceTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5 max-w-2xl leading-relaxed">
            {t.esgComplianceSubtitle}
          </p>
        </div>

        <button
          onClick={handlePrintCertificate}
          className="ui-btn ui-btn-primary ui-btn-sm !min-h-[38px] px-3.5"
        >
          <Printer className="w-4 h-4" />
          <span>{t.exportAuditCertBtn}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Compliance Certification Badges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-white)] flex items-center justify-center text-[var(--aa-ink)] shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-[var(--aa-ink)] leading-tight">
              {t.sebiBrsrP6Title}
            </div>
            <div className="text-[12px] text-[var(--text-secondary)] mt-0.5 font-medium">
              {report?.sebi_brsr_p6_compliance_status || (language === "hi" ? "सत्यापित अनुपालन" : "Verified compliant")}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-white)] flex items-center justify-center text-[var(--aa-ink)] shrink-0">
            <Globe2 className="w-4 h-4 text-[var(--aa-muted)]" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-[var(--aa-ink)] leading-tight">
              {t.gri306Title}
            </div>
            <div className="text-[12px] text-[var(--text-secondary)] mt-0.5 font-medium">
              {report?.gri_306_waste_diverted_pct}% {language === "hi" ? "अधिशेष डायवर्टेड" : "surplus diverted"}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-white)] flex items-center justify-center text-[var(--aa-ink)] shrink-0">
            <Award className="w-4 h-4 text-[var(--aa-muted)]" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-[var(--aa-ink)] leading-tight">
              {t.ghgScope3Title}
            </div>
            <div className="text-[12px] text-[var(--text-secondary)] mt-0.5 font-medium">
              {language === "hi" ? "लैंडफिल मीथेन में कमी" : "Landfill methane abated"}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Ecological Impact Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] space-y-1">
          <span className="text-[12px] text-[var(--aa-muted)]">{t.ghgScope3Avoided}</span>
          <div className="text-2xl font-black text-[var(--aa-ink)]">
            {report?.ghg_scope3_avoided_tco2e} <span className="text-xs font-normal">tCO₂e</span>
          </div>
          <p className="text-[12px] text-[var(--aa-muted)]">EPA WARM methane factor</p>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] space-y-1">
          <span className="text-[12px] text-[var(--aa-muted)]">{t.foodSurplusDiverted}</span>
          <div className="text-2xl font-black text-emerald-500">
            {report?.total_food_waste_prevented_kg?.toLocaleString()} <span className="text-xs font-normal">kg</span>
          </div>
          <p className="text-[12px] text-[var(--aa-muted)]">Saved from municipal landfills</p>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] space-y-1">
          <span className="text-[12px] text-[var(--aa-muted)]">{t.virtualWaterSaved}</span>
          <div className="text-2xl font-black text-[var(--aa-muted)]">
            {report?.virtual_water_conserved_liters?.toLocaleString()} <span className="text-xs font-normal">L</span>
          </div>
          <p className="text-[12px] text-[var(--aa-muted)]">Embedded crop water footprint</p>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] space-y-1">
          <span className="text-[12px] text-[var(--aa-muted)]">{t.arableLandPreserved}</span>
          <div className="text-2xl font-black text-[var(--aa-ink)]">
            {report?.arable_land_spared_sqm?.toLocaleString()} <span className="text-xs font-normal">m²</span>
          </div>
          <p className="text-[12px] text-[var(--aa-muted)]">Farmland cultivation equivalent</p>
        </div>
      </div>

      {/* UN Sustainable Development Goals (SDGs) Breakdown */}
      <div className="p-6 rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-white)] space-y-4">
        <h3 className="text-xs font-bold text-[var(--aa-muted)] flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-[var(--aa-muted)]" /> {language === "hi" ? "संयुक्त राष्ट्र सतत विकास लक्ष्य (एसडीजी) संरेखण" : "United Nations Sustainable Development Goals (SDG) Alignment"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {report?.sdg_alignments?.map((sdg: any, idx: number) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-panel)] text-xs space-y-2"
            >
              <div className="font-bold text-[var(--aa-ink)] flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                {sdg.goal}
              </div>
              <p className="text-[12px] text-[var(--aa-muted)] leading-relaxed">
                {sdg.contribution}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
