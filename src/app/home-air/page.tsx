"use client";

import React from "react";
import {
  AlertTriangle,
  Ban,
  Check,
  ExternalLink,
  Filter,
  Flame,
  Wind,
} from "lucide-react";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { INDOOR_CHECKLIST_TEMPLATES } from "@/lib/recommendations/library";
import { EVIDENCE_LIBRARY } from "@/lib/recommendations/evidence";
import { isSameLocalDay } from "@/lib/utils/format";

export default function HomeAirPage() {
  const {
    hydrated,
    profile,
    strings,
    deterministicPlan,
    actionLogs,
    logCompletedAction,
  } = useSaansathi();

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />;
  }

  const timezone = profile.location?.timezone ?? "Asia/Kolkata";

  const tiers: Array<{
    key: "source_control" | "ventilation" | "filtration";
    badge: string;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: "source_control",
      badge: "Step 1 · Highest impact, zero cost",
      title: "Control indoor smoke & dust sources first",
      subtitle:
        "Staying indoors only helps when indoor combustion, incense, mosquito coils, and dry-sweeping dust are reduced.",
      icon: Flame,
    },
    {
      key: "ventilation",
      badge: "Step 2 · Location & cooking aware",
      title: "Exhaust cooking fumes & time room airing carefully",
      subtitle: deterministicPlan
        ? `Best modelled daytime airing window: ${deterministicPlan.bestVentilationWindow.windowLabel}. Never block safe kitchen combustion exhaust.`
        : "Adjust ventilation to local outdoor conditions while always exhausting cooking smoke outdoors.",
      icon: Wind,
    },
    {
      key: "filtration",
      badge: "Step 3 · Supplemental & safety checks",
      title: "Particle filtration (HEPA) & devices to avoid",
      subtitle:
        "True HEPA filtration supplements source control. Avoid ozone generators and unverified ionisers.",
      icon: Filter,
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">
          {strings.homeAirTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {strings.homeAirSubtitle}
        </p>
      </header>

      {/* Hierarchy Overview */}
      <section
        aria-label="Indoor air quality hierarchy"
        className="grid gap-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:grid-cols-3"
      >
        <div className="rounded-2xl bg-[var(--brand-soft)] p-3.5">
          <p className="text-xs font-bold text-[var(--brand)]">1. Source Control</p>
          <p className="mt-1 text-xs text-[var(--ink)]">
            Eliminate coils, incense, tobacco smoke, waste burning, and dry sweeping first.
          </p>
        </div>
        <div className="rounded-2xl bg-[var(--surface-soft)] p-3.5">
          <p className="text-xs font-bold text-[var(--ink)]">2. Safe Ventilation</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Vent cooking smoke outdoors; open windows briefly only during cleaner outdoor dips.
          </p>
        </div>
        <div className="rounded-2xl bg-[var(--canvas)] p-3.5 border border-[var(--line)]">
          <p className="text-xs font-bold text-[var(--ink)]">3. Supplemental Filtration</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Match HEPA CADR to room size and maintain filters—never rely on ozone or plants.
          </p>
        </div>
      </section>

      {/* Interactive Tiered Checklists */}
      {tiers.map((tier) => {
        const Icon = tier.icon;
        const items = INDOOR_CHECKLIST_TEMPLATES.filter((t) => t.tier === tier.key);
        return (
          <section key={tier.key} className="space-y-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tier.badge}</span>
              </span>
              <h2 className="text-xl font-bold text-[var(--ink)]">{tier.title}</h2>
              <p className="text-xs text-[var(--ink-muted)]">{tier.subtitle}</p>
            </div>

            <div className="space-y-3">
              {items.map((item) => {
                const loggedToday = actionLogs.some(
                  (l) =>
                    l.recommendationId === item.recommendationId &&
                    l.title === item.title &&
                    isSameLocalDay(l.completedAt, timezone)
                );
                const evidence = EVIDENCE_LIBRARY[item.evidenceId];

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[var(--brand)]">
                          {item.recommendationId}
                        </span>
                        <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 font-medium text-[var(--ink)]">
                          {item.cost === "free"
                            ? "Free"
                            : item.cost === "low"
                              ? "Low cost"
                              : "Optional purchase"}
                        </span>
                        <a
                          href={evidence.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--ink-muted)] hover:text-[var(--brand)] hover:underline"
                        >
                          <span>{evidence.shortLabel}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                      <h3 className="text-base font-bold text-[var(--ink)]">{item.title}</h3>
                      <p className="text-xs text-[var(--ink-muted)]">{item.detail}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        logCompletedAction({
                          recommendationId: item.recommendationId,
                          title: item.title,
                          impactType:
                            item.tier === "filtration" && item.recommendationId === "R09"
                              ? "routine_completed"
                              : "indoor_source_control",
                          indoorSourceAction: item.recommendationId !== "R09",
                        })
                      }
                      className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors ${
                        loggedToday
                          ? "border border-[#96c4af] bg-[var(--success-soft)] text-[var(--success)]"
                          : "bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]"
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>{loggedToday ? "Logged today · Log again" : "Log action"}</span>
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Mandatory Safety & Myth-Busting Notes */}
      <section
        aria-label="Important indoor air safety warnings"
        className="grid gap-4 sm:grid-cols-2"
      >
        <div className="rounded-2xl border border-[#dfaba7] bg-[var(--danger-soft)] p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--danger)]">
            <Ban className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Avoid ozone generators & ozone-emitting ionisers (R10)</span>
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink)]">
            EPA guidance warns against using ozone generators in occupied homes. Ionising or plasma modes on electronic cleaners can emit lung-irritating ozone—verify any air cleaner relies on mechanical HEPA filtration with ionisers disabled.
          </p>
        </div>

        <div className="rounded-2xl border border-[#e0ba85] bg-[var(--caution-soft)] p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--caution)]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Why houseplants do not replace ventilation or HEPA</span>
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink)]">
            Indoor potted plants are pleasant to keep, but controlled studies show they do not remove airborne PM2.5 or indoor smoke fast enough to clean a room. Never rely on plants as a substitute for source control, safe cooking exhaust, or HEPA filtration.
          </p>
        </div>
      </section>
    </div>
  );
}
