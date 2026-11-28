"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import type { AirContextBundle } from "@/types/air-quality";
import type { DeterministicPlanResult } from "@/types/recommendations";
import type { UIStrings } from "@/lib/i18n/strings";
import { ProvenanceBadge } from "@/components/air-quality/provenance-badge";
import { HourlyTrendChart } from "@/components/air-quality/hourly-trend-chart";
import { formatAgeLabel, formatLocalDateTime } from "@/lib/utils/format";

interface AirSourcesGridProps {
  airContext: AirContextBundle;
  deterministicPlan: DeterministicPlanResult;
  officialAqiUnavailableLabel: UIStrings["officialAqiUnavailable"];
}

export function AirSourcesGrid({
  airContext,
  deterministicPlan,
  officialAqiUnavailableLabel,
}: AirSourcesGridProps) {
  const [provenanceOpen, setProvenanceOpen] = useState(false);

  const pm25Model = airContext.modelCurrentReadings.find((r) => r.pollutant === "PM2.5");
  const pm10Model = airContext.modelCurrentReadings.find((r) => r.pollutant === "PM10");
  const pm25Station = airContext.stationObservations.find((r) => r.pollutant === "PM2.5");
  const featuredStation = pm25Station ?? airContext.stationObservations[0];

  return (
    <section
      aria-label="Air-quality context and provenance"
      className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6"
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Distinct Source Pillars */}
        <div className="space-y-4 lg:col-span-5">
          {/* 1. Official CPCB AQI status */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                Official CPCB AQI
              </span>
              <ProvenanceBadge
                kind={
                  airContext.officialAqi.status === "available"
                    ? airContext.officialAqi.kind
                    : "unavailable"
                }
                quality={airContext.officialAqi.quality}
              />
            </div>

            {airContext.officialAqi.status === "available" ? (
              <div className="mt-2">
                <p className="text-3xl font-bold text-[var(--ink)] tabular-nums">
                  {airContext.officialAqi.aqiValue}{" "}
                  <span className="text-base font-semibold text-[var(--danger)]">
                    · {airContext.officialAqi.band}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Prominent: {airContext.officialAqi.prominentPollutant ?? "PM2.5"} · Updated{" "}
                  {formatLocalDateTime(
                    airContext.officialAqi.observedAt,
                    airContext.timezone
                  )}
                </p>
              </div>
            ) : (
              <div className="mt-2 space-y-1">
                <p className="text-base font-bold text-[var(--ink)]">
                  {officialAqiUnavailableLabel}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  {airContext.officialAqi.reasonUnavailable ??
                    "No live composite CPCB AQI index connected. Never substituted with US AQI or model output."}
                </p>
              </div>
            )}
          </div>

          {/* 2. Station Observation (if OGD configured or Demo Severe/Stale) */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                Station telemetry (pollutant-specific)
              </span>
              {featuredStation ? (
                <ProvenanceBadge
                  kind={featuredStation.kind}
                  quality={featuredStation.quality}
                  compact
                />
              ) : (
                <ProvenanceBadge kind="unavailable" />
              )}
            </div>

            {featuredStation ? (
              <div className="mt-2 space-y-1">
                <p className="text-2xl font-bold text-[var(--ink)] tabular-nums">
                  {featuredStation.value}{" "}
                  <span className="text-sm font-medium text-[var(--ink-muted)]">
                    {featuredStation.unit} {featuredStation.pollutant}
                  </span>
                </p>
                <p className="text-xs font-medium text-[var(--ink)]">
                  {featuredStation.stationName}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Observed{" "}
                  {formatLocalDateTime(
                    featuredStation.observedAt,
                    airContext.timezone
                  )}{" "}
                  ({formatAgeLabel(featuredStation.observedAt)})
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  {featuredStation.limitationNote}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                No station pollutant records loaded. Optional{" "}
                <code className="rounded bg-[var(--surface-soft)] px-1 py-0.5 text-[11px]">
                  DATA_GOV_IN_API_KEY
                </code>{" "}
                enables server-side CPCB/OGD station readings.
              </p>
            )}
          </div>

          {/* 3. Modelled Forecast Snapshot */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                Modelled context (Open-Meteo CAMS)
              </span>
              {airContext.forecastMetadata ? (
                <ProvenanceBadge
                  kind={airContext.forecastMetadata.kind}
                  quality={airContext.forecastMetadata.quality}
                  compact
                />
              ) : (
                <ProvenanceBadge kind="unavailable" />
              )}
            </div>

            {pm25Model ? (
              <div className="mt-2 space-y-1">
                <div className="flex flex-wrap items-baseline gap-4 tabular-nums">
                  <p className="text-2xl font-bold text-[var(--ink)]">
                    {pm25Model.value}{" "}
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      {pm25Model.unit} PM2.5
                    </span>
                  </p>
                  {pm10Model && (
                    <p className="text-base font-semibold text-[var(--ink-muted)]">
                      {pm10Model.value} {pm10Model.unit} PM10
                    </p>
                  )}
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  Forecast for{" "}
                  {formatLocalDateTime(pm25Model.forecastFor, airContext.timezone)}
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  {pm25Model.spatialResolution}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                Modelled pollutant values are currently unavailable.
              </p>
            )}
          </div>
        </div>

        {/* Right: Hourly Trend Chart + Provenance Drawer */}
        <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
          <HourlyTrendChart
            points={airContext.hourlyForecast}
            isDemo={airContext.isDemo}
            isStale={airContext.forecastMetadata?.quality === "stale"}
            bestWindowLabel={deterministicPlan.bestVentilationWindow.windowLabel}
          />

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-xs">
            <button
              type="button"
              onClick={() => setProvenanceOpen((v) => !v)}
              aria-expanded={provenanceOpen}
              aria-controls="source-provenance-panel"
              className="flex min-h-[40px] w-full items-center justify-between gap-2 text-left font-semibold text-[var(--ink)]"
            >
              <span>Source provenance, averaging periods & data limits</span>
              {provenanceOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            {provenanceOpen && (
              <div
                id="source-provenance-panel"
                className="mt-3 space-y-2 border-t border-[var(--line)] pt-2.5 text-[var(--ink-muted)]"
              >
                <p>
                  • <strong>Model vs Official AQI:</strong> Open-Meteo/CAMS forecasts (~45 km global / ~11 km European grid) show time-of-day trends only. They are never converted into India CPCB AQI categories.
                </p>
                <p>
                  • <strong>WHO Guideline context:</strong> WHO 2021 values (PM2.5 15 µg/m³ 24-hour, 5 µg/m³ annual) apply to 24-hour or annual averages—not single hourly samples.
                </p>
                <p>
                  • <strong>Freshness policy:</strong> Station observations older than 3 hours and forecasts older than 6 hours are flagged as stale.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href="https://open-meteo.com/en/docs/air-quality-api"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] hover:underline"
                  >
                    <span>Open-Meteo AQ Docs</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href="https://cpcbccr.com/ccr_docs/About_AQI.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] hover:underline"
                  >
                    <span>CPCB National AQI</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
