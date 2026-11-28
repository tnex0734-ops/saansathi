import type { ImpactSummary, LoggedActionEntry } from "@/types/impact";

/**
 * Computes transparent behaviour-proxy metrics from logged user actions.
 * Explicitly prohibits fabricating health-benefit percentages, grams of PM2.5
 * reduced, or CO2 savings without validated local emissions methodology.
 */
export function computeImpactSummary(entries: LoggedActionEntry[]): ImpactSummary {
  let outdoorBlocksRescheduled = 0;
  let vehicleKmAvoided = 0;
  let indoorSourceActionsCompleted = 0;
  let cleanAirRoutineCompletions = 0;
  let communityActionsCompleted = 0;

  for (const entry of entries) {
    cleanAirRoutineCompletions += 1;

    if (entry.outdoorBlockRescheduled || entry.impactType === "exposure_opportunity") {
      outdoorBlocksRescheduled += 1;
    }

    if (Number.isFinite(entry.vehicleKmAvoided) && entry.vehicleKmAvoided > 0) {
      vehicleKmAvoided += entry.vehicleKmAvoided;
    }

    if (entry.indoorSourceAction || entry.impactType === "indoor_source_control") {
      indoorSourceActionsCompleted += 1;
    }

    if (entry.communityChallengeId || entry.impactType === "community_participation") {
      communityActionsCompleted += 1;
    }
  }

  return {
    outdoorBlocksRescheduled,
    vehicleKmAvoided: Math.round(vehicleKmAvoided * 10) / 10,
    indoorSourceActionsCompleted,
    cleanAirRoutineCompletions,
    communityActionsCompleted,
  };
}

export function sanitizeVehicleKm(input: number): number {
  if (!Number.isFinite(input) || input < 0) return 0;
  // Cap single entry sanity bound at 500 km to prevent accidental typos skewing logs.
  return Math.min(Math.round(input * 10) / 10, 500);
}

export const IMPACT_METHODOLOGY_ITEMS = [
  {
    key: "outdoorBlocksRescheduled",
    label: "Outdoor blocks rescheduled",
    unit: "blocks",
    formula: "Count of logged actions where an outdoor exercise or errand block was shifted indoors or to a lower-pollution window.",
    doesNotClaim: "Does not measure personal inhaled dose or guarantee exposure reduction.",
  },
  {
    key: "vehicleKmAvoided",
    label: "Solo vehicle km replaced",
    unit: "km",
    formula: "Sum of vehicle kilometres explicitly entered by you when choosing transit, carpooling, remote options, or trip consolidation.",
    doesNotClaim: "Does not convert km to CO2 grams or ambient AQI reductions without locally validated vehicle emission factors.",
  },
  {
    key: "indoorSourceActionsCompleted",
    label: "Indoor source actions",
    unit: "actions",
    formula: "Count of completed source-control, kitchen exhaust, or damp-cleaning tasks.",
    doesNotClaim: "Does not estimate indoor µg/m³ reductions (which vary widely by room volume, sealing, and outdoor infiltration).",
  },
  {
    key: "cleanAirRoutineCompletions",
    label: "Clean-air routines completed",
    unit: "routines",
    formula: "Total number of daily planner, home-air, and community actions logged in local browser storage.",
    doesNotClaim: "Does not score lung health or prevent respiratory illness.",
  },
  {
    key: "communityActionsCompleted",
    label: "Community actions",
    unit: "actions",
    formula: "Count of neighbourhood challenge actions you logged locally; seeded challenge totals are separately labelled as demo benchmarks.",
    doesNotClaim: "Does not claim verified citywide participation or ambient pollution reduction.",
  },
] as const;
