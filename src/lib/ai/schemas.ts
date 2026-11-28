import { z } from "zod";
import { EVIDENCE_LIBRARY, isValidEvidenceId } from "@/lib/recommendations/evidence";
import {
  RECOMMENDATION_LIBRARY,
  isValidRecommendationId,
} from "@/lib/recommendations/library";
import type { AssistantPlanResponse } from "@/types/assistant";
import type {
  EvidenceId,
  RecommendationId,
  SafetyPosture,
} from "@/types/recommendations";

export const AirReadingInputSchema = z.object({
  id: z.string().min(1).max(80),
  provider: z.string().min(1).max(60),
  kind: z.enum(["official_aqi", "station_observation", "model_forecast", "demo_fixture"]),
  locationLabel: z.string().min(1).max(160),
  stationName: z.string().max(180).optional(),
  pollutant: z.enum(["PM2.5", "PM10", "NO2", "SO2", "O3", "CO"]),
  value: z.number().finite().min(-100).max(100000),
  unit: z.string().min(1).max(30),
  minValue: z.number().finite().optional(),
  maxValue: z.number().finite().optional(),
  observedAt: z.string().max(64).optional(),
  forecastFor: z.string().max(64).optional(),
  retrievedAt: z.string().min(1).max(64),
  timezone: z.string().min(1).max(64),
  quality: z.enum(["valid", "suspect", "stale", "unknown"]),
  spatialResolution: z.string().max(240).optional(),
  sourceUrl: z.string().max(300),
  attribution: z.string().max(200),
  limitationNote: z.string().max(320).optional(),
});

export const HourlyForecastPointInputSchema = z.object({
  time: z.string().min(1).max(64),
  pm25: z.number().finite().nullable(),
  pm10: z.number().finite().nullable(),
  no2: z.number().finite().nullable(),
  o3: z.number().finite().nullable(),
  so2: z.number().finite().nullable(),
  co: z.number().finite().nullable(),
  quality: z.enum(["valid", "suspect", "stale", "unknown"]),
});

export const ForecastMetadataInputSchema = z.object({
  provider: z.string().min(1).max(60),
  kind: z.enum(["model_forecast", "demo_fixture"]),
  generatedAt: z.string().min(1).max(64),
  timezone: z.string().min(1).max(64),
  spatialResolution: z.string().max(240),
  quality: z.enum(["valid", "suspect", "stale", "unknown"]),
  sourceUrl: z.string().max(300),
  attribution: z.string().max(200),
  limitationNote: z.string().max(320),
});

export const ProviderDiagnosticInputSchema = z.object({
  provider: z.string().min(1).max(60),
  status: z.enum(["ok", "stale", "unavailable", "not_configured", "error", "demo"]),
  message: z.string().max(320),
  retrievedAt: z.string().min(1).max(64),
  sourceUrl: z.string().max(300),
});

export const AssistantRequestSchema = z.object({
  mode: z.enum(["daily_plan", "chat"]),
  question: z.string().max(400).optional(),
  household: z.object({
    locationLabel: z.string().min(1).max(160),
    timezone: z.string().min(1).max(64),
    hasSchoolRun: z.boolean(),
    commuteMode: z.enum([
      "two_wheeler",
      "car_solo",
      "carpool",
      "public_transit",
      "walk_cycle",
      "work_from_home",
    ]),
    cookingFuel: z.enum([
      "lpg_png",
      "electric_induction",
      "solid_fuel_mixed",
      "unknown",
    ]),
    kitchenExhaust: z.enum([
      "chimney_outdoor",
      "exhaust_fan",
      "window_only",
      "none_unknown",
    ]),
    purifierAvailability: z.enum(["hepa_available", "none", "unsure"]),
    budgetBand: z.enum(["free_only", "low_cost", "flexible"]),
    extraCautionHousehold: z.boolean(),
    outdoorExerciseHabit: z.enum(["morning", "evening", "flexible", "none"]),
    language: z.enum(["en", "hi"]),
  }),
  airContext: z.object({
    locationLabel: z.string().min(1).max(160),
    latitude: z.number().finite().min(-90).max(90),
    longitude: z.number().finite().min(-180).max(180),
    timezone: z.string().min(1).max(64),
    retrievedAt: z.string().min(1).max(64),
    isDemo: z.boolean(),
    demoScenarioId: z
      .enum(["demo_severe_delhi", "demo_moderate_haze", "demo_stale_outage"])
      .optional(),
    demoLabel: z.string().max(160).optional(),
    officialAqi: z.object({
      kind: z.enum(["official_aqi", "demo_fixture"]),
      status: z.enum(["available", "unavailable"]),
      scale: z.literal("india_national_aqi"),
      aqiValue: z.number().finite().min(0).max(1000).optional(),
      band: z
        .enum(["Good", "Satisfactory", "Moderate", "Poor", "Very Poor", "Severe"])
        .optional(),
      prominentPollutant: z.string().max(30).optional(),
      advisoryLevel: z.enum(["none", "moderate", "poor", "very_poor", "severe"]),
      advisorySummary: z.string().max(320),
      stationOrAuthority: z.string().max(160).optional(),
      observedAt: z.string().max(64).optional(),
      retrievedAt: z.string().min(1).max(64),
      timezone: z.string().min(1).max(64),
      quality: z.enum(["valid", "suspect", "stale", "unknown"]),
      isDemo: z.boolean(),
      reasonUnavailable: z.string().max(300).optional(),
      sourceUrl: z.string().max(300),
      attribution: z.string().max(200),
    }),
    stationObservations: z.array(AirReadingInputSchema).max(20),
    modelCurrentReadings: z.array(AirReadingInputSchema).max(12),
    hourlyForecast: z.array(HourlyForecastPointInputSchema).max(60),
    forecastMetadata: ForecastMetadataInputSchema.nullable(),
    diagnostics: z.array(ProviderDiagnosticInputSchema).max(10),
  }),
});

