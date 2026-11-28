"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Calculator,
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  Trash2,
} from "lucide-react";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { IMPACT_METHODOLOGY_ITEMS } from "@/lib/recommendations/impact";
import { formatLocalDateTime } from "@/lib/utils/format";

function ImpactContent() {
  const {
    profile,
    strings,
    actionLogs,
    impactSummary,
    deterministicPlan,
    logCompletedAction,
    updateLoggedAction,
    deleteLoggedAction,
  } = useSaansathi();

  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editKm, setEditKm] = useState("0");
  const [editNotes, setEditNotes] = useState("");

  const [customTitle, setCustomTitle] = useState("Replaced solo commute with metro / bus");
  const [customKm, setCustomKm] = useState(String(profile.commuteRoundTripKm || 8));

  const metricCards = [
    {
      label: "Clean-air routines",
      value: String(impactSummary.cleanAirRoutineCompletions),
      unit: "completed",
      hint: "Total actions logged",
    },
    {
      label: "Outdoor blocks shifted",
      value: String(impactSummary.outdoorBlocksRescheduled),
      unit: "blocks",
      hint: "Moved indoors or to lower-trend hours",
    },
    {
      label: "Solo vehicle km replaced",
      value: String(impactSummary.vehicleKmAvoided),
      unit: "km",
      hint: "User-entered distance only",
    },
    {
      label: "Indoor source actions",
      value: String(impactSummary.indoorSourceActionsCompleted),
      unit: "actions",
      hint: "Smoke, cooking & dust controls",
    },
    {
      label: "Community actions",
      value: String(impactSummary.communityActionsCompleted),
      unit: "actions",
      hint: "Local challenge steps logged",
    },
  ];

  function handleQuickCommuteLog(e: React.FormEvent) {
    e.preventDefault();
    const km = Math.max(0, Number(customKm) || 0);
    logCompletedAction({
      recommendationId: "R11",
      title: customTitle,
      impactType: "vehicle_km_avoided",
      vehicleKmAvoided: km,
      notes: "Logged from Impact quick commute entry",
    });
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">
          {strings.impactTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{strings.impactSubtitle}</p>
      </header>

      {/* Transparent Behaviour Proxy Grid */}
      <section aria-label="Behaviour proxy summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4"
          >
            <p className="text-xs font-semibold text-[var(--ink-muted)]">{card.label}</p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--ink)] tabular-nums">
              {card.value}{" "}
              <span className="text-xs font-medium text-[var(--ink-muted)]">{card.unit}</span>
            </p>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">{card.hint}</p>
          </div>
        ))}
      </section>

      {/* How We Count This Disclosure */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
        <button
          type="button"
          onClick={() => setHowItWorksOpen((v) => !v)}
          aria-expanded={howItWorksOpen}
          aria-controls="impact-methodology-panel"
          className="flex min-h-[40px] w-full items-center justify-between gap-2 text-left text-sm font-bold text-[var(--ink)]"
        >
          <span className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
            <span>How we count this (formulas & boundaries)</span>
          </span>
          {howItWorksOpen ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {howItWorksOpen && (
          <div
            id="impact-methodology-panel"
            className="mt-4 space-y-3 border-t border-[var(--line)] pt-3 text-xs"
          >
            <p className="text-[var(--ink-muted)]">
              Saansathi intentionally reports <strong>behaviour proxies</strong> only. We do not convert actions into fabricated health percentages, micrograms of PM avoided, or unverified CO2 claims.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {IMPACT_METHODOLOGY_ITEMS.map((item) => (
                <div
                  key={item.key}
                  className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-3"
                >
                  <p className="font-bold text-[var(--ink)]">
                    {item.label} ({item.unit})
                  </p>
                  <p className="mt-1 text-[var(--ink)]">{item.formula}</p>
                  <p className="mt-1 text-[var(--ink-muted)]">
                    <strong>Limit:</strong> {item.doesNotClaim}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Quick Lower-Emission Commute Log (safety-gated) */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-bold text-[var(--ink)]">
          Log a lower-emission commute or trip consolidation (R11)
        </h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          {deterministicPlan?.safetyPosture === "severe_advisory" ||
          deterministicPlan?.safetyPosture === "unverified_conditions"
            ? "Safety gate active: choose enclosed public transit, carpooling, consolidated errands, or remote work—never outdoor walking/cycling during severe or unverified conditions."
            : "Record enclosed transit, carpool, trip consolidation, or anti-idling steps with genuine km replaced."}
        </p>

        <form onSubmit={handleQuickCommuteLog} className="mt-3 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label htmlFor="commute-choice" className="sr-only">
              Lower-emission routine type
            </label>
            <select
              id="commute-choice"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3 text-sm"
            >
              <option value="Replaced solo commute with metro / bus">
                Replaced solo commute with enclosed metro / bus
              </option>
              <option value="Shared carpool trip instead of solo drive">
                Shared carpool trip instead of solo drive
              </option>
              <option value="Combined multiple errands into one trip">
                Combined multiple errands into one trip
              </option>
              <option value="Worked remotely to skip peak-hour trip">
                Worked remotely to skip peak-hour trip
              </option>
              <option value="Switched off engine at queues (no idling)">
                Switched off engine at signals / school gates (no idling)
              </option>
            </select>
          </div>

          <div className="flex items-center gap-2 sm:col-span-3">
            <label htmlFor="custom-km-input" className="text-xs font-semibold text-[var(--ink)]">
              km:
            </label>
            <input
              id="custom-km-input"
              type="number"
              min={0}
              max={500}
              step={0.5}
              value={customKm}
              onChange={(e) => setCustomKm(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3 text-sm tabular-nums"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-sm font-semibold text-white hover:bg-[var(--brand-hover)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Log trip</span>
            </button>
          </div>
        </form>
      </section>

      {/* Action Log History with Edit & Undo */}
      <section aria-label="Logged actions history" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--ink)]">
            Your logged actions ({actionLogs.length})
          </h2>
        </div>

        {actionLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--ink-muted)]">
            <BarChart3 className="mx-auto mb-2 h-6 w-6 text-[var(--brand)]" aria-hidden="true" />
            <p>No actions logged yet. Mark a daily plan step or home-air checklist task complete to start tracking.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link
                href="/"
                className="inline-flex min-h-[40px] items-center rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white"
              >
                Go to Today plan
              </Link>
              <Link
                href="/home-air"
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)]"
              >
                Home Air checklist
              </Link>
            </div>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {actionLogs.map((entry) => {
              const isEditing = editingId === entry.id;
              return (
                <li
                  key={entry.id}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                        <span className="font-mono font-semibold text-[var(--brand)]">
                          {entry.recommendationId}
                        </span>
                        <span>·</span>
                        <span>
                          {formatLocalDateTime(
                            entry.completedAt,
                            profile.location?.timezone ?? "Asia/Kolkata"
                          )}
                        </span>
                        {entry.vehicleKmAvoided > 0 && (
                          <span className="rounded-full bg-[var(--brand-soft)] px-2 py-0.5 font-semibold text-[var(--brand)] tabular-nums">
                            {entry.vehicleKmAvoided} km replaced
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-[var(--ink)]">{entry.title}</p>
                      {entry.notes && (
                        <p className="text-xs text-[var(--ink-muted)]">{entry.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(isEditing ? null : entry.id);
                          setEditKm(String(entry.vehicleKmAvoided));
                          setEditNotes(entry.notes ?? "");
                        }}
                        aria-label={`Edit ${entry.title}`}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[var(--line)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteLoggedAction(entry.id)}
                        aria-label={`Delete ${entry.title}`}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#dfaba7] bg-[var(--danger-soft)] px-3 text-xs font-semibold text-[var(--danger)] hover:opacity-90"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Undo</span>
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-[var(--line)] pt-3 text-xs">
                      <label className="space-y-1">
                        <span className="block font-semibold text-[var(--ink)]">
                          Vehicle km replaced
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          step={0.5}
                          value={editKm}
                          onChange={(e) => setEditKm(e.target.value)}
                          className="min-h-[40px] w-28 rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-2.5 tabular-nums"
                        />
                      </label>
                      <label className="flex-1 space-y-1">
                        <span className="block font-semibold text-[var(--ink)]">Note</span>
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Optional note"
                          className="min-h-[40px] w-full rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-2.5"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          updateLoggedAction(entry.id, {
                            vehicleKmAvoided: Number(editKm) || 0,
                            notes: editNotes,
                          });
                          setEditingId(null);
                        }}
                        className="min-h-[40px] rounded-lg bg-[var(--brand)] px-4 font-semibold text-white"
                      >
                        Save
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function ImpactPage() {
  const { hydrated } = useSaansathi();

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />;
  }

  return <ImpactContent />;
}
