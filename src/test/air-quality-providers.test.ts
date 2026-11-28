import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  parseOpenMeteoAirPayload,
  parseOpenMeteoLocalAsMs,
} from "@/lib/air-quality/providers/open-meteo-aq";
import { parseOgdRecords, parseOgdTimestamp } from "@/lib/air-quality/providers/ogd-cpcb";
import { getIndiaAqiBand, getKindMetadata, normalizeUnit } from "@/lib/air-quality/provenance";
import { buildDemoAirContext } from "@/lib/air-quality/fixtures";
import {
  MAX_SERVER_CACHE_ENTRIES,
  clearServerCache,
  getFreshCache,
  getServerCacheSize,
  getStaleCache,
  setCache,
} from "@/lib/air-quality/cache";
import { getAirContextBundle } from "@/lib/air-quality/normalise";
import { searchLocations } from "@/lib/air-quality/providers/open-meteo-geocode";
import { formatHourLabel, formatLocalDateTime } from "@/lib/utils/format";

describe("Open-Meteo Air Quality parsing & provenance", () => {
  it("parses current and hourly values as model_forecast and handles null gaps", () => {
    const nowMs = Date.parse("2026-11-26T12:15:00Z");
    const payload = {
      latitude: 28.65,
      longitude: 77.23,
      timezone: "Asia/Kolkata",
      current_units: { pm2_5: "μg/m³", pm10: "μg/m³" },
      current: {
        time: "2026-11-26T17:30",
        pm2_5: 79.6,
        pm10: null,
        nitrogen_dioxide: 80.3,
      },
      hourly_units: { pm2_5: "μg/m³" },
      hourly: {
        time: ["2026-11-26T17:00", "2026-11-26T18:00"],
        pm2_5: [75.2, null],
        pm10: [110, 125],
      },
    };

    const parsed = parseOpenMeteoAirPayload(
      payload,
      "Delhi, India",
      "2026-11-26T12:15:00Z",
      nowMs
    );

    expect(parsed.metadata.kind).toBe("model_forecast");
    expect(parsed.metadata.quality).toBe("valid");
    expect(parsed.currentReadings.length).toBe(2);
    expect(parsed.currentReadings[0]?.kind).toBe("model_forecast");
    expect(parsed.currentReadings[0]?.unit).toBe("µg/m³");
    expect(parsed.hourlyForecast[1]?.pm25).toBeNull();
  });

  it("marks forecasts older than 6 hours as stale and implausible values as suspect", () => {
    const nowMs = Date.parse("2026-11-26T18:00:00Z");
    const payload = {
      latitude: 28.65,
      longitude: 77.23,
      timezone: "Asia/Kolkata",
      current: {
        time: "2026-11-26T10:00",
        pm2_5: 3500, // implausible > 2000
        pm10: 140,
      },
    };

    const parsed = parseOpenMeteoAirPayload(
      payload,
      "Delhi, India",
      "2026-11-26T18:00:00Z",
      nowMs
    );

    const pm25 = parsed.currentReadings.find((r) => r.pollutant === "PM2.5");
    const pm10 = parsed.currentReadings.find((r) => r.pollutant === "PM10");
    expect(pm25?.quality).toBe("suspect");
    expect(pm10?.quality).toBe("stale");
    expect(parsed.metadata.quality).toBe("stale");
  });

  it("computes UTC epoch correctly across IST, UTC, negative, non-hour, and invalid timestamps", () => {
    // IST (+05:30 = +19800s): 2026-11-26T17:30 local === 2026-11-26T12:00:00Z
    expect(parseOpenMeteoLocalAsMs("2026-11-26T17:30", "Asia/Kolkata", 19800)).toBe(
      Date.parse("2026-11-26T12:00:00Z")
    );

    // UTC (0s): 2026-11-26T12:00 local === 2026-11-26T12:00:00Z
    expect(parseOpenMeteoLocalAsMs("2026-11-26T12:00", "UTC", 0)).toBe(
      Date.parse("2026-11-26T12:00:00Z")
    );

    // Negative offset (-05:00 = -18000s, America/New_York winter): 07:00 local === 12:00Z
    expect(parseOpenMeteoLocalAsMs("2026-11-26T07:00", "America/New_York", -18000)).toBe(
      Date.parse("2026-11-26T12:00:00Z")
    );

    // Non-hour positive offset (+05:45 = +20700s, Asia/Kathmandu): 17:45 local === 12:00Z
    expect(parseOpenMeteoLocalAsMs("2026-11-26T17:45", "Asia/Kathmandu", 20700)).toBe(
      Date.parse("2026-11-26T12:00:00Z")
    );

    // Non-hour negative offset (-03:30 = -12600s, America/St_Johns): 08:30 local === 12:00Z
    expect(parseOpenMeteoLocalAsMs("2026-11-26T08:30", "America/St_Johns", -12600)).toBe(
      Date.parse("2026-11-26T12:00:00Z")
    );

    // Missing utc_offset_seconds falls back to valid IANA timezone (America/New_York)
    expect(parseOpenMeteoLocalAsMs("2026-11-26T07:00", "America/New_York")).toBe(
      Date.parse("2026-11-26T12:00:00Z")
    );

    // Malformed offset without valid timezone, invalid calendar date, or garbage text returns null
    expect(parseOpenMeteoLocalAsMs("2026-11-26T12:00", "Invalid/Zone", 999999)).toBeNull();
    expect(parseOpenMeteoLocalAsMs("2026-02-30T12:00", "UTC", 0)).toBeNull();
    expect(parseOpenMeteoLocalAsMs("not-a-timestamp", "UTC", 0)).toBeNull();
  });

  it("evaluates staleness accurately using utc_offset_seconds for negative-offset cities", () => {
    // 2026-11-26T12:00Z is 07:00 in America/New_York (-05:00 = -18000s).
    // If current.time is 06:00 local (11:00Z), age is 1 hour -> valid, NOT stale even in UTC/IST hosts!
    const nowMs = Date.parse("2026-11-26T12:00:00Z");
    const parsed = parseOpenMeteoAirPayload(
      {
        latitude: 40.71,
        longitude: -74.0,
        utc_offset_seconds: -18000,
        timezone: "America/New_York",
        current: {
          time: "2026-11-26T06:00",
          pm2_5: 18.2,
        },
      },
      "New York, US",
      "2026-11-26T12:00:00Z",
      nowMs
    );

    expect(parsed.metadata.quality).toBe("valid");
    expect(parsed.currentReadings[0]?.quality).toBe("valid");
  });
});