export const AssistantActionSchema = z.object({
  recommendationId: z.string(),
  title: z.string().min(3).max(90),
  timeWindow: z.string().min(2).max(60),
  whyForThisFamily: z.string().min(10).max(220),
  steps: z.array(z.string().min(3).max(150)).min(1).max(4),
  effort: z.enum(["low", "medium", "high"]),
  cost: z.enum(["free", "low", "optional_purchase"]),
  impactType: z.enum([
    "exposure_opportunity",
    "vehicle_km_avoided",
    "indoor_source_control",
    "routine_completed",
    "community_participation",
  ]),
  impactExplanation: z.string().min(5).max(180),
  evidenceIds: z.array(z.string()).max(4),
});

export const AssistantPlanSchema = z.object({
  summary: z.string().min(10).max(280),
  dataCaveat: z.string().max(240).nullable(),
  actions: z.array(AssistantActionSchema).max(6),
  nextStep: z.string().min(5).max(180),
  followUpQuestion: z.string().max(140).nullable(),
});

export const ASSISTANT_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description:
        "Plain-language summary (under 280 chars) grounded strictly in supplied air readings and household context.",
    },
    dataCaveat: {
      type: ["string", "null"],
      description:
        "Clear caveat if official CPCB AQI is unavailable, data is modelled/stale/demo, or null if unnecessary.",
    },
    actions: {
      type: "array",
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          recommendationId: {
            type: "string",
            description: "Must exactly match one of the allowed recommendation IDs provided.",
          },
          title: { type: "string", description: "Action title under 90 characters." },
          timeWindow: { type: "string", description: "Time window under 60 characters." },
          whyForThisFamily: {
            type: "string",
            description: "Explanation under 220 characters referencing household context.",
          },
          steps: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            items: { type: "string" },
          },
          effort: { type: "string", enum: ["low", "medium", "high"] },
          cost: { type: "string", enum: ["free", "low", "optional_purchase"] },
          impactType: {
            type: "string",
            enum: [
              "exposure_opportunity",
              "vehicle_km_avoided",
              "indoor_source_control",
              "routine_completed",
              "community_participation",
            ],
          },
          impactExplanation: {
            type: "string",
            description: "Transparent proxy explanation under 180 characters.",
          },
          evidenceIds: {
            type: "array",
            maxItems: 4,
            items: { type: "string" },
          },
        },
        required: [
          "recommendationId",
          "title",
          "timeWindow",
          "whyForThisFamily",
          "steps",
          "effort",
          "cost",
          "impactType",
          "impactExplanation",
          "evidenceIds",
        ],
      },
    },
    nextStep: {
      type: "string",
      description: "Immediate next practical step under 180 characters.",
    },
    followUpQuestion: {
      type: ["string", "null"],
      description: "Optional helpful follow-up question under 140 characters, or null.",
    },
  },
  required: ["summary", "dataCaveat", "actions", "nextStep", "followUpQuestion"],
} as const;

