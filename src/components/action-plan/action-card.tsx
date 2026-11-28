"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Info,
  ShieldAlert,
} from "lucide-react";
import type { PlannedAction } from "@/types/recommendations";
import { EVIDENCE_LIBRARY } from "@/lib/recommendations/evidence";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { isSameLocalDay } from "@/lib/utils/format";

interface ActionCardProps {
  action: PlannedAction;
}

const EFFORT_LABELS = {
  low: "Low effort",
  medium: "Medium effort",
  high: "Higher effort",
} as const;

const COST_LABELS = {
  free: "Free",
  low: "Low cost",
  optional_purchase: "Optional purchase",
} as const;

const IMPACT_LABELS = {
  exposure_opportunity: "Activity block shifted",
  vehicle_km_avoided: "Vehicle km proxy",
  indoor_source_control: "Indoor source control",
  routine_completed: "Routine completed",
  community_participation: "Community step",
} as const;

export function ActionCard({ action }: ActionCardProps) {
  const { profile, strings, actionLogs, logCompletedAction } = useSaansathi();
  const [expanded, setExpanded] = useState(false);
  const [kmDrawerOpen, setKmDrawerOpen] = useState(false);
  const [kmInput, setKmInput] = useState<string>(String(profile.commuteRoundTripKm || 0));

  const timezone = profile.location?.timezone ?? "Asia/Kolkata";
  const alreadyLoggedToday = actionLogs.some(
    (entry) =>
      entry.recommendationId === action.recommendationId &&
      entry.title === action.title &&
      isSameLocalDay(entry.completedAt, timezone)
  );

  function handlePrimaryComplete() {
    if (action.supportsVehicleKmInput && !kmDrawerOpen) {
      setKmDrawerOpen(true);
      return;
    }

    logCompletedAction({
      recommendationId: action.recommendationId,
      title: action.title,
      impactType: action.impactType,
      timeWindow: action.timeWindow,
      vehicleKmAvoided: action.supportsVehicleKmInput ? Number(kmInput) || 0 : 0,
      outdoorBlockRescheduled: action.countsAsOutdoorReschedule,
      indoorSourceAction: action.impactType === "indoor_source_control",
    });
    setKmDrawerOpen(false);
  }

  return (
    <article className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--brand)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{action.timeWindow}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 font-medium text-[var(--ink)]">
              {COST_LABELS[action.cost]}
            </span>
            <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 font-medium text-[var(--ink-muted)]">
              {EFFORT_LABELS[action.effort]}
            </span>
            <span className="rounded-full border border-[var(--line)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
              {action.recommendationId}
            </span>
          </div>

          <h3 className="text-base font-bold leading-snug text-[var(--ink)] sm:text-lg">
            {action.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={handlePrimaryComplete}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
            alreadyLoggedToday
              ? "border border-[#96c4af] bg-[var(--success-soft)] text-[var(--success)] hover:opacity-90"
              : "bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]"
          }`}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{alreadyLoggedToday ? `${strings.loggedBadge} · Log again` : strings.markDone}</span>
        </button>
      </div>

      <p className="mt-2.5 text-sm text-[var(--ink)]">{action.whyForThisFamily}</p>

      {action.saferAlternative && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#e3c38f] bg-[var(--caution-soft)] px-3.5 py-2.5 text-xs text-[var(--caution)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-medium">{action.saferAlternative}</span>
        </div>
      )}

      {kmDrawerOpen && (
        <div
          role="region"
          aria-label={`Vehicle kilometres for ${action.title}`}
          className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3.5"
        >
          <p className="text-xs font-semibold text-[var(--ink)]">
            Did you replace a solo car or two-wheeler trip?
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Enter only genuine vehicle km replaced today (leave 0 if you just avoided idling or consolidated errands).
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <label htmlFor={`km-${action.id}`} className="sr-only">
              Vehicle kilometres avoided
            </label>
            <input
              id={`km-${action.id}`}
              type="number"
              min={0}
              max={500}
              step={0.5}
              value={kmInput}
              onChange={(e) => setKmInput(e.target.value)}
              className="min-h-[40px] w-28 rounded-lg border border-[var(--line)] bg-white px-3 text-sm tabular-nums"
            />
            <span className="text-xs font-medium text-[var(--ink-muted)]">km</span>
            <button
              type="button"
              onClick={handlePrimaryComplete}
              className="min-h-[40px] rounded-lg bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-hover)]"
            >
              Confirm & log
            </button>
            <button
              type="button"
              onClick={() => setKmDrawerOpen(false)}
              className="min-h-[40px] rounded-lg border border-[var(--line)] bg-white px-3 text-xs font-semibold text-[var(--ink)]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Impact proxy: <strong className="text-[var(--ink)]">{IMPACT_LABELS[action.impactType]}</strong>
        </span>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls={`action-details-${action.id}`}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[var(--brand)] hover:bg-[var(--surface-soft)]"
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Steps & {strings.whySeeingThis}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && (
        <div
          id={`action-details-${action.id}`}
          className="mt-3 space-y-3 rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-xs"
        >
          <div>
            <p className="font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              Practical steps
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-[var(--ink)]">
              {action.steps.map((stepText, idx) => (
                <li key={idx}>{stepText}</li>
              ))}
            </ul>
          </div>

          <div className="grid gap-2 border-t border-[var(--line)] pt-2.5 sm:grid-cols-2">
            <div>
              <p className="font-semibold text-[var(--ink)]">Rule basis</p>
              <p className="mt-0.5 text-[var(--ink-muted)]">{action.ruleReason}</p>
            </div>
            <div>
              <p className="font-semibold text-[var(--ink)]">What this counter measures</p>
              <p className="mt-0.5 text-[var(--ink-muted)]">{action.impactExplanation}</p>
            </div>
          </div>

          <div className="border-t border-[var(--line)] pt-2.5">
            <p className="font-semibold text-[var(--ink)]">Evidence sources</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {action.evidenceIds.map((id) => {
                const ev = EVIDENCE_LIBRARY[id];
                if (!ev) return null;
                return (
                  <a
                    key={id}
                    href={ev.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--brand)] hover:underline"
                  >
                    <span>
                      {ev.id}: {ev.shortLabel}
                    </span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
