import { beforeEach, describe, expect, it } from "vitest";
import { computeImpactSummary, sanitizeVehicleKm } from "@/lib/recommendations/impact";
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  loadActionLogs,
  loadHouseholdProfile,
  resetAllLocalData,
  saveActionLogs,
  saveHouseholdProfile,
} from "@/lib/storage/local-store";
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
});