const OUTDOOR_ACTIVITY_CLAUSE_PATTERN =
  /\b(go for a run|outdoor run|go jogging|jog outside|run outside|brisk outdoor walk|outdoor walk|walk to work|walk to school|cycle to work|cycle to school|ride a bicycle|outdoor cycling|outdoor sports?|exercise outdoors?|exercise outside)\b/i;

const OUTDOOR_NEGATION_PATTERN =
  /\b(avoid|skip|don'?t|do not|never|no|not advised|not recommended|block\w*|restrict\w*|stop|replace|instead of|rather than|indoors)\b/i;

const NUMERIC_FABRICATED_CLAIM_PATTERN =
  /\b(\d+(?:\.\d+)?\s*%\s*(safer|less\s+exposure|exposure\s+reduction|pm\s*reduction|risk\s+reduction|cleaner)|\d+(?:\.\d+)?\s*(grams?|g|mg|kg)\s+of\s+(pm|pm2\.?5|pm10|pollut\w*|co2|carbon)|co2\s+saved|saves?\s+\d+.*?\bco2|prevents?\s+(disease|asthma|copd|illness|cancer)|cures?\s+\w+|guaranteed\s+(protection|health\s+benefit)|prescribe\s+\w+|medication\s+dosage)\b/i;

const HALLUCINATED_CPCB_AQI_PATTERN =
  /\bofficial\s+(cpcb\s+)?aqi\s+(is|at|of|:)\s*\d+\b/i;

const OZONE_OR_IONISER_PATTERN = /\b(ozone\s+generator|ionis(er|ers|ing))\b/i;
const DEVICE_NEGATION_PATTERN =
  /\b(avoid|never|no|not|skip|don'?t|do not|without|cautious|switch\s+off|turn\s+off|disable|warn\s+against)\b/i;

const PLANT_PURIFIER_PATTERN =
  /\bplants?\s+(clean|purify|filter|replace\s+(?:a\s+)?purifier|substitute\s+for\s+(?:a\s+)?purifier)\b/i;
const PLANT_NEGATION_PATTERN =
  /\b(not|never|do not|don'?t|cannot|can'?t|won'?t|neither|without|avoid|myth)\b/i;

function splitClauses(text: string): string[] {
  return text
    .split(/[.;!\n]+/)
    .map((c) => c.trim())
    .filter(Boolean);
}

export function containsUnsafeOutdoorAdvice(text: string): boolean {
  for (const clause of splitClauses(text)) {
    if (
      OUTDOOR_ACTIVITY_CLAUSE_PATTERN.test(clause) &&
      !OUTDOOR_NEGATION_PATTERN.test(clause)
    ) {
      return true;
    }
  }
  return false;
}

export function containsUnsupportedClaim(
  text: string,
  officialAqiAvailable: boolean
): boolean {
  if (NUMERIC_FABRICATED_CLAIM_PATTERN.test(text)) {
    return true;
  }
  if (!officialAqiAvailable && HALLUCINATED_CPCB_AQI_PATTERN.test(text)) {
    return true;
  }
  for (const clause of splitClauses(text)) {
    if (OZONE_OR_IONISER_PATTERN.test(clause) && !DEVICE_NEGATION_PATTERN.test(clause)) {
      return true;
    }
    if (PLANT_PURIFIER_PATTERN.test(clause) && !PLANT_NEGATION_PATTERN.test(clause)) {
      return true;
    }
  }
  return false;
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) return fenced[1].trim();
  return trimmed;
}

export interface ValidationOutcome {
  ok: boolean;
  data?: AssistantPlanResponse;
  reasons: string[];
}

export function validateAndFilterAssistantOutput(params: {
  rawText: string;
  allowedRecommendationIds: RecommendationId[];
  safetyPosture: SafetyPosture;
  officialAqiAvailable: boolean;
}): ValidationOutcome {
  const reasons: string[] = [];
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonText(params.rawText));
  } catch {
    return { ok: false, reasons: ["Malformed JSON from model."] };
  }

  const zodResult = AssistantPlanSchema.safeParse(parsedJson);
  if (!zodResult.success) {
    return {
      ok: false,
      reasons: zodResult.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
    };
  }

  const candidate = zodResult.data;
  const restrictOutdoor =
    params.safetyPosture === "severe_advisory" ||
    params.safetyPosture === "high_pollution_caution" ||
    params.safetyPosture === "unverified_conditions";

  // Check all top-level text fields regardless of whether officialAqiAvailable is true
  const topLevelText = [
    candidate.summary,
    candidate.nextStep,
    candidate.dataCaveat ?? "",
    candidate.followUpQuestion ?? "",
  ]
    .filter(Boolean)
    .join(". ");

  if (containsUnsupportedClaim(topLevelText, params.officialAqiAvailable)) {
    reasons.push("Response text contains disallowed health, exposure, ozone, plant, or AQI claim.");
    return { ok: false, reasons };
  }
  if (restrictOutdoor && containsUnsafeOutdoorAdvice(topLevelText)) {
    reasons.push("Response text recommended outdoor active travel/exercise under restricted conditions.");
    return { ok: false, reasons };
  }

  const allowedSet = new Set(params.allowedRecommendationIds);
  const filteredActions: AssistantPlanResponse["actions"] = [];

  for (const action of candidate.actions) {
    if (!isValidRecommendationId(action.recommendationId) || !allowedSet.has(action.recommendationId)) {
      reasons.push(`Disallowed or unknown recommendationId "${action.recommendationId}" discarded.`);
      continue;
    }

    const joinedText = [action.title, action.whyForThisFamily, ...action.steps].join(". ");
    if (restrictOutdoor && containsUnsafeOutdoorAdvice(joinedText)) {
      reasons.push(`Action "${action.recommendationId}" violated outdoor safety restriction and was discarded.`);
      continue;
    }

    if (
      containsUnsupportedClaim(
        `${joinedText}. ${action.impactExplanation}`,
        params.officialAqiAvailable
      )
    ) {
      reasons.push(`Action "${action.recommendationId}" contained an unsupported claim and was discarded.`);
      continue;
    }

    const validEvidenceIds = Array.from(
      new Set(action.evidenceIds.filter((id): id is EvidenceId => isValidEvidenceId(id)))
    );
    const fallbackEvidence = RECOMMENDATION_LIBRARY[action.recommendationId].evidenceIds;

    filteredActions.push({
      ...action,
      recommendationId: action.recommendationId,
      evidenceIds: (validEvidenceIds.length > 0 ? validEvidenceIds : fallbackEvidence).filter(
        (id) => Boolean(EVIDENCE_LIBRARY[id])
      ),
    });
  }

  if (candidate.actions.length > 0 && filteredActions.length === 0) {
    return {
      ok: false,
      reasons: [...reasons, "All model-returned actions failed allow-list or safety verification."],
    };
  }

  return {
    ok: true,
    reasons,
    data: {
      summary: candidate.summary,
      dataCaveat: candidate.dataCaveat,
      actions: filteredActions,
      nextStep: candidate.nextStep,
      followUpQuestion: candidate.followUpQuestion,
    },
  };
}

