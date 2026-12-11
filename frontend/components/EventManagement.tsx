"use client";

import React, { useState, useEffect } from "react";
import {
  Calendar,
  Users,
  Building,
  PlusCircle,
  ArrowRight,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { fetchEvents, createEvent, fetchEventVenues } from "../lib/api";
import { Language, useLanguage, getTranslation } from "../lib/i18n";

interface EventManagementProps {
  onEventSelectedForPrediction?: (event: any) => void;
  onEventSelectedForSurplus?: (event: any) => void;
  language?: Language;
}

export const EventManagement: React.FC<EventManagementProps> = ({
  onEventSelectedForPrediction,
  onEventSelectedForSurplus,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const t = getTranslation(language);
  const [events, setEvents] = useState<any[]>([]);
  const [venues, setVenues] = useState<any[]>([]);
  const [selectedCityFilter, setSelectedCityFilter] = useState<string>("ALL");
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    event_name: "Grand Gala Reception — Sharma & Mehta",
    event_type: "WEDDING",
    expected_guests: 800,
    actual_guests: 670,
    food_prepared_meals: 850,
    menu_description: "North Indian Veg Buffet (Paneer Pasanda, Veg Dum Biryani, Dal Makhani, Tandoori Roti)",
    donor_id: "org-banquet-01",
  });

  const loadEventsAndVenues = async () => {
    try {
      setIsLoading(true);
      const [list, vList] = await Promise.all([
        fetchEvents(),
        fetchEventVenues().catch(() => [])
      ]);
      setEvents(list);
      setVenues(vList);
      if (vList.length > 0 && form.donor_id === "org-banquet-01") {
        setForm(prev => ({ ...prev, donor_id: vList[0].id }));
      }
    } catch (e: any) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEventsAndVenues();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      const res = await createEvent(form);
      setStatusMessage(`Event "${res.event_name}" created successfully!`);
      setIsCreating(false);
      await loadEventsAndVenues();
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (e: any) {
      setStatusMessage(`Error: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const cities = ["ALL", ...Array.from(new Set(events.map(e => e.donor_name ? (e.donor_name.includes("Haldwani") ? "Haldwani" : e.donor_name.includes("Nainital") ? "Nainital" : "Delhi NCR") : "Delhi NCR")))];

  const filteredEvents = selectedCityFilter === "ALL" 
    ? events 
    : events.filter(e => {
        const dName = e.donor_name || "";
        if (selectedCityFilter === "Haldwani") return dName.includes("Haldwani");
        if (selectedCityFilter === "Nainital") return dName.includes("Nainital");
        return !dName.includes("Haldwani") && !dName.includes("Nainital");
      });

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 sm:p-6">
      {/* Top Header */}
      <div className="tech-panel p-5 bg-surface border-darkBorder flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-primaryRed" />
            <h2 className="text-lg font-bold text-textPrimary tracking-tight font-sans">{language === "hi" ? "बैंक्वेट एवं कैटरिंग कार्यक्रम प्रबंधन" : "BANQUET & CATERING EVENT MANAGEMENT"}</h2>
          </div>
          <p className="text-xs text-textMuted mt-0.5">{language === "hi" ? "बड़ी सभाएं पंजीकृत करें, अपेक्षित बनाम वास्तविक उपस्थिति ट्रैक करें और अधिशेष का शीघ्र अनुमान लगाएं।" : "Register large gatherings, track expected vs actual guest turnout, and forecast surplus early."}</p>
        </div>

        <button
          onClick={() => setIsCreating(!isCreating)}
          className="flex items-center space-x-1.5 px-4 py-2 bg-primaryRed hover:bg-brightRed text-white text-xs font-bold transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{isCreating ? (language === "hi" ? "रद्द करें" : "CANCEL") : (language === "hi" ? "नया कार्यक्रम पंजीकृत करें" : "REGISTER NEW EVENT")}</span>
        </button>
      </div>

      {statusMessage && (
        <div className="tech-panel border-statusGreen/60 bg-[#0A1A12] p-4 text-xs text-statusGreen flex items-center space-x-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Event Creation Form */}
      {isCreating && (
        <form onSubmit={handleCreateSubmit} className="tech-panel p-5 bg-surface border-darkBorder space-y-4 animate-fadeIn">
          <div className="text-xs font-bold text-textPrimary border-b border-darkBorder pb-2">
            REGISTER NEW COMMERCIAL BANQUET / CATERING EVENT
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="text-textMuted block text-[12px] mb-1 font-bold">
                SELECT REGISTERED VENUE / HOST FACILITY ({venues.length} Facilities in Database)
              </label>
              <select
                value={form.donor_id}
                onChange={(e) => setForm({ ...form, donor_id: e.target.value })}
                className="w-full bg-surfaceHover border border-darkBorder p-2 text-textPrimary focus:outline-none focus:border-amber-500 text-xs"
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.city}, {v.state}) — Cap: {v.capacity_meals} Meals [{v.type}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-textMuted block text-[12px] mb-1">EVENT NAME</label>
              <input
                type="text"
                required
                value={form.event_name}
                onChange={(e) => setForm({ ...form, event_name: e.target.value })}
                className="w-full bg-surfaceHover border border-darkBorder p-2 text-textPrimary focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-textMuted block text-[12px] mb-1">EVENT CATEGORY</label>
              <select
                value={form.event_type}
                onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                className="w-full bg-surfaceHover border border-darkBorder p-2 text-textPrimary focus:outline-none focus:border-amber-500"
              >
                <option value="WEDDING">Wedding Reception</option>
                <option value="CORPORATE">Corporate Summit / Gala</option>
                <option value="BANQUET">Private Banquet</option>
                <option value="CANTEEN">Campus / Institutional Canteen</option>
              </select>
            </div>

            <div>
              <label className="text-textMuted block text-[12px] mb-1">EXPECTED GUESTS (RSVP)</label>
              <input
                type="number"
                required
                value={form.expected_guests}
                onChange={(e) => setForm({ ...form, expected_guests: Number(e.target.value) })}
                className="w-full bg-surfaceHover border border-darkBorder p-2 text-textPrimary focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-textMuted block text-[12px] mb-1">ACTUAL OBSERVED TURNOUT</label>
              <input
                type="number"
                required
                value={form.actual_guests}
                onChange={(e) => setForm({ ...form, actual_guests: Number(e.target.value) })}
                className="w-full bg-surfaceHover border border-darkBorder p-2 text-textPrimary focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-textMuted block text-[12px] mb-1">FOOD PREPARED (MEALS)</label>
              <input
                type="number"
                required
                value={form.food_prepared_meals}
                onChange={(e) => setForm({ ...form, food_prepared_meals: Number(e.target.value) })}
                className="w-full bg-surfaceHover border border-darkBorder p-2 text-textPrimary focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-textMuted block text-[12px] mb-1">MENU DESCRIPTION & BUFFER ITEMS</label>
              <input
                type="text"
                value={form.menu_description}
                onChange={(e) => setForm({ ...form, menu_description: e.target.value })}
                className="w-full bg-surfaceHover border border-darkBorder p-2 text-textPrimary focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-darkBorder">
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 bg-primaryRed hover:bg-brightRed text-white font-bold text-xs"
            >
              SAVE & INITIALIZE EVENT
            </button>
          </div>
        </form>
      )}

      {/* Events List Cards */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xs font-bold text-textPrimary">
            {language === "hi" ? "सक्रिय एवं निर्धारित बैंक्वेट सभाएं" : "ACTIVE & SCHEDULED BANQUET GATHERINGS"} ({filteredEvents.length})
          </h3>
          <div className="flex items-center space-x-1.5 text-xs">
            <span className="text-[12px] text-textMuted mr-1">FILTER REGION:</span>
            {["ALL", "Delhi NCR", "Haldwani", "Nainital"].map((city) => (
              <button
                key={city}
                onClick={() => setSelectedCityFilter(city)}
                className={`px-2.5 py-1 text-[12px] transition-colors border ${ selectedCityFilter === city ? "bg-primaryRed text-white border-primaryRed font-bold" : "bg-surface text-textMuted border-darkBorder hover:border-textSecondary" }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {filteredEvents.map((evt) => {
            const dropout = evt.expected_guests - evt.actual_guests;
            const bufferRatio = Math.round(((evt.food_prepared_meals - evt.actual_guests) / evt.expected_guests) * 100);

            return (
              <div key={evt.id} className="tech-panel p-5 bg-surface border-darkBorder space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[12px] font-bold px-2 py-0.5 bg-primaryRed/10 text-brightRed border border-primaryRed/30">
                        {evt.event_type}
                      </span>
                      <h4 className="font-sans font-bold text-base text-textPrimary">
                        {evt.event_name}
                      </h4>
                    </div>
                    <div className="text-xs text-textMuted mt-1">
                      Venue: <span className="text-textSecondary">{evt.donor_name}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => onEventSelectedForPrediction && onEventSelectedForPrediction(evt)}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-surfaceHover hover:bg-darkBorder text-[var(--text-secondary)] border border-darkBorder text-xs transition-colors"
                    >
                      
                      <span>PREDICT SURPLUS</span>
                    </button>

                    <button
                      onClick={() => onEventSelectedForSurplus && onEventSelectedForSurplus(evt)}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-primaryRed hover:bg-brightRed text-white text-xs font-bold transition-colors"
                    >
                      <span>REPORT SURPLUS</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-darkBorder/40 text-xs">
                  <div>
                    <span className="text-[12px] text-textMuted block">EXPECTED GUESTS</span>
                    <span className="text-base font-bold text-textPrimary">{evt.expected_guests}</span>
                  </div>
                  <div>
                    <span className="text-[12px] text-textMuted block">OBSERVED ATTENDANCE</span>
                    <span className="text-base font-bold text-[var(--text-secondary)]">{evt.actual_guests}</span>
                  </div>
                  <div>
                    <span className="text-[12px] text-textMuted block">FOOD PREPARED</span>
                    <span className="text-base font-bold text-textPrimary">{evt.food_prepared_meals} Meals</span>
                  </div>
                  <div>
                    <span className="text-[12px] text-textMuted block">GUEST DROPOUT SHORTFALL</span>
                    <span className="text-base font-bold text-brightRed">-{dropout} Guests</span>
                  </div>
                </div>

                {evt.menu_description && (
                  <div className="text-[12px] text-textMuted pt-1">
                    Buffet Menu: <span className="text-textSecondary">{evt.menu_description}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
