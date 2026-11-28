"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FlaskConical,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import type { DemoScenarioId } from "@/types/air-quality";
import type { AssistantApiResult } from "@/types/assistant";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { SetupWizard } from "@/components/onboarding/setup-wizard";
import { ProvenanceBadge } from "@/components/air-quality/provenance-badge";
import { HourlyTrendChart } from "@/components/air-quality/hourly-trend-chart";
import { ActionCard } from "@/components/action-plan/action-card";
import { formatAgeLabel, formatLocalDateTime } from "@/lib/utils/format";
import { toMinimalHouseholdContext } from "@/lib/storage/local-store";

export function TodayDashboard() {
  const {
    hydrated,
    profile,
    strings,
    scenario,
    airContext,
    airLoading,
    airError,
    deterministicPlan,
    impactSummary,
    setScenario,
    setLocationModalOpen,
    refreshAirContext,
  } = useSaansathi();

  const [provenanceOpen, setProvenanceOpen] = useState(false);
  const [aiResult, setAiResult] = useState<AssistantApiResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading Saansathi">
        <div className="h-24 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />
        <div className="h-56 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />
        <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />
      </div>
    );
  }

  if (!profile.setupCompleted || !profile.location) {
    return <SetupWizard mode="onboarding" />;
  }

  async function requestGeminiPersonalisation() {
    if (!airContext) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "daily_plan",
          household: toMinimalHouseholdContext(profile),
          airContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to generate summary.");
      }
      setAiResult(data as AssistantApiResult);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Assistant request failed.");
    } finally {
      setAiLoading(false);
    }
  }

  const pm25Model = airContext?.modelCurrentReadings.find((r) => r.pollutant === "PM2.5");
  const pm10Model = airContext?.modelCurrentReadings.find((r) => r.pollutant === "PM10");
  const pm25Station = airContext?.stationObservations.find((r) => r.pollutant === "PM2.5");
  const primaryStation = airContext?.stationObservations[0];

  const postureBorder =
    deterministicPlan?.safetyPosture === "severe_advisory"
      ? "border-[#cf7874] bg-[var(--danger-soft)]"
      : deterministicPlan?.safetyPosture === "high_pollution_caution" ||
          deterministicPlan?.safetyPosture === "unverified_conditions"
        ? "border-[#deb276] bg-[var(--caution-soft)]"
        : "border-[#9bc5b1] bg-[var(--surface-soft)]";

  return (
    <div className="space-y-6">
      {/* Top Location & Scenario Bar */}
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
            {strings.todayGreeting}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
              {profile.location.label.split(",")[0]}
            </h1>
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
            >
              <MapPin className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
              <span>{strings.changeLocation}</span>
            </button>
          </div>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            {profile.location.label}
            {airContext
              ? ` · Retrieved ${formatLocalDateTime(airContext.retrievedAt, airContext.timezone)}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="scenario-switcher" className="sr-only">
            Data mode or demo scenario
          </label>
          <select
            id="scenario-switcher"
            value={scenario}
            onChange={(e) => {
              setAiResult(null);
              setScenario(e.target.value as DemoScenarioId);
            }}
            className="min-h-[40px] max-w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)]"
          >
            <option value="live">Live sources (Open-Meteo + optional OGD)</option>
            <option value="demo_severe_delhi">Demo: Severe Winter Smog Advisory</option>
            <option value="demo_moderate_haze">Demo: Modelled-only Haze</option>
            <option value="demo_stale_outage">Demo: Stale Station & Outage</option>
          </select>

          <button
            type="button"
            onClick={() => void refreshAirContext()}
            disabled={airLoading}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${airLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{strings.refreshData}</span>
          </button>
        </div>
      </header>

      {/* Error State (never disguised as live data) */}
      {airError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#dfaba7] bg-[var(--danger-soft)] p-5 text-sm text-[var(--danger)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-bold">Could not load live air-quality context</p>
              <p className="text-xs text-[var(--ink)]">
                {airError} Check your official local CPCB bulletin before outdoor exercise. Saansathi never hides an outage behind fake readings.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void refreshAirContext()}
                className="min-h-[38px] rounded-lg bg-[var(--danger)] px-3.5 text-xs font-semibold text-white"
              >
                Retry live fetch
              </button>
              <button
                type="button"
                onClick={() => setScenario("demo_severe_delhi")}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[var(--demo-border)] bg-[var(--demo-bg)] px-3 text-xs font-semibold text-[var(--demo-ink)]"
              >
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inspect Demo Scenario</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading Skeleton for Air Context */}
      {airLoading && !airContext && (
        <div className="h-64 animate-pulse rounded-3xl border border-[var(--line)] bg-[var(--surface)]" />
      )}

      {airContext && deterministicPlan && (
        <>
          {/* Air Context & Provenance + Trend Card */}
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
                        {strings.officialAqiUnavailable}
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
                    {primaryStation ? (
                      <ProvenanceBadge
                        kind={primaryStation.kind}
                        quality={primaryStation.quality}
                        compact
                      />
                    ) : (
                      <ProvenanceBadge kind="unavailable" />
                    )}
                  </div>

                  {pm25Station || primaryStation ? (
                    <div className="mt-2 space-y-1">
                      <p className="text-2xl font-bold text-[var(--ink)] tabular-nums">
                        {(pm25Station ?? primaryStation)!.value}{" "}
                        <span className="text-sm font-medium text-[var(--ink-muted)]">
                          {(pm25Station ?? primaryStation)!.unit}{" "}
                          {(pm25Station ?? primaryStation)!.pollutant}
                        </span>
                      </p>
                      <p className="text-xs font-medium text-[var(--ink)]">
                        {(pm25Station ?? primaryStation)!.stationName}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Observed{" "}
                        {formatLocalDateTime(
                          (pm25Station ?? primaryStation)!.observedAt,
                          airContext.timezone
                        )}{" "}
                        ({formatAgeLabel((pm25Station ?? primaryStation)!.observedAt)})
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {(pm25Station ?? primaryStation)!.limitationNote}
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
                    className="flex w-full items-center justify-between gap-2 text-left font-semibold text-[var(--ink)]"
                  >
                    <span>Source provenance, averaging periods & data limits</span>
                    {provenanceOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {provenanceOpen && (
                    <div className="mt-3 space-y-2 border-t border-[var(--line)] pt-2.5 text-[var(--ink-muted)]">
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

          {/* What This Means For Your Family + Optional Gemini Personalisation */}
          <section
            aria-label="What this means for your family"
            className={`rounded-3xl border p-5 sm:p-6 ${postureBorder}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  {strings.whatThisMeansTitle}
                </p>
                <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--ink)] sm:text-xl">
                  {deterministicPlan.safetyPosture === "severe_advisory" ? (
                    <ShieldAlert className="h-5 w-5 shrink-0 text-[var(--danger)]" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--caution)]" aria-hidden="true" />
                  )}
                  <span>{deterministicPlan.safetyHeadline}</span>
                </h2>
              </div>

              <button
                type="button"
                onClick={() => void requestGeminiPersonalisation()}
                disabled={aiLoading}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] shadow-2xs hover:bg-[var(--surface-soft)] disabled:opacity-60"
              >
                {aiLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand)]" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
                )}
                <span>
                  {aiLoading
                    ? "Personalising..."
                    : "Explain for my family (AI / Quick guidance)"}
                </span>
              </button>
            </div>

            <p className="mt-2.5 text-sm text-[var(--ink)]">
              {deterministicPlan.safetySummary}
            </p>

            {deterministicPlan.blockedActivities.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {deterministicPlan.blockedActivities.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-[#d6908c] bg-white px-3 py-1 text-xs font-semibold text-[var(--danger)]"
                  >
                    Blocked: {item.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            )}

            {deterministicPlan.extraCautionNote && (
              <p className="mt-3 rounded-xl border border-[var(--line)] bg-white/80 px-3.5 py-2.5 text-xs text-[var(--ink)]">
                {deterministicPlan.extraCautionNote}
              </p>
            )}

            {aiError && (
              <p role="alert" className="mt-3 text-xs font-medium text-[var(--danger)]">
                {aiError}
              </p>
            )}

            {aiResult && (
              <div className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand)]">
                    {aiResult.source === "gemini"
                      ? `AI-generated (${aiResult.modelUsed})`
                      : "Quick guidance (rule-based)"}
                  </span>
                  {aiResult.fallbackReason && (
                    <span className="text-xs text-[var(--ink-muted)]">
                      {aiResult.fallbackReason}
                    </span>
                  )}
                </div>
                <p className="text-[var(--ink)]">{aiResult.response.summary}</p>
                {aiResult.response.dataCaveat && (
                  <p className="mt-2 text-xs text-[var(--caution)]">
                    Caveat: {aiResult.response.dataCaveat}
                  </p>
                )}
                <p className="mt-2 text-xs font-semibold text-[var(--brand)]">
                  Next step: {aiResult.response.nextStep}
                </p>
              </div>
            )}
          </section>

          {/* Time-Based Daily Plan */}
          <section aria-label={strings.yourDayAdjustedTitle} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[var(--ink)]">
                  {strings.yourDayAdjustedTitle}
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Sorted by daily window · Every card links to approved evidence and safety rules.
                </p>
              </div>
              <Link
                href="/family"
                className="text-xs font-semibold text-[var(--brand)] hover:underline"
              >
                Adjust family routine →
              </Link>
            </div>

            <div className="space-y-3.5">
              {deterministicPlan.actions.map((action) => (
                <ActionCard key={action.id} action={action} />
              ))}
            </div>
          </section>

          {/* Summary Strip: Home Air, Impact, Community */}
          <section
            aria-label="Quick links across Saansathi"
            className="grid gap-4 lg:grid-cols-3"
          >
            <Link
              href="/home-air"
              className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--brand)]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
                Indoor hierarchy
              </p>
              <p className="mt-1 font-bold text-[var(--ink)]">Home Air Checklist</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Source control, safe kitchen venting & ozone warnings.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand)] group-hover:underline">
                Open checklist <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/impact"
              className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--brand)]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
                Impact since setup
              </p>
              <p className="mt-1 font-bold text-[var(--ink)] tabular-nums">
                {impactSummary.cleanAirRoutineCompletions} routines ·{" "}
                {impactSummary.vehicleKmAvoided} km
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Behaviour proxies only — view formulas & edit log.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand)] group-hover:underline">
                View action log <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/community"
              className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--brand)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
                  Neighbourhood
                </p>
                <span className="rounded bg-[var(--demo-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--demo-ink)]">
                  Demo benchmarks
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 font-bold text-[var(--ink)]">
                <Users className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
                <span>Community Actions</span>
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                No-idling school gates & zero leaf-burning challenges.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand)] group-hover:underline">
                Join challenge <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </section>
        </>
      )}
    </div>
  );
}
