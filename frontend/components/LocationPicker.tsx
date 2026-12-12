"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  MapPin,
  ChevronDown,
  Search,
  X,
  Check,
  Globe2,
  Building2,
  Navigation,
  Landmark,
  Layers,
} from "lucide-react";
import { searchGeoLocations, fetchGeoRegions } from "../lib/api";

export interface GeoLocationItem {
  id: string;
  name: string;
  secondary_text?: string;
  type: "NATIONAL" | "REGION" | "STATE" | "DISTRICT" | "CITY" | "LOCALITY";
  state_name?: string;
  district?: string;
  city?: string;
  latitude: number;
  longitude: number;
  zoom: number;
  has_coverage: boolean;
}

export const DEFAULT_LOCATIONS: Record<string, GeoLocationItem> = {
  haldwani: {
    id: "haldwani",
    name: "Haldwani",
    secondary_text: "Uttarakhand · Kumaon Corridor",
    type: "CITY",
    state_name: "Uttarakhand",
    district: "Nainital",
    city: "Haldwani",
    latitude: 29.224,
    longitude: 79.528,
    zoom: 14,
    has_coverage: true,
  },
  nainital: {
    id: "nainital",
    name: "Nainital",
    secondary_text: "Uttarakhand · Lake District",
    type: "CITY",
    state_name: "Uttarakhand",
    district: "Nainital",
    city: "Nainital",
    latitude: 29.3919,
    longitude: 79.4542,
    zoom: 14,
    has_coverage: true,
  },
  "delhi-ncr": {
    id: "delhi-ncr",
    name: "Delhi NCR",
    secondary_text: "National Capital Region",
    type: "REGION",
    state_name: "Delhi / Haryana / UP",
    district: "NCR",
    city: "Delhi NCR",
    latitude: 28.5684,
    longitude: 77.2215,
    zoom: 11,
    has_coverage: true,
  },
  all: {
    id: "all",
    name: "All India",
    secondary_text: "Nationwide overview across all states",
    type: "NATIONAL",
    state_name: "India",
    district: "",
    city: "",
    latitude: 22.5937,
    longitude: 78.9629,
    zoom: 5,
    has_coverage: true,
  },
};

interface LocationPickerProps {
  value: GeoLocationItem | null;
  onChange: (location: GeoLocationItem) => void;
  className?: string;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onChange,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"hubs" | "states">("hubs");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeoLocationItem[]>([]);
  const [curatedRegions, setCuratedRegions] = useState<GeoLocationItem[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);

  const currentLocation = value || DEFAULT_LOCATIONS.haldwani;

