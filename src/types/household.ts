export type CommuteMode =
  | "two_wheeler"
  | "car_solo"
  | "carpool"
  | "public_transit"
  | "walk_cycle"
  | "work_from_home";

export type CookingFuel =
  | "lpg_png"
  | "electric_induction"
  | "solid_fuel_mixed"
  | "unknown";

export type KitchenExhaust =
  | "chimney_outdoor"
  | "exhaust_fan"
  | "window_only"
  | "none_unknown";

export type PurifierAvailability = "hepa_available" | "none" | "unsure";

export type BudgetBand = "free_only" | "low_cost" | "flexible";

export type ExerciseHabit = "morning" | "evening" | "flexible" | "none";

export type AppLanguage = "en" | "hi";

export interface HouseholdLocation {
  label: string;
  admin1?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  source: "manual_search" | "browser_geolocation" | "preset" | "demo";
}

export interface HouseholdSchedule {
  morningWindow: string;
  middayWindow: string;
  eveningWindow: string;
  hasSchoolRun: boolean;
  outdoorExerciseHabit: ExerciseHabit;
}

export interface HouseholdProfile {
  location: HouseholdLocation | null;
  schedule: HouseholdSchedule;
  commuteMode: CommuteMode;
  commuteRoundTripKm: number;
  cookingFuel: CookingFuel;
  kitchenExhaust: KitchenExhaust;
  purifierAvailability: PurifierAvailability;
  budgetBand: BudgetBand;
  extraCautionHousehold: boolean;
  language: AppLanguage;
  setupCompleted: boolean;
  updatedAt: string;
}

export interface MinimalHouseholdContext {
  locationLabel: string;
  timezone: string;
  hasSchoolRun: boolean;
  commuteMode: CommuteMode;
  cookingFuel: CookingFuel;
  kitchenExhaust: KitchenExhaust;
  purifierAvailability: PurifierAvailability;
  budgetBand: BudgetBand;
  extraCautionHousehold: boolean;
  outdoorExerciseHabit: ExerciseHabit;
  language: AppLanguage;
}
