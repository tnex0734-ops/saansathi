"use client";

import React, { useState } from "react";
import { Check, FlaskConical, ShieldCheck, Users } from "lucide-react";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { DEMO_COMMUNITY_CHALLENGES } from "@/lib/recommendations/library";

export default function CommunityPage() {
  const { hydrated, strings, actionLogs, logCompletedAction } = useSaansathi();
  const [kmOverrides, setKmOverrides] = useState<Record<string, string>>({});

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />;
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">
          {strings.communityTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {strings.communitySubtitle}
        </p>
      </header>

      {/* Prominent Demo & Privacy Disclosure */}
      <section
        aria-label="Demo community disclosure"
        className="space-y-2 rounded-2xl border-2 border-[var(--demo-border)] bg-[var(--demo-bg)] p-4 text-xs text-[var(--demo-ink)]"
      >
        <p className="flex items-center gap-2 text-sm font-bold">
          <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>DEMO COMMUNITY BENCHMARKS — SEEDED DATA</span>
        </p>
        <p>
          Neighbourhood counts shown below are illustrative demo benchmarks only—not real active households or measured city pollution changes. Any actions you log stay private on this device unless you choose to export or share them yourself.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {DEMO_COMMUNITY_CHALLENGES.map((challenge) => {
          const userCount = actionLogs.filter(
            (l) => l.communityChallengeId === challenge.id
          ).length;
          const isCommuteChallenge = challenge.id === "comm-shared-commute-tuesday";
          const kmValue = kmOverrides[challenge.id] ?? "6";

          return (
            <article
              key={challenge.id}
              className="flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-0.5 font-semibold text-[var(--brand)]">
                    {challenge.cadenceLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--demo-border)] bg-[var(--demo-bg)] px-2.5 py-0.5 font-semibold text-[var(--demo-ink)]">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    <span>Demo benchmark: {challenge.demoParticipantCount}</span>
                  </span>
                </div>

                <h2 className="text-lg font-bold text-[var(--ink)]">{challenge.title}</h2>
                <p className="text-sm text-[var(--ink-muted)]">{challenge.summary}</p>

                <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--ink)]">
                  {challenge.steps.map((stepText, idx) => (
                    <li key={idx}>{stepText}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 space-y-3 border-t border-[var(--line)] pt-3">
                <p className="text-[11px] text-[var(--ink-muted)]">{challenge.demoNote}</p>

                {isCommuteChallenge && (
                  <div className="flex items-center gap-2 text-xs">
                    <label
                      htmlFor={`km-${challenge.id}`}
                      className="font-semibold text-[var(--ink)]"
                    >
                      Solo km replaced (optional):
                    </label>
                    <input
                      id={`km-${challenge.id}`}
                      type="number"
                      min={0}
                      max={200}
                      step={0.5}
                      value={kmValue}
                      onChange={(e) =>
                        setKmOverrides((prev) => ({
                          ...prev,
                          [challenge.id]: e.target.value,
                        }))
                      }
                      className="min-h-[36px] w-20 rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-2 tabular-nums"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ink)] tabular-nums">
                    Your local logs: {userCount}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      logCompletedAction({
                        recommendationId: challenge.recommendationId,
                        title: challenge.title,
                        impactType: "community_participation",
                        vehicleKmAvoided: isCommuteChallenge ? Number(kmValue) || 0 : 0,
                        communityChallengeId: challenge.id,
                        indoorSourceAction: challenge.recommendationId === "R04",
                      })
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-hover)]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Log my action</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 text-xs text-[var(--ink)]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
        <p>
          <strong>Privacy guarantee:</strong> Saansathi never publishes household routines, extra-caution flags, or street locations to a public leaderboard.
        </p>
      </section>
    </div>
  );
}
