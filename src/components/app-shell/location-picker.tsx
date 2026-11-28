"use client";

import React, { useState } from "react";
import { Loader2, MapPin, Navigation, Search } from "lucide-react";
import type { GeocodedLocation } from "@/types/air-quality";
import type { HouseholdLocation } from "@/types/household";
import { QUICK_INDIAN_CITIES } from "@/lib/air-quality/providers/open-meteo-geocode";

interface LocationPickerProps {
  currentLocation: HouseholdLocation | null;
  onSelect: (location: HouseholdLocation) => void;
}

export function LocationPicker({ currentLocation, onSelect }: LocationPickerProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodedLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchWarning, setSearchWarning] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError("Enter at least 2 characters (city, town, or 6-digit PIN).");
      return;
    }

    setSearching(true);
    setSearchError(null);
    setSearchWarning(null);
    setHasSearched(true);

    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
      });
      const data: unknown = await res.json();
      const payload =
        data && typeof data === "object" && !Array.isArray(data)
          ? (data as { error?: unknown; results?: GeocodedLocation[]; warning?: unknown })
          : {};
      if (!res.ok) {
        throw new Error(
          typeof payload.error === "string" ? payload.error : "Location search failed."
        );
      }
      setResults(Array.isArray(payload.results) ? payload.results : []);
      setSearchWarning(typeof payload.warning === "string" ? payload.warning : null);
    } catch (err) {
      setResults([]);
      setSearchError(
        err instanceof Error ? err.message : "Could not search locations right now."
      );
    } finally {
      setSearching(false);
    }
  }

  function handleBrowserGeolocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Browser geolocation is unavailable on this device. Use city search instead.");
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 1000) / 1000;
        const lon = Math.round(pos.coords.longitude * 1000) / 1000;
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
        setGeoLoading(false);
        onSelect({
          label: `Approximate area (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
          latitude: lat,
          longitude: lon,
          timezone: tz,
          source: "browser_geolocation",
        });
      },
      () => {
        setGeoLoading(false);
        setGeoError(
          "Location permission was not granted. You can search any city or PIN manually below."
        );
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  function chooseCandidate(candidate: GeocodedLocation) {
    onSelect({
      label: candidate.label,
      admin1: candidate.admin1,
      countryCode: candidate.countryCode,
      latitude: candidate.latitude,
      longitude: candidate.longitude,
      timezone: candidate.timezone,
      source: candidate.source === "preset" ? "preset" : "manual_search",
    });
  }

  return (
    <div className="space-y-5">
      {currentLocation && (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Selected location
          </p>
          <p className="mt-0.5 font-semibold text-[var(--ink)]">{currentLocation.label}</p>
        </div>
      )}

      <form onSubmit={handleSearch} className="space-y-2">
        <label
          htmlFor="location-search-input"
          className="block text-sm font-semibold text-[var(--ink)]"
        >
          Search city, locality, or Indian PIN code
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              id="location-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Delhi, Gurugram, Lucknow, 110001"
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-hover)] disabled:opacity-60"
          >
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Search</span>
          </button>
        </div>
        <p className="text-xs text-[var(--ink-muted)]">
          Manual city search works without granting browser location permission. Coordinates stay on your device and are only sent to fetch air context.
        </p>
      </form>

      {searchError && (
        <div
          role="alert"
          className="rounded-xl border border-[#dfaba7] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {searchError}
        </div>
      )}

      {searchWarning && (
        <div className="rounded-xl border border-[#e0ba85] bg-[var(--caution-soft)] px-4 py-3 text-xs text-[var(--caution)]">
          {searchWarning}
        </div>
      )}

      {hasSearched && !searching && results.length === 0 && !searchError && (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--ink-muted)]">
          No matching city or PIN found for “{query.trim()}”. Try searching your city name (e.g., Delhi, Patna, Mumbai) or pick one below.
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Search matches
          </p>
          <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => chooseCandidate(item)}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-[var(--surface-soft)]"
                >
                  <span className="flex items-center gap-2.5">
                    <MapPin className="h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                    <span>
                      <span className="block font-semibold text-[var(--ink)]">{item.label}</span>
                      <span className="block text-xs text-[var(--ink-muted)]">
                        {item.timezone} · {item.latitude.toFixed(2)}°, {item.longitude.toFixed(2)}°
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[var(--brand)]">
                    Select
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
          Quick Indian cities (fetches live Open-Meteo data)
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_INDIAN_CITIES.map((city) => {
            const active = currentLocation?.label === city.label;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => chooseCandidate(city)}
                className={`min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-soft)]"
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--line)] pt-4">
        <button
          type="button"
          onClick={handleBrowserGeolocation}
          disabled={geoLoading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-soft)] disabled:opacity-60"
        >
          {geoLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" aria-hidden="true" />
          ) : (
            <Navigation className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          )}
          <span>Use approximate browser location (optional)</span>
        </button>
        {geoError && (
          <p role="alert" className="mt-2 text-xs text-[var(--caution)]">
            {geoError}
          </p>
        )}
      </div>
    </div>
  );
}
