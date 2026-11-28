"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, FlaskConical, MapPin, RefreshCw, Users } from "lucide-react";
import type { DemoScenarioId } from "@/types/air-quality";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { SetupWizard } from "@/components/onboarding/setup-wizard";
import { ActionCard } from "@/components/action-plan/action-card";
import { formatLocalDateTime } from "@/lib/utils/format";
import { AirSourcesGrid } from "./air-sources-grid";
import { FamilySafetyPanel } from "./family-safety-panel";

function parseScenarioValue(raw: string): DemoScenarioId {
  if (
    raw === "demo_severe_delhi" ||
    raw === "demo_moderate_haze" ||
    raw === "demo_stale_outage"
  ) {
    return raw;
  }
  return "live";
}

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
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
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
            onChange={(e) => setScenario(parseScenarioValue(e.target.value))}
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
                className="min-h-[40px] rounded-lg bg-[var(--danger)] px-3.5 text-xs font-semibold text-white"
              >
                Retry live fetch
              </button>
              <button
                type="button"
                onClick={() => setScenario("demo_severe_delhi")}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[var(--demo-border)] bg-[var(--demo-bg)] px-3 text-xs font-semibold text-[var(--demo-ink)]"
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
          <AirSourcesGrid
            airContext={airContext}
            deterministicPlan={deterministicPlan}
            officialAqiUnavailableLabel={strings.officialAqiUnavailable}
          />

          <FamilySafetyPanel
            title={strings.whatThisMeansTitle}
            scenario={scenario}
            airContext={airContext}
            profile={profile}
            deterministicPlan={deterministicPlan}
          />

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
