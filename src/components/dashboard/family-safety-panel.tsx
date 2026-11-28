"use client";

import React, { useState } from "react";
import { AlertTriangle, Loader2, ShieldAlert, Sparkles } from "lucide-react";
import type { AirContextBundle, DemoScenarioId } from "@/types/air-quality";
import type { AssistantApiResult } from "@/types/assistant";
import type { HouseholdProfile } from "@/types/household";
import type { DeterministicPlanResult } from "@/types/recommendations";
import { AssistantApiResultSchema } from "@/lib/ai/schemas";
import { toMinimalHouseholdContext } from "@/lib/storage/local-store";

interface FamilySafetyPanelProps {
  title: string;
  scenario: DemoScenarioId;
  airContext: AirContextBundle;
  profile: HouseholdProfile;
  deterministicPlan: DeterministicPlanResult;
}

export function FamilySafetyPanel({
  title,
  scenario,
  airContext,
  profile,
  deterministicPlan,
}: FamilySafetyPanelProps) {
  const activeContextKey = `${scenario}:${airContext.locationLabel}:${airContext.retrievedAt}`;
  const [aiState, setAiState] = useState<{
    contextKey: string;
    result: AssistantApiResult;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const visibleAiResult =
    aiState && aiState.contextKey === activeContextKey ? aiState.result : null;

  async function requestGeminiPersonalisation() {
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
      const data: unknown = await res.json();
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Unable to generate summary.";
        throw new Error(msg);
      }
      const parsed = AssistantApiResultSchema.safeParse(data);
      if (!parsed.success) {
        throw new Error("Assistant response format was invalid.");
      }
      setAiState({ contextKey: activeContextKey, result: parsed.data });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Assistant request failed.");
    } finally {
      setAiLoading(false);
    }
  }

  const postureBorder =
    deterministicPlan.safetyPosture === "severe_advisory"
      ? "border-[#cf7874] bg-[var(--danger-soft)]"
      : deterministicPlan.safetyPosture === "high_pollution_caution" ||
          deterministicPlan.safetyPosture === "unverified_conditions"
        ? "border-[#deb276] bg-[var(--caution-soft)]"
        : "border-[#9bc5b1] bg-[var(--surface-soft)]";

  return (
    <section
      aria-label="What this means for your family"
      className={`rounded-3xl border p-5 sm:p-6 ${postureBorder}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            {title}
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

      {visibleAiResult && (
        <div className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand)]">
              {visibleAiResult.source === "gemini"
                ? `AI-generated (${visibleAiResult.modelUsed})`
                : "Quick guidance (rule-based)"}
            </span>
            {visibleAiResult.fallbackReason && (
              <span className="text-xs text-[var(--ink-muted)]">
                {visibleAiResult.fallbackReason}
              </span>
            )}
          </div>
          <p className="text-[var(--ink)]">{visibleAiResult.response.summary}</p>
          {visibleAiResult.response.dataCaveat && (
            <p className="mt-2 text-xs text-[var(--caution)]">
              Caveat: {visibleAiResult.response.dataCaveat}
            </p>
          )}
          <p className="mt-2 text-xs font-semibold text-[var(--brand)]">
            Next step: {visibleAiResult.response.nextStep}
          </p>
        </div>
      )}
    </section>
  );
}
