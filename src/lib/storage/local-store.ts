import type { DemoScenarioId } from "@/types/air-quality";
import type { ChatTurn } from "@/types/assistant";
import type { HouseholdProfile, MinimalHouseholdContext } from "@/types/household";
import type { LoggedActionEntry } from "@/types/impact";

const PROFILE_KEY = "saansathi.profile.v1";
const LOGS_KEY = "saansathi.action_logs.v1";
const CHAT_KEY = "saansathi.chat_history.v1";
const SCENARIO_KEY = "saansathi.demo_scenario.v1";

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
    const parsed = JSON.parse(raw) as Partial<HouseholdProfile>;
    return {
      ...DEFAULT_HOUSEHOLD_PROFILE,
      ...parsed,
      schedule: {
        ...DEFAULT_HOUSEHOLD_PROFILE.schedule,
        ...(parsed.schedule ?? {}),
      },
    };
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
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LoggedActionEntry[]) : [];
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
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatTurn[]) : [];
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
