import { describe, expect, it } from "vitest";
import { buildDemoAirContext } from "@/lib/air-quality/fixtures";
import {
  computeAllowedRecommendationIds,
  evaluateSafetyPosture,
  findBestVentilationWindow,
  generateDeterministicPlan,
} from "@/lib/recommendations/rules";
import { DEFAULT_HOUSEHOLD_PROFILE } from "@/lib/storage/local-store";
import type { HouseholdProfile } from "@/types/household";

function makeProfile(overrides: Partial<HouseholdProfile> = {}): HouseholdProfile {
  return {
    ...DEFAULT_HOUSEHOLD_PROFILE,
    location: {
      label: "Delhi, NCT of Delhi, India",
      latitude: 28.65,
      longitude: 77.23,
      timezone: "Asia/Kolkata",
      source: "manual_search",
    },
    setupCompleted: true,
    ...overrides,
  };
}

describe("Deterministic safety gates & recommendation engine", () => {
  it("blocks strenuous outdoor exercise, school sports, and active outdoor commute under Severe advisory", () => {
    const severeAir = buildDemoAirContext({ scenarioId: "demo_severe_delhi" });
    const profile = makeProfile({
      commuteMode: "two_wheeler",
      extraCautionHousehold: true,
    });

    const plan = generateDeterministicPlan(severeAir, profile);

    expect(plan.safetyPosture).toBe("severe_advisory");
    expect(plan.blockedActivities).toContain("strenuous_outdoor_exercise");
    expect(plan.blockedActivities).toContain("outdoor_school_sports");
    expect(plan.blockedActivities).toContain("active_outdoor_commute");
    expect(plan.allowedRecommendationIds).not.toContain("R03");

    const exerciseAction = plan.actions.find((a) => a.timeBlock === "exercise_block");
    expect(exerciseAction?.recommendationId).toBe("R02");
    expect(exerciseAction?.title.toLowerCase()).toContain("indoors");

    const commuteAction = plan.actions.find((a) => a.timeBlock === "morning_commute");
    expect(commuteAction?.saferAlternative).toBeTruthy();
    expect(commuteAction?.title.toLowerCase()).toContain("skip outdoor active commute");
  });

  it("never labels air as safe when official CPCB AQI is unavailable or data is stale", () => {
    const moderateDemo = buildDemoAirContext({ scenarioId: "demo_moderate_haze" });
    const posture = evaluateSafetyPosture(moderateDemo);

    expect(posture.posture).toBe("elevated_trend");
    expect(posture.headline.toLowerCase()).not.toContain("safe");
    expect(posture.dataLimitationBanner).toContain("Official CPCB AQI is unavailable");

    const staleDemo = buildDemoAirContext({ scenarioId: "demo_stale_outage" });
    const stalePosture = evaluateSafetyPosture(staleDemo);
    expect(stalePosture.posture).toBe("unverified_conditions");
    expect(stalePosture.blockedActivities).toContain("unverified_active_outdoor_commute");
  });

  it("withholds R09 optional purifier push for free-only households without a purifier", () => {
    const severeAir = buildDemoAirContext({ scenarioId: "demo_severe_delhi" });
    const freeProfile = makeProfile({
      purifierAvailability: "none",
      budgetBand: "free_only",
    });

    const allowed = computeAllowedRecommendationIds("severe_advisory", freeProfile);
    expect(allowed).not.toContain("R09");

    const plan = generateDeterministicPlan(severeAir, freeProfile);
    expect(plan.actions.some((a) => a.recommendationId === "R09")).toBe(false);
    expect(plan.actions.some((a) => a.recommendationId === "R04")).toBe(true);
  });

  it("includes extra-caution guidance without inventing medical diagnosis", () => {
    const severeAir = buildDemoAirContext({ scenarioId: "demo_severe_delhi" });
    const profile = makeProfile({ extraCautionHousehold: true });
    const plan = generateDeterministicPlan(severeAir, profile);

    expect(plan.extraCautionNote).toContain("does not provide medical advice");
    expect(plan.extraCautionNote).toContain("urgent medical care");
  });

  it("handles valid official Good, Satisfactory, and Moderate AQI without saying unavailable or harmless", () => {
    const base = buildDemoAirContext({ scenarioId: "demo_severe_delhi" });

    for (const [aqiValue, expectedBand] of [
      [38, "Good"],
      [82, "Satisfactory"],
      [164, "Moderate"],
    ] as const) {
      const air = {
        ...base,
        isDemo: false,
        officialAqi: {
          ...base.officialAqi,
          kind: "official_aqi" as const,
          isDemo: false,
          status: "available" as const,
          quality: "valid" as const,
          aqiValue,
          band: expectedBand,
          advisoryLevel: expectedBand === "Moderate" ? ("moderate" as const) : ("none" as const),
        },
      };

      const posture = evaluateSafetyPosture(air);
      expect(posture.headline).toContain(`Official AQI ${aqiValue} (${expectedBand})`);
      expect(posture.headline.toLowerCase()).not.toContain("unavailable");
      expect(posture.dataLimitationBanner.toLowerCase()).not.toContain("unavailable");
      expect(posture.summary.toLowerCase()).not.toContain("harmless");
      expect(posture.dataLimitationBanner.toLowerCase()).toContain("harmless");
      expect(posture.blockedActivities).toEqual([]);
    }
  });

  it("handles Poor/Very Poor official AQI and treats stale or invalid official AQI as unverified", () => {
    const base = buildDemoAirContext({ scenarioId: "demo_severe_delhi" });

    const poorAir = {
      ...base,
      officialAqi: {
        ...base.officialAqi,
        status: "available" as const,
        quality: "valid" as const,
        aqiValue: 260,
        band: "Poor" as const,
        advisoryLevel: "poor" as const,
      },
    };
    const poorPosture = evaluateSafetyPosture(poorAir);
    expect(poorPosture.posture).toBe("high_pollution_caution");
    expect(poorPosture.blockedActivities).toContain("strenuous_outdoor_exercise");

    // Stale official AQI with no fresh forecast/station -> must fall back to unverified_conditions
    const staleOfficialNoTrend = {
      ...base,
      stationObservations: [],
      modelCurrentReadings: [],
      hourlyForecast: [],
      officialAqi: {
        ...base.officialAqi,
        status: "available" as const,
        quality: "stale" as const,
        aqiValue: 40,
        band: "Good" as const,
        advisoryLevel: "none" as const,
      },
    };
    expect(evaluateSafetyPosture(staleOfficialNoTrend).posture).toBe("unverified_conditions");

    // Invalid negative AQI value -> must NOT be treated as valid Good AQI
    const invalidOfficial = {
      ...base,
      stationObservations: [],
      modelCurrentReadings: [],
      hourlyForecast: [],
      officialAqi: {
        ...base.officialAqi,
        status: "available" as const,
        quality: "valid" as const,
        aqiValue: -15,
        band: undefined,
        advisoryLevel: "none" as const,
      },
    };
    const invalidPosture = evaluateSafetyPosture(invalidOfficial);
    expect(invalidPosture.posture).toBe("unverified_conditions");
    expect(invalidPosture.headline.toLowerCase()).not.toContain("good");
  });

  it("enforces exact India CPCB AQI threshold boundaries and high modelled PM2.5 fallback blocks", () => {
    const base = buildDemoAirContext({ scenarioId: "demo_severe_delhi" });
    const makeOfficial = (aqiValue: number) => ({
      ...base,
      isDemo: false,
      officialAqi: {
        ...base.officialAqi,
        kind: "official_aqi" as const,
        isDemo: false,
        status: "available" as const,
        quality: "valid" as const,
        aqiValue,
        band: undefined,
        advisoryLevel: "none" as const,
      },
    });

    expect(evaluateSafetyPosture(makeOfficial(50)).headline).toContain("(Good)");
    expect(evaluateSafetyPosture(makeOfficial(51)).headline).toContain("(Satisfactory)");
    expect(evaluateSafetyPosture(makeOfficial(101)).headline).toContain("(Moderate)");
    expect(evaluateSafetyPosture(makeOfficial(200)).posture).toBe("elevated_trend");
    expect(evaluateSafetyPosture(makeOfficial(201)).posture).toBe("high_pollution_caution");
    expect(evaluateSafetyPosture(makeOfficial(400)).posture).toBe("high_pollution_caution");
    expect(evaluateSafetyPosture(makeOfficial(401)).posture).toBe("severe_advisory");

    // When official AQI is unavailable but valid modelled PM2.5 >= 150, block vigorous exercise & active commute
    const unverifiedHighModel = {
      ...buildDemoAirContext({ scenarioId: "demo_moderate_haze" }),
      modelCurrentReadings: [
        {
          ...buildDemoAirContext({ scenarioId: "demo_moderate_haze" }).modelCurrentReadings[0]!,
          value: 165,
          quality: "valid" as const,
        },
      ],
    };
    const modelPosture = evaluateSafetyPosture(unverifiedHighModel);
    expect(modelPosture.blockedActivities).toContain("strenuous_outdoor_exercise");
    expect(modelPosture.blockedActivities).toContain("active_outdoor_commute");
  });

  it("selects daytime lowest modelled ventilation window while marking isVerifiedSafe=false and tailors cooking/purifier household profiles", () => {
    const base = buildDemoAirContext({ scenarioId: "demo_moderate_haze" });
    const vent = findBestVentilationWindow(base);
    expect(vent.isVerifiedSafe).toBe(false);
    expect(vent.windowLabel).toMatch(/^\d{2}:00–\d{2}:00/);

    const staleVent = findBestVentilationWindow(
      buildDemoAirContext({ scenarioId: "demo_stale_outage" })
    );
    expect(staleVent.isVerifiedSafe).toBe(false);
    expect(staleVent.windowLabel).toContain("Check local conditions");

    const solidFuelHepaProfile = makeProfile({
      commuteMode: "work_from_home",
      cookingFuel: "solid_fuel_mixed",
      kitchenExhaust: "window_only",
      purifierAvailability: "hepa_available",
      budgetBand: "flexible",
    });
    const plan = generateDeterministicPlan(base, solidFuelHepaProfile);
    expect(plan.actions.find((a) => a.timeBlock === "cooking_window")?.recommendationId).toBe("R05");
    expect(plan.actions.some((a) => a.id === "plan-hepa-check" && a.recommendationId === "R09")).toBe(true);
    expect(plan.actions.some((a) => a.recommendationId === "R04")).toBe(true);
  });
});