describe("OGD / CPCB station observation parsing", () => {
  it("parses IST timestamps and keeps station observations distinct from official AQI", () => {
    const iso = parseOgdTimestamp("26-11-2026 17:00:00");
    expect(iso).toBe("2026-11-26T17:00:00+05:30");

    const nowMs = Date.parse("2026-11-26T17:30:00+05:30");
    const raw = {
      records: [
        {
          city: "Delhi",
          state: "Delhi",
          station: "ITO, Delhi - CPCB",
          last_update: "26-11-2026 17:00:00",
          pollutant_id: "PM2.5",
          pollutant_min: "120",
          pollutant_max: "290",
          pollutant_avg: "212",
          pollutant_unit: "ug/m3",
        },
        {
          city: "Delhi",
          state: "Delhi",
          station: "ITO, Delhi - CPCB",
          last_update: "26-11-2026 17:00:00",
          pollutant_id: "PM10",
          pollutant_avg: "NA",
        },
        {
          city: "Mumbai",
          state: "Maharashtra",
          station: "Bandra",
          last_update: "26-11-2026 17:00:00",
          pollutant_id: "PM2.5",
          pollutant_avg: "80",
        },
      ],
    };

    const records = parseOgdRecords(raw, "Delhi, India", new Date(nowMs).toISOString(), nowMs);
    expect(records).toHaveLength(1);
    expect(records[0]?.kind).toBe("station_observation");
    expect(records[0]?.pollutant).toBe("PM2.5");
    expect(records[0]?.value).toBe(212);
    expect(records[0]?.quality).toBe("valid");
    expect(records[0]?.limitationNote).toContain("NOT a composite official CPCB AQI");
  });

  it("flags station observations older than 3 hours as stale", () => {
    const nowMs = Date.parse("2026-11-26T18:00:00+05:30");
    const raw = {
      records: [
        {
          city: "Delhi",
          station: "Anand Vihar",
          last_update: "26-11-2026 12:00:00",
          pollutant_id: "PM2.5",
          pollutant_avg: "180",
        },
      ],
    };
    const records = parseOgdRecords(raw, "Delhi, India", new Date(nowMs).toISOString(), nowMs);
    expect(records[0]?.quality).toBe("stale");
  });
});

