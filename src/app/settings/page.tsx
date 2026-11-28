"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Languages,
  MapPin,
  Shield,
  Trash2,
} from "lucide-react";
import { z } from "zod";
import type { DemoScenarioId } from "@/types/air-quality";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { exportLocalDataSnapshot } from "@/lib/storage/local-store";
import { EVIDENCE_LIBRARY } from "@/lib/recommendations/evidence";

const HealthStatusSchema = z.object({
  providers: z.object({
    openMeteoGeocoding: z.boolean(),
    openMeteoAirQuality: z.boolean(),
    ogdCpcbConfigured: z.boolean(),
    geminiConfigured: z.boolean(),
    geminiPrimaryModel: z.string(),
    geminiFallbackModel: z.string(),
  }),
});

type HealthStatus = z.infer<typeof HealthStatusSchema>;

function parseScenarioId(raw: string): DemoScenarioId {
  if (
    raw === "demo_severe_delhi" ||
    raw === "demo_moderate_haze" ||
    raw === "demo_stale_outage"
  ) {
    return raw;
  }
  return "live";
}

export default function SettingsPage() {
  const {
    hydrated,
    profile,
    strings,
    scenario,
    airContext,
    setScenario,
    updateProfile,
    setLocationModalOpen,
    resetEverything,
    notify,
  } = useSaansathi();

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: unknown) => {
        if (!active || !data) return;
        const parsed = HealthStatusSchema.safeParse(data);
        if (parsed.success) {
          setHealth(parsed.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />;
  }

  function handleExportJson() {
    const snapshot = exportLocalDataSnapshot();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `saansathi-local-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported local Saansathi data as JSON");
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">
          {strings.settingsTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {strings.settingsSubtitle}
        </p>
      </header>

      {/* Location, Language & Demo Scenario Controls */}
      <section className="space-y-4 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--ink)]">Preferences & data mode</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              Active location
            </p>
            <p className="mt-1 font-bold text-[var(--ink)]">
              {profile.location?.label ?? "Not selected yet"}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{strings.changeLocation}</span>
              </button>
              <Link
                href="/family"
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--line)] bg-white px-4 text-xs font-semibold text-[var(--ink)]"
              >
                Edit family routine
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4 space-y-3">
            <label className="block space-y-1 text-xs">
              <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Language</span>
              </span>
              <select
                value={profile.language}
                onChange={(e) =>
                  updateProfile(
                    (p) => ({ ...p, language: e.target.value === "hi" ? "hi" : "en" }),
                    e.target.value === "hi" ? "भाषा बदली गई: हिन्दी" : "Language updated to English"
                  )
                }
                className="min-h-[40px] w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm font-medium"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                Air data mode (Live vs labelled demo)
              </span>
              <select
                value={scenario}
                onChange={(e) => setScenario(parseScenarioId(e.target.value))}
                className="min-h-[40px] w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm font-medium"
              >
                <option value="live">Live sources (Open-Meteo + optional OGD)</option>
                <option value="demo_severe_delhi">Demo: Severe Winter Smog Advisory</option>
                <option value="demo_moderate_haze">Demo: Modelled-only Haze</option>
                <option value="demo_stale_outage">Demo: Stale Station & Outage</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Server Provider & AI Status */}
      <section className="space-y-4 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--ink)]">
          Data sources, AI configuration & attribution
        </h2>

        {health && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-xs">
              <p className="font-bold text-[var(--ink)]">Open-Meteo Geocoding & AQ</p>
              <p className="mt-1 flex items-center gap-1.5 text-[var(--success)] font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Active (no personal API key required for non-commercial use)</span>
              </p>
              <p className="mt-1 text-[var(--ink-muted)]">
                Copernicus CAMS ~45 km global / ~11 km European grid. Always labelled Modelled forecast.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-xs">
              <p className="font-bold text-[var(--ink)]">India OGD / CPCB Station Feed</p>
              <p className="mt-1 font-medium text-[var(--ink)]">
                Status:{" "}
                {health.providers.ogdCpcbConfigured
                  ? "Server key configured (station pollutant telemetry)"
                  : "Optional key not set (app runs without it)"}
              </p>
              <p className="mt-1 text-[var(--ink-muted)]">
                Returns raw pollutant-specific telemetry—never mislabelled as composite CPCB AQI.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-xs sm:col-span-2">
              <p className="font-bold text-[var(--ink)]">Gemini Server-Side Assistant</p>
              <p className="mt-1 font-medium text-[var(--ink)]">
                Status:{" "}
                {health.providers.geminiConfigured
                  ? `API key configured server-side (Primary: ${health.providers.geminiPrimaryModel}, Fallback: ${health.providers.geminiFallbackModel})`
                  : `No server key set — deterministic Quick guidance fallback active (Primary target: ${health.providers.geminiPrimaryModel})`}
              </p>
              <p className="mt-1 text-[var(--ink-muted)]">
                Keys stay strictly on the server. All AI outputs pass Zod schema validation and deterministic recommendation allow-lists.
              </p>
            </div>
          </div>
        )}

        {airContext && airContext.diagnostics.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              Latest provider diagnostics
            </p>
            <ul className="space-y-1.5 text-xs">
              {airContext.diagnostics.map((d, idx) => (
                <li
                  key={`${d.provider}-${idx}`}
                  className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3 py-2 text-[var(--ink)]"
                >
                  <strong className="font-mono">{d.provider}</strong> ({d.status}): {d.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-2 border-t border-[var(--line)] pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Evidence & data reference links
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.values(EVIDENCE_LIBRARY).map((ev) => (
              <a
                key={ev.id}
                href={ev.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--brand)] hover:underline"
              >
                <span>{ev.shortLabel}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Local-First Privacy & Delete / Reset */}
      <section className="space-y-4 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[var(--ink)]">
              Local-first privacy & reset controls
            </h2>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
              Your household routine, city selection, action log, and chat history are stored locally in browser <code className="rounded bg-[var(--surface-soft)] px-1">localStorage</code> (<code className="rounded bg-[var(--surface-soft)] px-1">saansathi.*</code>). Saansathi never collects names, exact street addresses, or medical diagnoses, and only sends coarse location labels and boolean caution flags when requesting AI personalisation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export local data (JSON)</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#dfaba7] bg-[var(--danger-soft)] px-4 text-xs font-semibold text-[var(--danger)] hover:opacity-90"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Reset & delete all local data</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#cf7874] bg-[var(--danger-soft)] px-3 py-2 text-xs">
              <span className="font-semibold text-[var(--danger)]">
                Delete profile, action log & chat history?
              </span>
              <button
                type="button"
                onClick={() => {
                  resetEverything();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] rounded-lg bg-[var(--danger)] px-3 font-semibold text-white"
              >
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] rounded-lg border border-[var(--line)] bg-white px-3 font-semibold text-[var(--ink)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
