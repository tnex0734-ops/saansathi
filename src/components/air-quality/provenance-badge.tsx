"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  HelpCircle,
  Radar,
  TrendingUp,
} from "lucide-react";
import type { AirDataKind, AirQualityFlag } from "@/types/air-quality";
import { cn } from "@/lib/utils/cn";

interface ProvenanceBadgeProps {
  kind: AirDataKind | "unavailable";
  quality?: AirQualityFlag;
  compact?: boolean;
}

export function ProvenanceBadge({
  kind,
  quality = "valid",
  compact = false,
}: ProvenanceBadgeProps) {
  const isStale = quality === "stale";
  const isSuspect = quality === "suspect";

  if (kind === "demo_fixture") {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--demo-border)] bg-[var(--demo-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--demo-ink)]">
          <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>DEMO DATA — NOT LIVE</span>
        </span>
        {(isStale || isSuspect) && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#d6a360] bg-[var(--caution-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--caution)]">
            {isSuspect ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{isSuspect ? "Suspect value" : "Stale"}</span>
          </span>
        )}
      </span>
    );
  }

  if (kind === "unavailable") {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-muted)]">
          <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Unavailable</span>
        </span>
        {isStale && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#d6a360] bg-[var(--caution-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--caution)]">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Stale</span>
          </span>
        )}
      </span>
    );
  }

  if (isStale || isSuspect) {
    const kindLabel =
      kind === "official_aqi"
        ? "Official AQI"
        : kind === "station_observation"
          ? "Station"
          : "Forecast";
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6a360] bg-[var(--caution-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--caution)]">
        {isSuspect ? (
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>
          {kindLabel} · {isSuspect ? "Suspect value" : "Stale"}
        </span>
      </span>
    );
  }

  if (kind === "official_aqi") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#96c4af] bg-[var(--success-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--success)]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Official CPCB AQI</span>
      </span>
    );
  }

  if (kind === "station_observation") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#a5cab9] bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand)]">
        <Radar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? "Station" : "Station observation"}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-[#b4c8d8] bg-[#eaf2f8] px-2.5 py-0.5 text-xs font-semibold text-[#1e4d73]"
      )}
    >
      <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{compact ? "Modelled" : "Modelled forecast"}</span>
    </span>
  );
}