describe("India AQI bands, demo fixtures, and timezone formatting", () => {
  it("maps CPCB National AQI bands accurately", () => {
    expect(getIndiaAqiBand(40)).toBe("Good");
    expect(getIndiaAqiBand(85)).toBe("Satisfactory");
    expect(getIndiaAqiBand(150)).toBe("Moderate");
    expect(getIndiaAqiBand(250)).toBe("Poor");
    expect(getIndiaAqiBand(350)).toBe("Very Poor");
    expect(getIndiaAqiBand(432)).toBe("Severe");
  });

  it("marks demo fixtures unmistakably with DEMO DATA — NOT LIVE", () => {
    const demo = buildDemoAirContext({ scenarioId: "demo_severe_delhi" });
    expect(demo.isDemo).toBe(true);
    expect(demo.demoLabel).toContain("DEMO DATA — NOT LIVE");
    expect(demo.officialAqi.kind).toBe("demo_fixture");
    expect(demo.officialAqi.isDemo).toBe(true);
  });

  it("formats local Open-Meteo timestamps without UTC drift", () => {
    expect(formatHourLabel("2026-11-26T08:00")).toBe("08:00");
    expect(formatLocalDateTime("2026-11-26T17:30", "Asia/Kolkata")).toContain("17:30");
    expect(getKindMetadata("model_forecast", "valid").label).toBe("Modelled forecast");
  });

  it("rejects impossible OGD calendar dates, prevents cross-city leakage, flags suspect values, and normalizes unit strings", () => {
    expect(parseOgdTimestamp("32-13-2026 25:00:00")).toBeUndefined();
    expect(parseOgdTimestamp("31-02-2026 12:00:00")).toBeUndefined();
    expect(parseOgdTimestamp("NA")).toBeUndefined();
    expect(normalizeUnit("μg/m3")).toBe("µg/m³");

    const nowMs = Date.parse("2026-11-26T17:30:00+05:30");
    const suspectRaw = {
      records: [
        {
          city: "Lucknow",
          station: "Gomti Nagar",
          last_update: "26-11-2026 17:00:00",
          pollutant_id: "PM2.5",
          pollutant_avg: "2500",
        },
        {
          city: "Patna",
          station: "IGSC",
          last_update: "26-11-2026 17:00:00",
          pollutant_id: "PM2.5",
          pollutant_avg: "120",
        },
      ],
    };
    const parsed = parseOgdRecords(suspectRaw, "Lucknow, India", new Date(nowMs).toISOString(), nowMs);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.quality).toBe("suspect");
  });
});

describe("Server cache bounds, provider normalization fallback, and geocoding resilience", () => {
  beforeEach(() => {
    clearServerCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("downgrades expired entries from fresh to stale and enforces bounded cache size", () => {
    const startMs = 1_700_000_000_000;
    setCache("k-expire", { ok: true }, 1000, startMs);
    expect(getFreshCache("k-expire", startMs + 500)).toEqual({ ok: true });
    expect(getFreshCache("k-expire", startMs + 1500)).toBeNull();
    expect(getStaleCache("k-expire")?.value).toEqual({ ok: true });

    for (let i = 0; i < MAX_SERVER_CACHE_ENTRIES + 25; i++) {
      setCache(`bound-${i}`, i, 60_000, startMs);
    }
    expect(getServerCacheSize()).toBeLessThanOrEqual(MAX_SERVER_CACHE_ENTRIES);
  });

  it("downgrades previously cached forecast to stale when live Open-Meteo fails, and exposes cold outage safely", async () => {
    const baseHour = new Date().toISOString().slice(0, 13) + ":00";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            latitude: 19.08,
            longitude: 72.88,
            utc_offset_seconds: 0,
            timezone: "UTC",
            current: { time: baseHour, pm2_5: 62.4 },
            hourly: { time: [baseHour], pm2_5: [62.4] },
          }),
          { status: 200 }
        )
      )
      .mockRejectedValueOnce(new Error("Upstream network error"));
    vi.stubGlobal("fetch", fetchMock);

    const first = await getAirContextBundle({
      latitude: 19.08,
      longitude: 72.88,
      locationLabel: "Mumbai, India",
      demoScenario: "live",
    });
    expect(first.forecastMetadata?.quality).toBe("valid");

    // Simulate cache TTL expiration so normalise attempts re-fetch and falls back to stale cache
    const dateNowSpy = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 31 * 60 * 1000);
    const second = await getAirContextBundle({
      latitude: 19.08,
      longitude: 72.88,
      locationLabel: "Mumbai, India",
      demoScenario: "live",
    });
    dateNowSpy.mockRestore();

    expect(second.forecastMetadata?.quality).toBe("stale");
    expect(second.modelCurrentReadings[0]?.quality).toBe("stale");
    expect(second.diagnostics[0]?.status).toBe("stale");

    // Cold outage (uncached city + rejecting fetch) preserves error diagnostic without fake data
    const cold = await getAirContextBundle({
      latitude: 12.97,
      longitude: 77.59,
      locationLabel: "Bengaluru, India",
      demoScenario: "live",
    });
    expect(cold.forecastMetadata).toBeNull();
    expect(cold.officialAqi.status).toBe("unavailable");
    expect(cold.diagnostics.some((d) => d.status === "error")).toBe(true);
  });

  it("falls back gracefully to built-in city presets when Open-Meteo geocoding throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Offline")));
    const outcome = await searchLocations("Mumbai");
    expect(outcome.source).toBe("preset_fallback");
    expect(outcome.results[0]?.name).toBe("Mumbai");
    expect(outcome.warning).toContain("built-in regional city coordinates");
  });
});
