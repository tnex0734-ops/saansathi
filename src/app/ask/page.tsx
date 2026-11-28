"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  Check,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { ProvenanceBadge } from "@/components/air-quality/provenance-badge";
import { createUnavailableAirContext } from "@/lib/air-quality/provenance";
import { AssistantApiResultSchema } from "@/lib/ai/schemas";
import { toMinimalHouseholdContext } from "@/lib/storage/local-store";
import type { AssistantApiResult, ChatTurn } from "@/types/assistant";
import { EVIDENCE_LIBRARY } from "@/lib/recommendations/evidence";

const SUGGESTED_PROMPTS = [
  "Should we open the windows while cooking today?",
  "Is it okay to walk, cycle, or exercise outside today?",
  "What free actions help most in our home without buying a purifier?",
  "Why does this show Modelled forecast instead of official CPCB AQI?",
];

function createUserTurn(question: string): ChatTurn {
  const now = new Date();
  return {
    id: `user-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    role: "user",
    question,
    createdAt: now.toISOString(),
  };
}

function createAssistantTurn(result: AssistantApiResult): ChatTurn {
  const now = new Date();
  return {
    id: `assistant-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    role: "assistant",
    result,
    createdAt: now.toISOString(),
  };
}

export default function AskPage() {
  const {
    hydrated,
    profile,
    strings,
    airContext,
    deterministicPlan,
    chatHistory,
    appendChatTurns,
    clearChat,
    logCompletedAction,
  } = useSaansathi();

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />;
  }

  if (!profile.setupCompleted || !profile.location) {
    return (
      <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 text-center">
        <h1 className="text-xl font-bold text-[var(--ink)]">{strings.askTitle}</h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          Set your city and household routine on the Today screen first so Saansathi can ground answers in your local air context.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[var(--brand)] px-5 text-sm font-semibold text-white"
        >
          Complete setup on Today
        </Link>
      </div>
    );
  }

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);

    const userTurn = createUserTurn(trimmed);

    const fallbackAir =
      airContext ??
      createUnavailableAirContext({
        locationLabel: profile.location?.label ?? "Location unknown",
        latitude: profile.location?.latitude ?? 28.65,
        longitude: profile.location?.longitude ?? 77.23,
        timezone: profile.location?.timezone ?? "Asia/Kolkata",
      });

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          question: trimmed,
          household: toMinimalHouseholdContext(profile),
          airContext: fallbackAir,
        }),
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Unable to get a response.";
        throw new Error(msg);
      }

      const parsedResult = AssistantApiResultSchema.safeParse(data);
      if (!parsedResult.success) {
        throw new Error("Assistant response format was invalid.");
      }
      const assistantTurn = createAssistantTurn(parsedResult.data);

      appendChatTurns([userTurn, assistantTurn]);
      setQuestion("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach assistant.");
    } finally {
      setLoading(false);
    }
  }

  const pm25Current = airContext?.modelCurrentReadings.find((r) => r.pollutant === "PM2.5");

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">
            {strings.askTitle}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{strings.askSubtitle}</p>
        </div>

        {chatHistory.length > 0 && (
          <button
            type="button"
            onClick={clearChat}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear history</span>
          </button>
        )}
      </header>

      {/* Active Grounding Context Strip */}
      <section
        aria-label="Context used by assistant"
        className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-xs"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--ink)]">
            Context: {profile.location.label}
          </span>
          {airContext ? (
            <>
              <ProvenanceBadge
                kind={
                  airContext.officialAqi.status === "available"
                    ? airContext.officialAqi.kind
                    : airContext.forecastMetadata?.kind ?? "unavailable"
                }
                quality={airContext.forecastMetadata?.quality ?? airContext.officialAqi.quality}
                compact
              />
              {pm25Current && (
                <span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-0.5 font-medium text-[var(--ink)] tabular-nums">
                  Modelled PM2.5: {pm25Current.value} {pm25Current.unit}
                </span>
              )}
              {deterministicPlan && (
                <span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-0.5 font-medium text-[var(--ink-muted)]">
                  Allowed rules: {deterministicPlan.allowedRecommendationIds.join(", ")}
                </span>
              )}
            </>
          ) : (
            <ProvenanceBadge kind="unavailable" />
          )}
        </div>
        <p className="mt-2 text-[var(--ink-muted)]">
          Responses are strictly bounded to approved recommendations (R01–R12) and never invent diagnoses or AQI thresholds.
        </p>
      </section>

      {/* Suggested Prompts */}
      <section aria-label="Suggested questions" className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
          Try asking
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void submitQuestion(prompt)}
              disabled={loading}
              className="min-h-[40px] rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--brand)] hover:bg-[var(--surface-soft)] disabled:opacity-60"
            >
              {prompt}
            </button>
          ))}
        </div>
      </section>

      {/* Conversation History */}
      <section aria-label="Conversation" className="space-y-4">
        {chatHistory.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--ink-muted)]">
            <MessageSquareText
              className="mx-auto mb-2 h-6 w-6 text-[var(--brand)]"
              aria-hidden="true"
            />
            Ask a practical question about cooking ventilation, school runs, commuting, or indoor purifiers.
          </div>
        )}

        {chatHistory.map((turn) => {
          if (turn.role === "user") {
            return (
              <div key={turn.id} className="flex justify-end">
                <div className="max-w-xl rounded-2xl bg-[var(--brand)] px-4 py-3 text-sm text-white">
                  {turn.question}
                </div>
              </div>
            );
          }

          const res = turn.result;
          if (!res) return null;

          return (
            <div
              key={turn.id}
              className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 font-semibold text-[var(--brand)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {res.source === "gemini"
                      ? `Gemini (${res.modelUsed})`
                      : "Quick guidance (rule-based)"}
                  </span>
                </span>
                {res.fallbackReason && (
                  <span className="text-[var(--ink-muted)]">{res.fallbackReason}</span>
                )}
              </div>

              {res.medicalEscalationNotice && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-[#cf7874] bg-[var(--danger-soft)] p-3.5 text-xs font-medium text-[var(--danger)]"
                >
                  <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{res.medicalEscalationNotice}</span>
                </div>
              )}

              <p className="text-sm leading-relaxed text-[var(--ink)]">
                {res.response.summary}
              </p>

              {res.response.dataCaveat && (
                <p className="rounded-xl border border-[#e0ba85] bg-[var(--caution-soft)] px-3 py-2 text-xs text-[var(--caution)]">
                  {res.response.dataCaveat}
                </p>
              )}

              {res.response.actions.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  {res.response.actions.map((action, idx) => (
                    <div
                      key={`${turn.id}-${action.recommendationId}-${idx}`}
                      className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[11px] font-semibold text-[var(--brand)]">
                            {action.recommendationId} · {action.timeWindow}
                          </span>
                          <p className="mt-0.5 text-sm font-bold text-[var(--ink)]">
                            {action.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            logCompletedAction({
                              recommendationId: action.recommendationId,
                              title: action.title,
                              impactType: action.impactType,
                              timeWindow: action.timeWindow,
                              vehicleKmAvoided: 0,
                              outdoorBlockRescheduled:
                                action.impactType === "exposure_opportunity",
                              indoorSourceAction:
                                action.impactType === "indoor_source_control",
                            })
                          }
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[var(--brand)] px-3 text-xs font-semibold text-white hover:bg-[var(--brand-hover)]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Log action</span>
                        </button>
                      </div>

                      <p className="mt-1.5 text-[var(--ink)]">{action.whyForThisFamily}</p>

                      <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[var(--ink-muted)]">
                        {action.steps.map((s, sIdx) => (
                          <li key={sIdx}>{s}</li>
                        ))}
                      </ul>

                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-[var(--ink-muted)]">
                        {action.evidenceIds.map((evId) => (
                          <span
                            key={evId}
                            className="rounded bg-white px-2 py-0.5 border border-[var(--line)]"
                          >
                            {evId}: {EVIDENCE_LIBRARY[evId]?.shortLabel}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-[var(--line)] pt-2.5 text-xs">
                <p className="font-semibold text-[var(--brand)]">
                  Next step: {res.response.nextStep}
                </p>
                {(() => {
                  const followUp = res.response.followUpQuestion;
                  if (!followUp) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => void submitQuestion(followUp)}
                      className="mt-2 inline-flex min-h-[40px] items-center rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1.5 text-left text-xs font-medium text-[var(--ink)] hover:border-[var(--brand)]"
                    >
                      Follow up: “{followUp}”
                    </button>
                  );
                })()}
              </div>
            </div>
          );
        })}
      </section>

      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-xs font-medium text-[var(--ink)]"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" aria-hidden="true" />
          <span>Checking your air context and preparing safe guidance...</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#dfaba7] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {/* Question Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(question);
        }}
        className="sticky bottom-16 z-20 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-sm md:bottom-4"
      >
        <label htmlFor="ask-saansathi-input" className="sr-only">
          Ask Saansathi a question about today’s air and your routine
        </label>
        <div className="flex gap-2">
          <input
            id="ask-saansathi-input"
            type="text"
            maxLength={400}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about cooking smoke, school commute, windows, or purifiers..."
            className="min-h-[44px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Ask</span>
          </button>
        </div>
      </form>
    </div>
  );
}