  // Load curated regions and states once
  useEffect(() => {
    let mounted = true;
    fetchGeoRegions()
      .then((data) => {
        if (!mounted) return;
        if (data.curated_regions) {
          setCuratedRegions(data.curated_regions);
        }
        if (data.states_and_uts) {
          setStatesList(data.states_and_uts);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch curated geo regions", err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Handle click outside to close popover
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setFocusedIndex(-1);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery("");
      setSearchResults([]);
      setActiveTab("hubs");
    }
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await searchGeoLocations(trimmed);
        setSearchResults(Array.isArray(results) ? results : []);
      } catch (err) {
        console.error("Geo search failed", err);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 180);

    return () => clearTimeout(timeout);
  }, [searchQuery]);

  // Active items for keyboard navigation
  const visibleItems = useMemo(() => {
    if (searchQuery.trim()) {
      return searchResults;
    }
    if (activeTab === "states") {
      return statesList.map((st) => ({
        id: st.id,
        name: st.name,
        secondary_text: `${st.region || "State"} · Capital: ${st.capital}`,
        type: "STATE" as const,
        state_name: st.name,
        latitude:
          st.name === "Uttarakhand"
            ? 30.0668
            : st.name === "Delhi"
            ? 28.6139
            : 22.5937,
        longitude:
          st.name === "Uttarakhand"
            ? 79.0193
            : st.name === "Delhi"
            ? 77.209
            : 78.9629,
        zoom: 8,
        has_coverage: !!st.has_coverage,
      }));
    }
    return curatedRegions.length > 0
      ? curatedRegions
      : Object.values(DEFAULT_LOCATIONS);
  }, [searchQuery, searchResults, activeTab, statesList, curatedRegions]);

  const handleUseMyGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError("GPS is not supported on this device");
      return;
    }
    setIsLocatingGps(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingGps(false);
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        handleSelect({
          id: "gps-current",
          name: "My Phone GPS",
          secondary_text: `${lat.toFixed(3)}, ${lng.toFixed(3)} · Live Device Location`,
          type: "LOCALITY",
          state_name: "Live GPS",
          district: "Current Location",
          city: "Current Location",
          latitude: lat,
          longitude: lng,
          zoom: 14,
          has_coverage: true,
        });
      },
      (err) => {
        setIsLocatingGps(false);
        setGpsError(err.message || "Allow location permission to use phone GPS");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelect = (item: GeoLocationItem) => {
    onChange(item);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === "Enter" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex((prev) =>
        prev < visibleItems.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex((prev) =>
        prev > 0 ? prev - 1 : visibleItems.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < visibleItems.length) {
        handleSelect(visibleItems[focusedIndex]);
      }
    }
  };

  const getSubLabel = (item: GeoLocationItem) => {
    if (item.type === "NATIONAL") return "Nationwide";
    if (item.type === "LOCALITY") {
      return `${item.city || ""}${item.state_name ? " · " + item.state_name : ""}`;
    }
    if (item.state_name && item.state_name !== item.name) {
      return item.state_name;
    }
    return item.secondary_text || "India";
  };

  const getItemIcon = (type: string) => {
    switch (type) {
      case "NATIONAL":
        return <Globe2 className="w-4 h-4" />;
      case "STATE":
        return <Landmark className="w-4 h-4" />;
      case "CITY":
      case "REGION":
        return <Building2 className="w-4 h-4" />;
      default:
        return <Navigation className="w-4 h-4" />;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative inline-block text-left ${className}`}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button: Clean, comfortable 44px height, zero clipping */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Geographic location: ${currentLocation.name}. Press to open location picker.`}
        className="group relative flex items-center justify-between gap-1.5 sm:gap-2.5 min-h-[40px] sm:min-h-[44px] py-1 sm:py-1.5 px-2 sm:px-3 rounded-[12px] border border-[var(--aa-line)] bg-[var(--aa-surface)] hover:bg-[var(--aa-hover)] text-left transition-all duration-150 shadow-[var(--aa-control-shadow)] focus:outline-none focus:ring-2 focus:ring-[var(--aa-pink)] focus:border-transparent min-w-0 max-w-[136px] sm:min-w-[230px] sm:max-w-[300px]"
      >
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <div className="flex-shrink-0 w-6 h-6 sm:w-7 sm:h-7 rounded-[8px] bg-[var(--aa-hover)] text-[var(--aa-pink)] flex items-center justify-center transition-transform group-hover:scale-105">
            {currentLocation.type === "NATIONAL" ? (
              <Globe2 className="w-3.5 h-3.5" />
            ) : (
              <MapPin className="w-3.5 h-3.5" />
            )}
          </div>
          <div className="flex flex-col min-w-0 justify-center">
            <span className="text-[12px] sm:text-[13px] font-semibold leading-[16px] sm:leading-[18px] text-[var(--aa-ink)] truncate">
              {currentLocation.name}
            </span>
            <span className="hidden sm:block text-[11px] font-normal leading-[14px] text-[var(--text-muted)] truncate">
              {getSubLabel(currentLocation)}
            </span>
          </div>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 flex-shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[var(--aa-ink)]" : ""
          }`}
        />
      </button>

      {/* Popover Dropdown: Mobile-safe fixed inset on phones, anchored right on desktop */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Location selector"
          className="fixed inset-x-3 top-16 sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 w-auto sm:w-[420px] max-h-[75vh] sm:max-h-[500px] rounded-[16px] border border-[var(--aa-line)] bg-[var(--aa-surface)] shadow-2xl z-50 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Search Header */}
          <div className="p-3 border-b border-[var(--aa-line)] bg-[var(--aa-canvas)]/50 shrink-0">
            <button
              type="button"
              onClick={handleUseMyGps}
              disabled={isLocatingGps}
              className="w-full mb-2.5 h-10 px-3 rounded-[10px] border border-[var(--aa-pink)]/30 bg-[var(--aa-pink-soft)] text-[var(--aa-pink)] text-[12px] font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Navigation className={`w-3.5 h-3.5 ${isLocatingGps ? "animate-spin" : ""}`} />
              <span>{isLocatingGps ? "Detecting Phone GPS..." : "Use My Current Phone GPS"}</span>
            </button>
            {gpsError ? (
              <p className="text-[11px] text-rose-600 mb-2 px-1">{gpsError}</p>
            ) : null}
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, state, or locality..."
                className="w-full h-10 pl-9 pr-14 text-[13px] rounded-[10px] border border-[var(--aa-line)] bg-[var(--aa-surface)] text-[var(--aa-ink)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--aa-pink)] transition-shadow"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 p-1 text-[var(--text-muted)] hover:text-[var(--aa-ink)] rounded-full transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span className="absolute right-3 text-[10px] font-mono uppercase text-[var(--text-muted)] px-1.5 py-0.5 rounded border border-[var(--aa-line)] bg-[var(--aa-hover)]">
                  Esc
                </span>
              )}
            </div>

            {/* Segmented Tab Switcher (Only visible when not actively searching) */}
            {!searchQuery.trim() && (
              <div className="flex items-center gap-1 mt-2.5 p-1 rounded-[10px] bg-[var(--aa-hover)]">
                <button
                  type="button"
                  onClick={() => setActiveTab("hubs")}
                  className={`flex-1 py-1.5 px-3 text-[12px] font-medium rounded-[8px] transition-all ${
                    activeTab === "hubs"
                      ? "bg-[var(--aa-surface)] text-[var(--aa-ink)] shadow-xs font-semibold"
                      : "text-[var(--text-muted)] hover:text-[var(--aa-ink)]"
                  }`}
                >
                  Active Hubs
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("states")}
                  className={`flex-1 py-1.5 px-3 text-[12px] font-medium rounded-[8px] transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === "states"
                      ? "bg-[var(--aa-surface)] text-[var(--aa-ink)] shadow-xs font-semibold"
                      : "text-[var(--text-muted)] hover:text-[var(--aa-ink)]"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>All States ({statesList.length || 36})</span>
                </button>
              </div>
            )}
          </div>

          {/* Scrollable Items Container */}
          <div
            ref={listContainerRef}
            tabIndex={-1}
            className="flex-1 overflow-y-auto min-h-0 p-2 space-y-1 overscroll-contain divide-y divide-[var(--aa-line)]/30 focus:outline-none"
          >
            {isSearching ? (
              <div className="flex items-center justify-center py-12 text-[12px] text-[var(--text-muted)] gap-2">
                <div className="w-4 h-4 border-2 border-[var(--aa-pink)] border-t-transparent rounded-full animate-spin"></div>
                Searching locations...
              </div>
            ) : searchQuery.trim() ? (
              /* Search Results */
              searchResults.length > 0 ? (
                <div className="space-y-1">
                  <div className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                    Found {searchResults.length} location{searchResults.length !== 1 ? "s" : ""}
                  </div>
                  {searchResults.map((item, idx) => {
                    const isSelected = currentLocation.id === item.id;
                    const isFocused = focusedIndex === idx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item)}
                        onMouseEnter={() => setFocusedIndex(idx)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[10px] text-left transition-colors min-h-[50px] ${
                          isSelected
                            ? "bg-[var(--aa-pink-tint)]/60 text-[var(--aa-pink)]"
                            : isFocused
                            ? "bg-[var(--aa-hover)]"
                            : "hover:bg-[var(--aa-hover)]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-[8px] bg-[var(--aa-hover)] text-[var(--aa-ink)] flex items-center justify-center flex-shrink-0">
                            {getItemIcon(item.type)}
                          </div>
                          <div className="min-w-0 flex-1 leading-tight">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-medium text-[var(--aa-ink)] truncate">
                                {item.name}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded text-[var(--text-muted)] bg-[var(--aa-hover)] font-medium">
                                {item.type === "CITY"
                                  ? "City"
                                  : item.type === "STATE"
                                  ? "State"
                                  : item.type === "LOCALITY"
                                  ? "Locality"
                                  : "Region"}
                              </span>
                            </div>
                            <span className="text-[11px] text-[var(--text-muted)] truncate block mt-0.5">
                              {item.secondary_text || item.state_name}
                            </span>
                          </div>
                        </div>

                        {isSelected && (
                          <Check className="w-4 h-4 text-[var(--aa-pink)] ml-2 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 px-4 text-center">
                  <p className="text-[13px] font-medium text-[var(--aa-ink)]">
                    No matching location found
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    Try searching for Haldwani, Nainital, Delhi, or any state name.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="mt-3 text-[12px] font-medium text-[var(--aa-pink)] hover:underline"
                  >
                    View all locations
                  </button>
                </div>
              )
            ) : activeTab === "hubs" ? (
              /* Active Hubs & Nationwide View */
              <div className="space-y-3 pt-1">
                {/* Nationwide Overview */}
                <div>
                  <div className="px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    Overview
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelect(DEFAULT_LOCATIONS.all)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[10px] text-left transition-colors min-h-[50px] ${
                      currentLocation.id === "all"
                        ? "bg-[var(--aa-pink-tint)]/60 text-[var(--aa-pink)]"
                        : "hover:bg-[var(--aa-hover)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-[8px] bg-[var(--aa-hover)] text-[var(--aa-ink)] flex items-center justify-center flex-shrink-0">
                        <Globe2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 leading-tight">
                        <span className="text-[13px] font-semibold text-[var(--aa-ink)] block">
                          All India
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] block mt-0.5">
                          Nationwide overview across all regions
                        </span>
                      </div>
                    </div>
                    {currentLocation.id === "all" && (
                      <Check className="w-4 h-4 text-[var(--aa-pink)] ml-2 flex-shrink-0" />
                    )}
                  </button>
                </div>

                {/* Active Hubs List */}
                <div>
                  <div className="px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    Operational Corridors
                  </div>
                  <div className="space-y-0.5">
                    {(curatedRegions.length > 0
                      ? curatedRegions.filter((r) => r.id !== "all")
                      : [
                          DEFAULT_LOCATIONS.haldwani,
                          DEFAULT_LOCATIONS.nainital,
                          DEFAULT_LOCATIONS["delhi-ncr"],
                        ]
                    ).map((r) => {
                      const isSelected = currentLocation.id === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleSelect(r)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[10px] text-left transition-colors min-h-[50px] ${
                            isSelected
                              ? "bg-[var(--aa-pink-tint)]/60 text-[var(--aa-pink)]"
                              : "hover:bg-[var(--aa-hover)]"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-[8px] bg-[var(--aa-hover)] text-[var(--aa-pink)] flex items-center justify-center flex-shrink-0">
                              <MapPin className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 leading-tight">
                              <div className="flex items-center gap-2">
                                <span className="text-[13px] font-semibold text-[var(--aa-ink)]">
                                  {r.name}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-medium">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Live
                                </span>
                              </div>
                              <span className="text-[11px] text-[var(--text-muted)] truncate block mt-0.5">
                                {r.secondary_text}
                              </span>
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="w-4 h-4 text-[var(--aa-pink)] ml-2 flex-shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* States & UTs Tab (Clean List) */
              <div className="space-y-1 pt-1">
                <div className="px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)] flex items-center justify-between">
                  <span>States & Union Territories</span>
                  <span className="text-[10px] font-normal">36 Total</span>
                </div>
                <div className="space-y-0.5">
                  {statesList.map((st) => {
                    const isSelected = currentLocation.id === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          handleSelect({
                            id: st.id,
                            name: st.name,
                            secondary_text: `${st.region || "State"} · Capital: ${st.capital}`,
                            type: "STATE",
                            state_name: st.name,
                            latitude:
                              st.name === "Uttarakhand"
                                ? 30.0668
                                : st.name === "Delhi"
                                ? 28.6139
                                : 22.5937,
                            longitude:
                              st.name === "Uttarakhand"
                                ? 79.0193
                                : st.name === "Delhi"
                                ? 77.209
                                : 78.9629,
                            zoom: 8,
                            has_coverage: !!st.has_coverage,
                          })
                        }
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-[8px] text-left transition-colors min-h-[42px] ${
                          isSelected
                            ? "bg-[var(--aa-pink-tint)]/60 text-[var(--aa-pink)]"
                            : "hover:bg-[var(--aa-hover)]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-medium text-[var(--aa-ink)] truncate">
                              {st.name}
                            </span>
                            {st.has_coverage && (
                              <span className="text-[10px] text-emerald-600 font-medium">
                                Active
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[var(--text-muted)] truncate block">
                            {st.region} · Capital: {st.capital}
                          </span>
                        </div>

                        {isSelected && (
                          <Check className="w-4 h-4 text-[var(--aa-pink)] ml-2 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Clean, Honest Footer */}
          <div className="px-3 py-2 border-t border-[var(--aa-line)] bg-[var(--aa-canvas)]/40 shrink-0 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="truncate">
              Selected: <strong className="text-[var(--aa-ink)]">{currentLocation.name}</strong>
            </span>
            <span className="text-[10px] font-medium">
              36 States & UTs
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
