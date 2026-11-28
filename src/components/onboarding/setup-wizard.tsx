"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, FlaskConical, ShieldCheck } from "lucide-react";
import type {
  BudgetBand,
  CommuteMode,
  CookingFuel,
  ExerciseHabit,
  HouseholdProfile,
  KitchenExhaust,
  PurifierAvailability,
} from "@/types/household";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { LocationPicker } from "@/components/app-shell/location-picker";
import { QUICK_INDIAN_CITIES } from "@/lib/air-quality/providers/open-meteo-geocode";

interface SetupWizardProps {
  mode: "onboarding" | "edit";
  onFinished?: () => void;
}

export function SetupWizard({ mode, onFinished }: SetupWizardProps) {
  const { profile, updateProfile, selectLocation, setScenario, notify } = useSaansathi();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [draft, setDraft] = useState<HouseholdProfile>(profile);
  const [languageTouched, setLanguageTouched] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  function saveAndContinue() {
    updateProfile(
      (prev) => ({
        ...prev,
        ...draft,
        location: prev.location ?? draft.location,
        language: languageTouched ? draft.language : prev.language,
        setupCompleted: true,
      }),
      mode === "onboarding"
        ? "Household routine saved — building your daily air plan"
        : "Family routine updated"
    );
    onFinished?.();
  }

  function startDemoSevereWalkthrough() {
    const delhi =
      QUICK_INDIAN_CITIES.find((c) => c.id === "preset-delhi") ?? QUICK_INDIAN_CITIES[0];
    if (!delhi) return;
    updateProfile(
      (prev) => ({
        ...prev,
        ...draft,
        location: {
          label: delhi.label,
          admin1: delhi.admin1,
          countryCode: delhi.countryCode,
          latitude: delhi.latitude,
          longitude: delhi.longitude,
          timezone: delhi.timezone,
          source: "demo",
        },
        language: languageTouched ? draft.language : prev.language,
        commuteMode: "two_wheeler",
        commuteRoundTripKm: 12,
        purifierAvailability: "none",
        budgetBand: "free_only",
        extraCautionHousehold: true,
        setupCompleted: true,
      }),
      "Loaded Delhi Severe Winter Smog demo scenario (DEMO DATA — NOT LIVE)"
    );
    setScenario("demo_severe_delhi");
    onFinished?.();
  }

  const activeLocation = profile.location ?? draft.location;

  return (
    <div className="space-y-6">
      {mode === "onboarding" && (
        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <Image
                src="/brand/saansathi-mark.svg"
                alt="Saansathi logo"
                width={52}
                height={52}
                className="h-12 w-12 shrink-0 rounded-2xl"
              />
              <div className="space-y-1.5">
                <span className="inline-block rounded-full bg-[var(--brand-soft)] px-3 py-0.5 text-xs font-semibold text-[var(--brand)]">
                  Family & community air-action planner
                </span>
                <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
                  Your family’s everyday guide to cleaner air.
                </h1>
                <p className="max-w-2xl text-sm text-[var(--ink-muted)] sm:text-base">
                  AQI numbers rarely tell you when to shift a school run, open kitchen windows, or skip an outdoor workout. Set up a 60-second routine profile to get practical, evidence-linked actions.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-xs text-[var(--ink)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
              <span>
                <strong>Local-first privacy:</strong> stored in your browser only. We never ask for names, street addresses, or medical diagnoses.
              </span>
            </div>
            <button
              type="button"
              onClick={startDemoSevereWalkthrough}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--demo-border)] bg-[var(--demo-bg)] px-3 py-1 font-semibold text-[var(--demo-ink)] hover:opacity-90"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try Delhi severe smog demo</span>
            </button>
          </div>
        </section>
      )}

      {/* Step Indicator */}
      <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
          <div className="flex items-center gap-2">
            {[
              { id: 1 as const, label: "1. Location" },
              { id: 2 as const, label: "2. Travel & day" },
              { id: 3 as const, label: "3. Home & caution" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={step === item.id ? "step" : undefined}
                onClick={() => {
                  setStepError(null);
                  setStep(item.id);
                }}
                className={`min-h-[38px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  step === item.id
                    ? "bg-[var(--brand)] text-white"
                    : "bg-[var(--surface-soft)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-xs font-medium text-[var(--ink-muted)]">
            Step {step} of 3
          </span>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[var(--ink)]">
                Where should Saansathi check air context?
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                Search any city or Indian PIN code manually—browser geolocation is completely optional.
              </p>
            </div>

            <LocationPicker
              currentLocation={activeLocation}
              onSelect={(loc) => {
                setStepError(null);
                setDraft((prev) => ({ ...prev, location: loc }));
                selectLocation(loc, false);
              }}
            />

            {stepError && (
              <p
                role="alert"
                className="rounded-xl border border-[#dfaba7] bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--danger)]"
              >
                {stepError}
              </p>
            )}

            <div className="flex justify-end pt-3">
              <button
                type="button"
                onClick={() => {
                  if (!activeLocation) {
                    const message = "Please choose a city or location first";
                    setStepError(message);
                    notify(message);
                    return;
                  }
                  setStepError(null);
                  setStep(2);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-semibold text-white hover:bg-[var(--brand-hover)]"
              >
                <span>Next: Travel & timings</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[var(--ink)]">
                Daily timings & commute mode
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                Used only to tailor time windows and suggest realistic alternatives.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Morning rush</span>
                <input
                  type="text"
                  value={draft.schedule.morningWindow}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, morningWindow: e.target.value },
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Midday check</span>
                <input
                  type="text"
                  value={draft.schedule.middayWindow}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, middayWindow: e.target.value },
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Evening window</span>
                <input
                  type="text"
                  value={draft.schedule.eveningWindow}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, eveningWindow: e.target.value },
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Main commute mode</span>
                <select
                  value={draft.commuteMode}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      commuteMode: e.target.value as CommuteMode,
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="two_wheeler">Two-wheeler / scooter / motorbike</option>
                  <option value="car_solo">Solo car drive</option>
                  <option value="carpool">Carpool / shared cab</option>
                  <option value="public_transit">Metro / bus / enclosed transit</option>
                  <option value="walk_cycle">Walking or cycling</option>
                  <option value="work_from_home">Mostly at home / remote</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">
                  Typical round-trip distance (km, optional)
                </span>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={draft.commuteRoundTripKm}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      commuteRoundTripKm: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm tabular-nums"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Outdoor exercise habit</span>
                <select
                  value={draft.schedule.outdoorExerciseHabit}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: {
                        ...p.schedule,
                        outdoorExerciseHabit: e.target.value as ExerciseHabit,
                      },
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="morning">Early morning walk / run</option>
                  <option value="evening">Evening walk / sports</option>
                  <option value="flexible">Flexible timing</option>
                  <option value="none">Mostly indoor / none</option>
                </select>
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={draft.schedule.hasSchoolRun}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, hasSchoolRun: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[var(--brand)]"
                />
                <span className="font-medium text-[var(--ink)]">
                  Includes a school drop-off / pick-up run
                </span>
              </label>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-semibold text-white hover:bg-[var(--brand-hover)]"
              >
                <span>Next: Home & caution</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[var(--ink)]">
                Home setup, budget & language
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                Saansathi always puts free source-control actions before optional purchases.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Primary cooking fuel</span>
                <select
                  value={draft.cookingFuel}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, cookingFuel: e.target.value as CookingFuel }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="lpg_png">LPG cylinder / piped PNG</option>
                  <option value="electric_induction">Electric / induction</option>
                  <option value="solid_fuel_mixed">Solid fuel / biomass / mixed</option>
                  <option value="unknown">Prefer not to say / unknown</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Kitchen ventilation</span>
                <select
                  value={draft.kitchenExhaust}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      kitchenExhaust: e.target.value as KitchenExhaust,
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="chimney_outdoor">Outdoor-venting chimney</option>
                  <option value="exhaust_fan">Wall exhaust fan</option>
                  <option value="window_only">Window ventilation only</option>
                  <option value="none_unknown">Limited / unsure</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">HEPA air purifier at home?</span>
                <select
                  value={draft.purifierAvailability}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      purifierAvailability: e.target.value as PurifierAvailability,
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="none">No air purifier</option>
                  <option value="hepa_available">Yes, HEPA purifier available</option>
                  <option value="unsure">Unsure</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Preferred action budget</span>
                <select
                  value={draft.budgetBand}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, budgetBand: e.target.value as BudgetBand }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="free_only">Free & zero-cost habits first</option>
                  <option value="low_cost">Low-cost supplies</option>
                  <option value="flexible">Open to optional HEPA guidance</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[var(--ink)]">Language</span>
                <select
                  value={draft.language}
                  onChange={(e) => {
                    setLanguageTouched(true);
                    setDraft((p) => ({
                      ...p,
                      language: e.target.value === "hi" ? "hi" : "en",
                    }));
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={draft.extraCautionHousehold}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, extraCautionHousehold: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand)]"
                />
                <span>
                  <span className="block font-semibold text-[var(--ink)]">
                    Extra-caution household
                  </span>
                  <span className="block text-xs text-[var(--ink-muted)]">
                    Includes young children, older adults, or anyone sensitive to polluted air (no diagnosis needed).
                  </span>
                </span>
              </label>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={saveAndContinue}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand)] px-6 text-sm font-semibold text-white hover:bg-[var(--brand-hover)]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>
                  {mode === "onboarding" ? "Create my daily plan" : "Save routine changes"}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
