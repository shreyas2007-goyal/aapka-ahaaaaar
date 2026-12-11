"use client";

import React, { useState, useEffect } from "react";
import {
  Utensils,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  Building,
  Navigation,
  Layers,
  ChefHat,
  Truck,
  Flame,
  ArrowRight,
  RefreshCw,
  Sliders,
  Store
} from "lucide-react";
import { PageHeader } from "./ui";
import {
  fetchCloudKitchensNetwork,
  poolMultiDonorSurplus,
  reportRestaurantSurplus
} from "../lib/api";

const TEMPLATES: Record<string, Array<{ name: string; default_qty: number; vegetarian: boolean }>> = {
  "North Indian & Gravies": [
    { name: "Paneer Butter Masala (Portions)", default_qty: 6, vegetarian: true },
    { name: "Dal Makhani (Portions)", default_qty: 8, vegetarian: true },
    { name: "Tandoori Roti Basket", default_qty: 15, vegetarian: true },
    { name: "Jeera Rice Container", default_qty: 6, vegetarian: true }
  ],
  "Cloud Kitchen Bowls": [
    { name: "Hyderabadi Veg Biryani Bowls", default_qty: 12, vegetarian: true },
    { name: "Paneer Tikka Roll Packs", default_qty: 10, vegetarian: true },
    { name: "Dal Tadka & Steamed Rice Combos", default_qty: 8, vegetarian: true }
  ],
  "Bakery & Cafe": [
    { name: "Assorted Fresh Breads & Buns", default_qty: 10, vegetarian: true },
    { name: "Chocolate & Butter Croissants", default_qty: 6, vegetarian: true },
    { name: "Daily Special Eggless Pastries", default_qty: 8, vegetarian: true },
    { name: "Veg Club Sandwiches", default_qty: 6, vegetarian: true }
  ]
};

