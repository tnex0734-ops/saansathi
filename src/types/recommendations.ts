export type RecommendationId =
  | "R01"
  | "R02"
  | "R03"
  | "R04"
  | "R05"
  | "R06"
  | "R07"
  | "R08"
  | "R09"
  | "R10"
  | "R11"
  | "R12";

export type EvidenceId =
  | "EVID-WHO-2024"
  | "EVID-WHO-AQG-2021"
  | "EVID-EPA-IAQ-CLEANERS"
  | "EVID-EPA-IAQ-OZONE"
  | "EVID-NCDC-2021"
  | "EVID-NCDC-2025"
  | "EVID-CPCB-NAQI"
  | "EVID-OPEN-METEO-CAMS";

export type ActionEffort = "low" | "medium" | "high";

export type ActionCost = "free" | "low" | "optional_purchase";

export type ImpactType =
  | "exposure_opportunity"
  | "vehicle_km_avoided"
  | "indoor_source_control"
  | "routine_completed"
  | "community_participation";

export type TimeBlockKey =
  | "morning_commute"
  | "school_work"
  | "midday_ventilation"
  | "cooking_window"
  | "evening_errands"
  | "exercise_block";

export type SafetyPosture =
  | "severe_advisory"
  | "high_pollution_caution"
  | "elevated_trend"
  | "unverified_conditions";

export interface EvidenceSource {
  id: EvidenceId;
  shortLabel: string;
  title: string;
  organisation: string;
  year: string;
  url: string;
  summary: string;
}

export interface CuratedRecommendation {
  id: RecommendationId;
  shortTitle: string;
  guidance: string;
  conditions: string;
  evidenceIds: EvidenceId[];
  category: "advisory" | "outdoor" | "indoor_source" | "ventilation" | "filtration" | "mobility" | "community";
  defaultEffort: ActionEffort;
  defaultCost: ActionCost;
  defaultImpactType: ImpactType;
}

export interface PlannedAction {
  id: string;
  recommendationId: RecommendationId;
  timeBlock: TimeBlockKey;
  timeWindow: string;
  title: string;
  whyForThisFamily: string;
  saferAlternative?: string;
  steps: string[];
  effort: ActionEffort;
  cost: ActionCost;
  impactType: ImpactType;
  impactExplanation: string;
  evidenceIds: EvidenceId[];
  ruleReason: string;
  supportsVehicleKmInput: boolean;
  countsAsOutdoorReschedule: boolean;
}

export interface DeterministicPlanResult {
  safetyPosture: SafetyPosture;
  safetyHeadline: string;
  safetySummary: string;
  dataLimitationBanner: string;
  blockedActivities: string[];
  bestVentilationWindow: {
    windowLabel: string;
    basis: string;
    isVerifiedSafe: false;
  };
  allowedRecommendationIds: RecommendationId[];
  actions: PlannedAction[];
  extraCautionNote?: string;
}