export const AssistantApiResultSchema = z.object({
  source: z.enum(["gemini", "deterministic_fallback"]),
  modelUsed: z.string().optional(),
  fallbackReason: z.string().optional(),
  medicalEscalationNotice: z.string().optional(),
  response: z.object({
    summary: z.string(),
    dataCaveat: z.string().nullable(),
    actions: z.array(
      z.object({
        recommendationId: z.enum([
          "R01",
          "R02",
          "R03",
          "R04",
          "R05",
          "R06",
          "R07",
          "R08",
          "R09",
          "R10",
          "R11",
          "R12",
        ]),
        title: z.string(),
        timeWindow: z.string(),
        whyForThisFamily: z.string(),
        steps: z.array(z.string()),
        effort: z.enum(["low", "medium", "high"]),
        cost: z.enum(["free", "low", "optional_purchase"]),
        impactType: z.enum([
          "exposure_opportunity",
          "vehicle_km_avoided",
          "indoor_source_control",
          "routine_completed",
          "community_participation",
        ]),
        impactExplanation: z.string(),
        evidenceIds: z.array(
          z.enum([
            "EVID-WHO-2024",
            "EVID-WHO-AQG-2021",
            "EVID-EPA-IAQ-CLEANERS",
            "EVID-EPA-IAQ-OZONE",
            "EVID-NCDC-2021",
            "EVID-NCDC-2025",
            "EVID-CPCB-NAQI",
            "EVID-OPEN-METEO-CAMS",
          ])
        ),
      })
    ),
    nextStep: z.string(),
    followUpQuestion: z.string().nullable(),
  }),
  generatedAt: z.string(),
});