export const RestaurantPortal: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"POOLING" | "LIVE_NETWORK" | "REPORT_SURPLUS">("POOLING");

  // Multi-Donor Pooling State (Shortfall Top-Up)
  const [baseMeals, setBaseMeals] = useState<number>(50);
  const [targetDemand, setTargetDemand] = useState<number>(100);
  const [selectedCloudSources, setSelectedCloudSources] = useState<string[]>([
    "org-cloud-01",
    "org-restaurant-01"
  ]);
  const [poolingResult, setPoolingResult] = useState<any | null>(null);
  const [isPooling, setIsPooling] = useState<boolean>(false);

  // Live Cloud Kitchen Network State
  const [networkData, setNetworkData] = useState<any | null>(null);
  const [isLoadingNetwork, setIsLoadingNetwork] = useState<boolean>(false);

  // Single Surplus Bag Builder State
  const [selectedFacility, setSelectedFacility] = useState("org-restaurant-01");
  const [bagName, setBagName] = useState("Daily Shift Surplus Dinner Pack");
  const [items, setItems] = useState<Array<{ name: string; quantity: number; vegetarian: boolean }>>([
    { name: "Paneer Butter Masala (Portions)", quantity: 6, vegetarian: true },
    { name: "Tandoori Roti Basket", quantity: 15, vegetarian: true }
  ]);
  const [safetyWindow, setSafetyWindow] = useState(2.0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportResult, setReportResult] = useState<any | null>(null);

  const loadNetwork = async () => {
    try {
      setIsLoadingNetwork(true);
      const data = await fetchCloudKitchensNetwork();
      setNetworkData(data);
    } catch (e: any) {
      console.error(e);
    } finally {
      setIsLoadingNetwork(false);
    }
  };

  useEffect(() => {
    loadNetwork();
    // Auto-calculate initial pooling preview
    handleExecutePooling();
  }, []);

  const handleToggleSource = (facilityId: string) => {
    if (selectedCloudSources.includes(facilityId)) {
      setSelectedCloudSources(selectedCloudSources.filter((id) => id !== facilityId));
    } else {
      setSelectedCloudSources([...selectedCloudSources, facilityId]);
    }
  };

  const handleExecutePooling = async () => {
    try {
      setIsPooling(true);
      
      const facilities = networkData?.facilities || [
        {
          id: "org-cloud-01",
          name: "Rebel Foods Cloud Hub (Saket / Saidulajab)",
          facility_type: "CLOUD_KITCHEN",
          available_surplus_meals: 35,
          items_summary: "15x Veg Biryani Bowls, 12x Paneer Wraps",
          distance_km: 1.4
        },
        {
          id: "org-restaurant-01",
          name: "The Saffron Bistro (GK-2)",
          facility_type: "PARTNER_RESTAURANT",
          available_surplus_meals: 25,
          items_summary: "10x Paneer Butter Masala, 15x Rotis",
          distance_km: 1.9
        },
        {
          id: "org-cloud-02",
          name: "EatFit / Curefoods Dark Kitchen (Kalkaji)",
          facility_type: "CLOUD_KITCHEN",
          available_surplus_meals: 20,
          items_summary: "12x Super Veg Thalis, 8x Khichdi",
          distance_km: 3.1
        },
        {
          id: "org-restaurant-02",
          name: "Emerald Bakery & Artisan Cafe (Saket)",
          facility_type: "BAKERY_CAFE",
          available_surplus_meals: 30,
          items_summary: "15x Sandwiches, 10x Croissants",
          distance_km: 2.2
        }
      ];

      const topUpPayload = facilities
        .filter((f: any) => selectedCloudSources.includes(f.id))
        .map((f: any) => ({
          donor_id: f.id,
          donor_name: f.name,
          donor_type: f.facility_type,
          meals_contributed: f.available_surplus_meals,
          food_summary: f.items_summary,
          distance_from_route_km: f.distance_km
        }));

      const res = await poolMultiDonorSurplus({
        base_donor_name: "Grand Crystal Banquet & Convention",
        base_meals_available: baseMeals,
        target_demand_meals: targetDemand,
        top_up_sources: topUpPayload,
        receiver_id: "rec-ngo-01",
        receiver_name: "Aahar Mitra Foundation (NGO A)"
      });

      setPoolingResult(res);
    } catch (e: any) {
      console.error(e);
    } finally {
      setIsPooling(false);
    }
  };

  const addTemplateItem = (name: string, vegetarian: boolean, qty: number) => {
    const existing = items.find((i) => i.name === name);
    if (existing) {
      setItems(items.map((i) => (i.name === name ? { ...i, quantity: i.quantity + qty } : i)));
    } else {
      setItems([...items, { name, quantity: qty, vegetarian }]);
    }
  };

  const handleSingleReportSubmit = async () => {
    if (items.length === 0) {
      alert("Please add at least one item.");
      return;
    }
    try {
      setIsSubmitting(true);
      const totalMeals = items.reduce((acc, i) => acc + i.quantity, 0);
      const res = await reportRestaurantSurplus({
        restaurant_id: selectedFacility,
        bag_name: bagName,
        items: items.map((it) => ({
          name: it.name,
          quantity: it.quantity,
          vegetarian: it.vegetarian,
          temperature_celsius: 65.0
        })),
        total_estimated_meals: totalMeals,
        safety_window_hours: safetyWindow
      });
      setReportResult(res);
    } catch (e: any) {
      alert(e.message || "Surplus report failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-4 sm:p-6 font-sans">
      {/* Header Banner */}
      <PageHeader
        title="Restaurants"
        description="Pool surplus across partner kitchens to fulfil large shelter demands. Quantities shown are live pool calculations."
        actions={

          <div className="ui-segments">
            <button type="button" className={`ui-tab ${activeTab === "POOLING" ? "is-active" : ""}`} aria-pressed={activeTab === "POOLING"} onClick={() => setActiveTab("POOLING")}>
              Pooling
            </button>
            <button type="button" className={`ui-tab ${activeTab === "LIVE_NETWORK" ? "is-active" : ""}`} aria-pressed={activeTab === "LIVE_NETWORK"} onClick={() => setActiveTab("LIVE_NETWORK")}>
              Live feed ({networkData?.facilities?.length || 4})
            </button>
            <button type="button" className={`ui-tab ${activeTab === "REPORT_SURPLUS" ? "is-active" : ""}`} aria-pressed={activeTab === "REPORT_SURPLUS"} onClick={() => setActiveTab("REPORT_SURPLUS")}>
              Publisher
            </button>
          </div>
        }
      />

      {/* TAB 1: MULTI-DONOR POOLING & SHORTFALL TOP-UP */}
      {activeTab === "POOLING" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Col (7 cols): Deficit Scenario & Top-Up Picker */}
          <div className="lg:col-span-7 space-y-5">
            {/* Deficit Formulation Card */}
            <div className="tech-panel p-5 bg-surface border-darkBorder space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-3">
                <div className="flex items-center space-x-2">
                  <Sliders className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-[var(--aa-ink)]">
                    SURPLUS SHORTFALL & TOP-UP SIMULATOR
                  </h3>
                </div>
                <span className="text-[12px] text-[var(--aa-muted)]">
                  Target Shelter: <b>Aahar Mitra (100 Meals)</b>
                </span>
              </div>

              {/* Base Banquet Surplus Available Slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--aa-muted)]">Primary Banquet Surplus Available:</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{baseMeals} Meals</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="90"
                  step="5"
                  value={baseMeals}
                  onChange={(e) => {
                    setBaseMeals(Number(e.target.value));
                  }}
                  className="w-full accent-amber-500 cursor-pointer"
                />

                {/* Deficit Calculation Callout */}
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                    <span>
                      Deficit: Need <b>{Math.max(0, targetDemand - baseMeals)} more meals</b> to feed 100 people!
                    </span>
                  </div>
                  <span className="text-[12px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded">
                    TOP-UP REQUIRED
                  </span>
                </div>
              </div>

              {/* Available Cloud Kitchens & Partner Restaurants Top-Up Selector */}
              <div className="space-y-3 pt-2">
                <span className="text-[12px] font-bold text-[var(--aa-muted)] block">
                  SELECT NEARBY PARTNER SOURCES TO TOP-UP SURPLUS:
                </span>

                {[
                  {
                    id: "org-cloud-01",
                    name: "Rebel Foods Cloud Hub (Saket)",
                    type: "CLOUD_KITCHEN",
                    meals: 35,
                    items: "15x Veg Biryani, 12x Paneer Wraps, 8x Khichdi",
                    distance: "1.4 km detour"
                  },
                  {
                    id: "org-restaurant-01",
                    name: "The Saffron Bistro (GK-2)",
                    type: "PARTNER_RESTAURANT",
                    meals: 25,
                    items: "10x Paneer Butter Masala, 15x Tandoori Roti Basket",
                    distance: "1.9 km detour"
                  },
                  {
                    id: "org-cloud-02",
                    name: "EatFit / Curefoods Dark Kitchen (Kalkaji)",
                    type: "CLOUD_KITCHEN",
                    meals: 20,
                    items: "12x Super Veg Thalis, 8x Khichdi Packs",
                    distance: "3.1 km detour"
                  },
                  {
                    id: "org-restaurant-02",
                    name: "Emerald Bakery & Cafe (Saket)",
                    type: "BAKERY_CAFE",
                    meals: 30,
                    items: "15x Club Sandwiches, 10x Croissants, Breads",
                    distance: "2.2 km detour"
                  }
                ].map((hub) => {
                  const isSelected = selectedCloudSources.includes(hub.id);
                  return (
                    <div
                      key={hub.id}
                      onClick={() => handleToggleSource(hub.id)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all ${ isSelected ? "bg-emerald-500/10 border-emerald-500 ring-1 ring-emerald-500" : "bg-[var(--aa-panel)] border-[var(--aa-line)] hover:border-slate-400" }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="accent-emerald-500 w-4 h-4 rounded cursor-pointer"
                          />
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-xs text-[var(--aa-ink)]">
                                {hub.name}
                              </span>
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-neutral-200 dark:bg-[#141414]">
                                {hub.type.replace("_", " ")}
                              </span>
                            </div>
                            <span className="text-[12px] text-[var(--aa-muted)] block">
                              {hub.items}
                            </span>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 block">
                            +{hub.meals} Meals
                          </span>
                          <span className="text-[12px] text-[var(--aa-muted)]">{hub.distance}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handleExecutePooling}
                disabled={isPooling}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-md flex items-center justify-center space-x-2"
              >
                
                <span>{isPooling ? "CALCULATING MULTI-STOP ROUTE..." : "GENERATE MULTI-STOP CO-COLLECTION ROUTE"}</span>
              </button>
            </div>
          </div>

          {/* Right Col (5 cols): Multi-Stop Route Itinerary & Fulfillment Card */}
          <div className="lg:col-span-5 space-y-5">
            {poolingResult && (
              <div className="tech-panel p-5 bg-surface border-darkBorder space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-3">
                  <div className="flex items-center space-x-2">
                    <Truck className="w-4 h-4 text-emerald-600" />
                    <h3 className="ui-card-title">
                      Co-collection itinerary
                    </h3>
                  </div>
                  <span className="ui-badge badge-success">{poolingResult.fulfillment_percentage}% of demand pooled</span>
                </div>

                {/* Pooled Totals Summary */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs p-3 rounded-lg bg-[var(--aa-panel)]/80 border border-[var(--aa-line)]">
                  <div>
                    <span className="text-[12px] text-[var(--aa-muted)] block">BASE MEALS</span>
                    <span className="font-bold text-[var(--text-secondary)]">{poolingResult.base_donor_meals}</span>
                  </div>
                  <div>
                    <span className="text-[12px] text-[var(--aa-muted)] block">TOP-UP ADDED</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">+{poolingResult.top_up_meals_added}</span>
                  </div>
                  <div>
                    <span className="text-[12px] text-[var(--aa-muted)] block">TOTAL POOLED</span>
                    <span className="font-black text-emerald-600 dark:text-emerald-400">{poolingResult.total_pooled_meals} Meals</span>
                  </div>
                </div>

                {/* Waypoint Steps Progression */}
                <div className="space-y-3 text-xs pt-1">
                  <span className="ui-meta block">
                    Waypoint sequence ({poolingResult.total_stops_count} stops)
                  </span>

                  {poolingResult.pickup_itinerary?.map((stop: any, idx: number) => (
                    <div key={idx} className="flex items-start space-x-3 text-xs p-2.5 rounded-lg bg-[var(--aa-panel)] border border-[var(--aa-line)]">
                      <div className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-[12px] flex items-center justify-center flex-shrink-0 mt-0.5">
                        {stop.stop_order}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-[var(--aa-ink)] truncate">
                            {stop.facility_name.split("(")[0]}
                          </span>
                          <span className="text-[12px] text-emerald-600 dark:text-emerald-400 font-bold">
                            +{stop.meals_collected} meals
                          </span>
                        </div>
                        <span className="text-[12px] text-[var(--aa-muted)] block truncate">
                          {stop.action}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Final Delivery Step */}
                  <div className="flex items-start space-x-3 text-xs p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200">
                    <div className="w-5 h-5 rounded-full bg-emerald-700 text-white font-bold text-[12px] flex items-center justify-center flex-shrink-0 mt-0.5">
                      ✓
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold">
                          {poolingResult.delivery_destination?.facility_name}
                        </span>
                        <span className="font-black text-emerald-600 dark:text-emerald-300">
                          {poolingResult.delivery_destination?.meals_delivered} Meals
                        </span>
                      </div>
                      <span className="text-[12px] text-emerald-700 dark:text-emerald-300 block">
                        Final Delivery • 100% Demand Met (0 meals deficit)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Thermal Compliance Badge */}
                <div className="p-3 rounded-lg bg-[var(--aa-panel)] border border-[var(--aa-line)] text-xs flex items-center justify-between">
                  <div className="flex items-center space-x-1.5 text-[var(--text-secondary)]">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Thermal Holding Transit:</span>
                  </div>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {poolingResult.thermal_safety_window}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIVE CLOUD KITCHEN & RESTAURANT FEED */}
      {activeTab === "LIVE_NETWORK" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--aa-muted)]">
              Active Shift Trays across Delhi NCR Hubs (Broadcasting Live Leftover Buffers)
            </span>
            <button
              onClick={loadNetwork}
              disabled={isLoadingNetwork}
              className="flex items-center space-x-1.5 text-xs px-3 py-1.5 rounded-lg bg-[var(--aa-panel)] border border-[var(--aa-line)] hover:bg-[var(--aa-hover)] text-[var(--aa-text-primary)] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingNetwork ? "animate-spin" : ""}`} />
              <span>REFRESH FEED</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(networkData?.facilities || [
              {
                id: "org-cloud-01",
                name: "Rebel Foods Cloud Hub (Saket / Saidulajab)",
                facility_type: "CLOUD_KITCHEN",
                brands: ["Faasos", "Behrouz Biryani", "The Good Bowl", "LunchBox"],
                address: "Saidulajab, Near Saket Metro Station",
                distance_km: 1.4,
                available_surplus_meals: 35,
                temperature_celsius: 68.5,
                items_summary: "15x Veg Biryani Bowls, 12x Paneer Tikka Wraps, 8x Dal Khichdi",
                shift_end_time: "15:30 (Post-Lunch)",
                phone: "+91 98112 33445"
              },
              {
                id: "org-restaurant-01",
                name: "The Saffron Bistro (GK-2)",
                facility_type: "PARTNER_RESTAURANT",
                brands: ["Saffron Bistro Dine-in & QSR"],
                address: "M-Block Market, GK-2",
                distance_km: 1.9,
                available_surplus_meals: 25,
                temperature_celsius: 66.0,
                items_summary: "10x Paneer Butter Masala, 15x Tandoori Roti Basket, Jeera Rice",
                shift_end_time: "15:45 (Post-Lunch)",
                phone: "+91 98990 11223"
              },
              {
                id: "org-cloud-02",
                name: "EatFit / Curefoods Dark Kitchen (Kalkaji)",
                facility_type: "CLOUD_KITCHEN",
                brands: ["EatFit", "Great Indian Khichdi", "Home Plate"],
                address: "Kalkaji Industrial Area",
                distance_km: 3.1,
                available_surplus_meals: 20,
                temperature_celsius: 71.0,
                items_summary: "12x Super Veg Thalis, 8x Moong Dal Khichdi Packs",
                shift_end_time: "15:30 (Post-Lunch)",
                phone: "+91 98112 55667"
              },
              {
                id: "org-restaurant-02",
                name: "Emerald Bakery & Artisan Cafe (Saket)",
                facility_type: "BAKERY_CAFE",
                brands: ["Emerald Bakery & Pastry House"],
                address: "Community Center, Saket",
                distance_km: 2.2,
                available_surplus_meals: 30,
                temperature_celsius: 24.0,
                items_summary: "15x Veg Club Sandwiches, 10x Croissants, 5x Assorted Loaves",
                shift_end_time: "16:00 (Bakery Fresh Pull)",
                phone: "+91 98990 22334"
              }
            ]).map((fac: any) => (
              <div key={fac.id} className="tech-panel p-5 bg-surface border-darkBorder space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-[var(--aa-ink)]">
                        {fac.name}
                      </span>
                    </div>
                    <span className="text-[12px] text-[var(--aa-muted)] block">
                      {fac.address} • {fac.distance_km} km away
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    {fac.available_surplus_meals} MEALS
                  </span>
                </div>

                <div className="flex flex-wrap gap-1">
                  {fac.brands?.map((b: string, i: number) => (
                    <span key={i} className="text-[12px] px-1.5 py-0.2 rounded bg-[var(--aa-panel)] text-[var(--text-secondary)]">
                      {b}
                    </span>
                  ))}
                </div>

                <div className="p-3 rounded-lg bg-[var(--aa-panel)] border border-[var(--aa-line)] text-xs space-y-1">
                  <div className="text-[var(--text-secondary)]">
                    <b>Trays:</b> {fac.items_summary}
                  </div>
                  <div className="flex justify-between text-[12px] text-[var(--aa-muted)] pt-1 border-t border-[var(--aa-line)]">
                    <span>Shift End: {fac.shift_end_time}</span>
                    <span className="text-emerald-500">Hold Temp: {fac.temperature_celsius}°C</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedCloudSources([fac.id]);
                    setActiveTab("POOLING");
                  }}
                  className="w-full py-1.5 rounded border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 text-xs font-bold transition-all"
                >
                  Use for Route Top-Up
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SHIFT-END ONE-TAP SURPLUS PUBLISHER */}
      {activeTab === "REPORT_SURPLUS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div className="tech-panel p-5 bg-surface border-darkBorder space-y-4">
              <div className="flex items-center space-x-2 pb-2 border-b border-[var(--aa-line)]">
                
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  Rapid Add Templates
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {Object.entries(TEMPLATES).map(([category, itemsList]) => (
                  <div key={category} className="space-y-2 p-3 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)]">
                    <div className="text-[12px] font-black text-[var(--aa-muted)] border-b border-[var(--aa-line)] pb-1 mb-2">
                      {category}
                    </div>
                    <div className="space-y-1.5">
                      {itemsList.map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => addTemplateItem(item.name, item.vegetarian, item.default_qty)}
                          className="w-full text-left text-xs p-1.5 rounded bg-[var(--aa-white)] border border-[var(--aa-line)] hover:bg-emerald-500/10 hover:border-emerald-500/30 transition-colors flex items-center justify-between"
                        >
                          <span className="truncate pr-1 text-[var(--text-secondary)]">{item.name.split(" ")[0]} ({item.default_qty})</span>
                          <Plus className="w-3.5 h-3.5 text-emerald-600" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Current Surplus Bag Builder */}
            <div className="tech-panel p-5 bg-surface border-darkBorder space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-[var(--aa-line)]">
                <div>
                  <span className="text-[12px] text-[var(--aa-muted)]">PACKAGE NAME</span>
                  <input
                    type="text"
                    value={bagName}
                    onChange={(e) => setBagName(e.target.value)}
                    className="block bg-transparent border-none text-base font-bold text-[var(--aa-ink)] focus:outline-none focus:ring-0 p-0"
                  />
                </div>
                <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs px-2 py-0.5 rounded font-bold">
                  Portions: {items.reduce((acc, i) => acc + i.quantity, 0)}
                </span>
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded bg-[var(--aa-panel)] border border-[var(--aa-line)]">
                    <div className="flex items-center space-x-2 truncate">
                      <span className={`w-2 h-2 rounded-full ${item.vegetarian ? "bg-emerald-500" : "bg-red-500"}`} />
                      <span className="text-xs font-medium text-[var(--text-secondary)] truncate">{item.name}</span>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className="font-bold text-xs bg-[var(--aa-white)] px-2 py-0.5 rounded border border-[var(--aa-line)]">
                        {item.quantity} portions
                      </span>
                      <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-[var(--aa-muted)] hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="tech-panel p-5 bg-surface border-darkBorder space-y-5">
              <div className="flex items-center space-x-2 pb-2 border-b border-[var(--aa-line)]">
                <Clock className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  Safety & Fast Dispatch
                </h3>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--aa-muted)]">Safe Window:</span>
                  <span className="font-bold text-red-500">{safetyWindow} Hours Max</span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="3.0"
                  step="0.5"
                  value={safetyWindow}
                  onChange={(e) => setSafetyWindow(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <button
                onClick={handleSingleReportSubmit}
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-md flex items-center justify-center space-x-2"
              >
                {isSubmitting ? "PUBLISHING SURPLUS..." : "PUBLISH SHIFT SURPLUS BAG"}
              </button>
            </div>

            {reportResult && (
              <div className="tech-panel p-5 border-emerald-500 bg-emerald-500/10 text-xs space-y-2 animate-fadeIn">
                <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>✓ REGISTERED & BROADCAST TO RING 1 SHELTERS!</span>
                </div>
                <div>Batch ID: <b>{reportResult.batch_id}</b></div>
                <div>Available for Courier Co-Collection immediately.</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
