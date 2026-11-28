import { z } from "zod";
import type { DemoScenarioId } from "@/types/air-quality";
import type { ChatTurn } from "@/types/assistant";
import type { HouseholdProfile, MinimalHouseholdContext } from "@/types/household";
import type { LoggedActionEntry } from "@/types/impact";

const PROFILE_KEY = "saansathi.profile.v1";
const LOGS_KEY = "saansathi.action_logs.v1";
const CHAT_KEY = "saansathi.chat_history.v1";
const SCENARIO_KEY = "saansathi.demo_scenario.v1";

const HouseholdLocationSchema = z.object({
  label: z.string().min(1).max(200),
  admin1: z.string().optional(),
  countryCode: z.string().optional(),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  timezone: z.string().min(1).max(64),
  source: z.enum(["manual_search", "browser_geolocation", "preset", "demo"]),
});

const CommuteModeSchema = z.enum([
  "two_wheeler",
  "car_solo",
  "carpool",
  "public_transit",
  "walk_cycle",
  "work_from_home",
]);

const CookingFuelSchema = z.enum([
  "lpg_png",
  "electric_induction",
  "solid_fuel_mixed",
  "unknown",
]);

const KitchenExhaustSchema = z.enum([
  "chimney_outdoor",
  "exhaust_fan",
  "window_only",
  "none_unknown",
]);

const PurifierAvailabilitySchema = z.enum(["hepa_available", "none", "unsure"]);
const BudgetBandSchema = z.enum(["free_only", "low_cost", "flexible"]);
const ExerciseHabitSchema = z.enum(["morning", "evening", "flexible", "none"]);

export const HouseholdProfileSchema = z.object({
  location: HouseholdLocationSchema.nullable(),
  schedule: z.object({
    morningWindow: z.string().min(1).max(60),
    middayWindow: z.string().min(1).max(60),
    eveningWindow: z.string().min(1).max(60),
    hasSchoolRun: z.boolean(),
    outdoorExerciseHabit: ExerciseHabitSchema,
  }),
  commuteMode: CommuteModeSchema,
  commuteRoundTripKm: z.number().finite().min(0).max(500),
  cookingFuel: CookingFuelSchema,
  kitchenExhaust: KitchenExhaustSchema,
  purifierAvailability: PurifierAvailabilitySchema,
  budgetBand: BudgetBandSchema,
  extraCautionHousehold: z.boolean(),
  language: z.enum(["en", "hi"]),
  setupCompleted: z.boolean(),
  updatedAt: z.string().min(1),
});

const RecommendationIdSchema = z.enum([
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
]);

const ImpactTypeSchema = z.enum([
  "exposure_opportunity",
  "vehicle_km_avoided",
  "indoor_source_control",
  "routine_completed",
  "community_participation",
]);

export const LoggedActionEntrySchema = z.object({
  id: z.string().min(1),
  recommendationId: RecommendationIdSchema,
  title: z.string().min(1),
  impactType: ImpactTypeSchema,
  timeWindow: z.string().optional(),
  vehicleKmAvoided: z.number().finite().min(0).max(500),
  outdoorBlockRescheduled: z.boolean(),
  indoorSourceAction: z.boolean(),
  communityChallengeId: z.string().optional(),
  notes: z.string().optional(),
  completedAt: z.string().min(1),
});

const ChatTurnSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["user", "assistant"]),
  question: z.string().optional(),
  result: z
    .object({
      source: z.enum(["gemini", "deterministic_fallback"]),
      modelUsed: z.string().optional(),
      fallbackReason: z.string().optional(),
      medicalEscalationNotice: z.string().optional(),
      response: z.object({
        summary: z.string(),
        dataCaveat: z.string().nullable(),
        actions: z.array(
          z.object({
            recommendationId: RecommendationIdSchema,
            title: z.string(),
            timeWindow: z.string(),
            whyForThisFamily: z.string(),
            steps: z.array(z.string()),
            effort: z.enum(["low", "medium", "high"]),
            cost: z.enum(["free", "low", "optional_purchase"]),
            impactType: ImpactTypeSchema,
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
    })
    .optional(),
  createdAt: z.string().min(1),
});

export const DEFAULT_HOUSEHOLD_PROFILE: HouseholdProfile = {
  location: null,
  schedule: {
    morningWindow: "07:30–09:30",
    middayWindow: "12:30–15:30",
    eveningWindow: "17:30–20:30",
    hasSchoolRun: true,
    outdoorExerciseHabit: "morning",
  },
  commuteMode: "two_wheeler",
  commuteRoundTripKm: 10,
  cookingFuel: "lpg_png",
  kitchenExhaust: "exhaust_fan",
  purifierAvailability: "none",
  budgetBand: "free_only",
  extraCautionHousehold: false,
  language: "en",
  setupCompleted: false,
  updatedAt: new Date(0).toISOString(),
};

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadHouseholdProfile(): HouseholdProfile {
  if (!isBrowser()) return DEFAULT_HOUSEHOLD_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_HOUSEHOLD_PROFILE;
    const rawJson: unknown = JSON.parse(raw);
    if (!rawJson || typeof rawJson !== "object" || Array.isArray(rawJson)) {
      return DEFAULT_HOUSEHOLD_PROFILE;
    }
    const candidateRecord = rawJson as Record<string, unknown>;
    const rawSchedule =
      candidateRecord.schedule && typeof candidateRecord.schedule === "object"
        ? (candidateRecord.schedule as Record<string, unknown>)
        : {};
    const merged = {
      ...DEFAULT_HOUSEHOLD_PROFILE,
      ...candidateRecord,
      schedule: {
        ...DEFAULT_HOUSEHOLD_PROFILE.schedule,
        ...rawSchedule,
      },
    };
    const validated = HouseholdProfileSchema.safeParse(merged);
    return validated.success ? validated.data : DEFAULT_HOUSEHOLD_PROFILE;
  } catch {
    return DEFAULT_HOUSEHOLD_PROFILE;
  }
}

export function saveHouseholdProfile(profile: HouseholdProfile): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(
    PROFILE_KEY,
    JSON.stringify({
      ...profile,
      updatedAt: new Date().toISOString(),
    })
  );
}

export function loadActionLogs(): LoggedActionEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(LOGS_KEY);
    if (!raw) return [];
    const parsedJson: unknown = JSON.parse(raw);
    if (!Array.isArray(parsedJson)) return [];
    const valid: LoggedActionEntry[] = [];
    for (const item of parsedJson) {
      const checked = LoggedActionEntrySchema.safeParse(item);
      if (checked.success) valid.push(checked.data);
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveActionLogs(entries: LoggedActionEntry[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(LOGS_KEY, JSON.stringify(entries));
}

export function loadChatHistory(): ChatTurn[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(CHAT_KEY);
    if (!raw) return [];
    const parsedJson: unknown = JSON.parse(raw);
    if (!Array.isArray(parsedJson)) return [];
    const valid: ChatTurn[] = [];
    for (const item of parsedJson) {
      const checked = ChatTurnSchema.safeParse(item);
      if (checked.success) valid.push(checked.data);
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveChatHistory(turns: ChatTurn[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(CHAT_KEY, JSON.stringify(turns.slice(-20)));
}

export function loadScenarioPreference(): DemoScenarioId {
  if (!isBrowser()) return "live";
  const raw = window.localStorage.getItem(SCENARIO_KEY);
  if (
    raw === "demo_severe_delhi" ||
    raw === "demo_moderate_haze" ||
    raw === "demo_stale_outage"
  ) {
    return raw;
  }
  return "live";
}

export function saveScenarioPreference(scenario: DemoScenarioId): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(SCENARIO_KEY, scenario);
}

export function resetAllLocalData(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(PROFILE_KEY);
  window.localStorage.removeItem(LOGS_KEY);
  window.localStorage.removeItem(CHAT_KEY);
  window.localStorage.removeItem(SCENARIO_KEY);
}

export function toMinimalHouseholdContext(
  profile: HouseholdProfile
): MinimalHouseholdContext {
  return {
    locationLabel: profile.location?.label ?? "Location not set",
    timezone: profile.location?.timezone ?? "Asia/Kolkata",
    hasSchoolRun: profile.schedule.hasSchoolRun,
    commuteMode: profile.commuteMode,
    cookingFuel: profile.cookingFuel,
    kitchenExhaust: profile.kitchenExhaust,
    purifierAvailability: profile.purifierAvailability,
    budgetBand: profile.budgetBand,
    extraCautionHousehold: profile.extraCautionHousehold,
    outdoorExerciseHabit: profile.schedule.outdoorExerciseHabit,
    language: profile.language,
  };
}

export function buildProfileFromMinimalContext(
  household: MinimalHouseholdContext,
  coords: { latitude: number; longitude: number }
): HouseholdProfile {
  return {
    location: {
      label: household.locationLabel,
      latitude: coords.latitude,
      longitude: coords.longitude,
      timezone: household.timezone,
      source: "manual_search",
    },
    schedule: {
      morningWindow: DEFAULT_HOUSEHOLD_PROFILE.schedule.morningWindow,
      middayWindow: DEFAULT_HOUSEHOLD_PROFILE.schedule.middayWindow,
      eveningWindow: DEFAULT_HOUSEHOLD_PROFILE.schedule.eveningWindow,
      hasSchoolRun: household.hasSchoolRun,
      outdoorExerciseHabit: household.outdoorExerciseHabit,
    },
    commuteMode: household.commuteMode,
    commuteRoundTripKm: DEFAULT_HOUSEHOLD_PROFILE.commuteRoundTripKm,
    cookingFuel: household.cookingFuel,
    kitchenExhaust: household.kitchenExhaust,
    purifierAvailability: household.purifierAvailability,
    budgetBand: household.budgetBand,
    extraCautionHousehold: household.extraCautionHousehold,
    language: household.language,
    setupCompleted: true,
    updatedAt: new Date().toISOString(),
  };
}

export function exportLocalDataSnapshot() {
  return {
    exportedAt: new Date().toISOString(),
    storageKeys: [PROFILE_KEY, LOGS_KEY, CHAT_KEY, SCENARIO_KEY],
    profile: loadHouseholdProfile(),
    actionLogs: loadActionLogs(),
    chatHistory: loadChatHistory(),
    scenario: loadScenarioPreference(),
  };
}
