import { beforeEach, describe, expect, it } from "vitest";
import { computeImpactSummary, sanitizeVehicleKm } from "@/lib/recommendations/impact";
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  buildProfileFromMinimalContext,
  loadActionLogs,
  loadChatHistory,
  loadHouseholdProfile,
  resetAllLocalData,
  saveActionLogs,
  saveHouseholdProfile,
  toMinimalHouseholdContext,
} from "@/lib/storage/local-store";
import { formatDateKeyInTimeZone, isSameLocalDay } from "@/lib/utils/format";
import { checkRateLimit, clearRateLimitBuckets } from "@/lib/utils/rate-limit";
import type { LoggedActionEntry } from "@/types/impact";

describe("Impact calculation constraints", () => {
  it("counts only transparent behaviour proxies and sanitizes negative or extreme km", () => {
    expect(sanitizeVehicleKm(-12)).toBe(0);
    expect(sanitizeVehicleKm(9999)).toBe(500);
    expect(sanitizeVehicleKm(12.34)).toBe(12.3);

    const entries: LoggedActionEntry[] = [
      {
        id: "1",
        recommendationId: "R02",
        title: "Moved morning walk indoors",
        impactType: "exposure_opportunity",
        vehicleKmAvoided: 0,
        outdoorBlockRescheduled: true,
        indoorSourceAction: false,
        completedAt: "2026-11-26T08:00:00Z",
      },
      {
        id: "2",
        recommendationId: "R11",
        title: "Took metro instead of solo drive",
        impactType: "vehicle_km_avoided",
        vehicleKmAvoided: 14.5,
        outdoorBlockRescheduled: false,
        indoorSourceAction: false,
        completedAt: "2026-11-26T09:00:00Z",
      },
      {
        id: "3",
        recommendationId: "R04",
        title: "Skipped evening mosquito coil",
        impactType: "indoor_source_control",
        vehicleKmAvoided: 0,
        outdoorBlockRescheduled: false,
        indoorSourceAction: true,
        completedAt: "2026-11-26T19:00:00Z",
      },
      {
        id: "4",
        recommendationId: "R12",
        title: "Zero leaf burning block check",
        impactType: "community_participation",
        vehicleKmAvoided: 0,
        outdoorBlockRescheduled: false,
        indoorSourceAction: false,
        communityChallengeId: "comm-zero-leaf-burning",
        completedAt: "2026-11-26T20:00:00Z",
      },
    ];

    const summary = computeImpactSummary(entries);
    expect(summary).toEqual({
      outdoorBlocksRescheduled: 1,
      vehicleKmAvoided: 14.5,
      indoorSourceActionsCompleted: 1,
      cleanAirRoutineCompletions: 4,
      communityActionsCompleted: 1,
    });
  });
});

describe("Local-first storage & reset controls", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("persists household settings and action logs and clears everything on reset", () => {
    saveHouseholdProfile({
      ...DEFAULT_HOUSEHOLD_PROFILE,
      commuteMode: "public_transit",
      setupCompleted: true,
    });

    saveActionLogs([
      {
        id: "test-1",
        recommendationId: "R04",
        title: "Skipped incense",
        impactType: "indoor_source_control",
        vehicleKmAvoided: 0,
        outdoorBlockRescheduled: false,
        indoorSourceAction: true,
        completedAt: "2026-11-26T10:00:00Z",
      },
    ]);

    expect(loadHouseholdProfile().commuteMode).toBe("public_transit");
    expect(loadActionLogs()).toHaveLength(1);

    resetAllLocalData();

    expect(loadHouseholdProfile().setupCompleted).toBe(false);
    expect(loadActionLogs()).toEqual([]);
  });

  it("safely recovers from corrupted JSON or invalid field values in localStorage", () => {
    window.localStorage.setItem("saansathi.profile.v1", "{bad-json");
    expect(loadHouseholdProfile()).toEqual(DEFAULT_HOUSEHOLD_PROFILE);

    window.localStorage.setItem(
      "saansathi.profile.v1",
      JSON.stringify({ commuteMode: "helicopter", commuteRoundTripKm: -50 })
    );
    expect(loadHouseholdProfile()).toEqual(DEFAULT_HOUSEHOLD_PROFILE);

    window.localStorage.setItem(
      "saansathi.action_logs.v1",
      JSON.stringify([
        {
          id: "valid-1",
          recommendationId: "R04",
          title: "Valid action",
          impactType: "indoor_source_control",
          vehicleKmAvoided: 0,
          outdoorBlockRescheduled: false,
          indoorSourceAction: true,
          completedAt: "2026-11-26T10:00:00Z",
        },
        { bogus: true },
      ])
    );
    expect(loadActionLogs()).toHaveLength(1);

    window.localStorage.setItem("saansathi.chat_history.v1", "not-an-array");
    expect(loadChatHistory()).toEqual([]);
  });

  it("constructs symmetric minimal and full household profiles cleanly", () => {
    const minimal = toMinimalHouseholdContext({
      ...DEFAULT_HOUSEHOLD_PROFILE,
      location: {
        label: "Lucknow, Uttar Pradesh, India",
        latitude: 26.85,
        longitude: 80.95,
        timezone: "Asia/Kolkata",
        source: "manual_search",
      },
      extraCautionHousehold: true,
      language: "hi",
    });
    const rebuilt = buildProfileFromMinimalContext(minimal, {
      latitude: 26.85,
      longitude: 80.95,
    });
    expect(rebuilt.location?.label).toBe("Lucknow, Uttar Pradesh, India");
    expect(rebuilt.extraCautionHousehold).toBe(true);
    expect(rebuilt.language).toBe("hi");
  });
});

describe("Timezone-aware local day checks & sliding-window rate limits", () => {
  it("evaluates local day boundaries accurately across UTC vs Asia/Kolkata overnight window", () => {
    // 2026-11-28T19:00:00Z === 2026-11-29 00:30 IST
    const istPostMidnightIso = "2026-11-28T19:00:00Z";
    expect(formatDateKeyInTimeZone(istPostMidnightIso, "UTC")).toBe("2026-11-28");
    expect(formatDateKeyInTimeZone(istPostMidnightIso, "Asia/Kolkata")).toBe("2026-11-29");

    const sameIstMorning = new Date("2026-11-29T04:00:00Z"); // 09:30 IST on 2026-11-29
    expect(isSameLocalDay(istPostMidnightIso, "Asia/Kolkata", sameIstMorning)).toBe(true);
    expect(isSameLocalDay("2026-11-28T17:00:00Z", "Asia/Kolkata", sameIstMorning)).toBe(false);
  });

  it("enforces and resets sliding-window rate limits cleanly", () => {
    clearRateLimitBuckets();
    const baseMs = 1_700_000_000_000;
    expect(checkRateLimit("k1", 2, 1000, baseMs)).toEqual({ allowed: true, remaining: 1 });
    expect(checkRateLimit("k1", 2, 1000, baseMs + 100)).toEqual({ allowed: true, remaining: 0 });
    expect(checkRateLimit("k1", 2, 1000, baseMs + 200)).toEqual({ allowed: false, remaining: 0 });
    expect(checkRateLimit("k1", 2, 1000, baseMs + 1100)).toEqual({ allowed: true, remaining: 1 });
  });
});
