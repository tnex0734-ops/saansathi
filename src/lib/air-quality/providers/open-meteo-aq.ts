import { z } from "zod";
import type {
  AirQualityFlag,
  AirReading,
  HourlyForecastPoint,
  PollutantCode,
} from "@/types/air-quality";
import { FORECAST_STALE_HOURS, isTimestampStale } from "@/lib/utils/format";
import { isPlausiblePollutantValue, normalizeUnit } from "../provenance";

const OpenMeteoAirResponseSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  utc_offset_seconds: z.number().optional(),
  timezone: z.string().optional(),
  timezone_abbreviation: z.string().optional(),
  current_units: z.record(z.string(), z.string()).optional(),
  current: z
    .object({
      time: z.string(),
      pm10: z.number().nullable().optional(),
      pm2_5: z.number().nullable().optional(),
      carbon_monoxide: z.number().nullable().optional(),
      nitrogen_dioxide: z.number().nullable().optional(),
      sulphur_dioxide: z.number().nullable().optional(),
      ozone: z.number().nullable().optional(),
    })
    .optional(),
  hourly_units: z.record(z.string(), z.string()).optional(),
  hourly: z
    .object({
      time: z.array(z.string()),
      pm10: z.array(z.number().nullable()).optional(),
      pm2_5: z.array(z.number().nullable()).optional(),
      carbon_monoxide: z.array(z.number().nullable()).optional(),
      nitrogen_dioxide: z.array(z.number().nullable()).optional(),
      sulphur_dioxide: z.array(z.number().nullable()).optional(),
      ozone: z.array(z.number().nullable()).optional(),
    })
    .optional(),
});

export interface OpenMeteoAirParsed {
  timezone: string;
  currentReadings: AirReading[];
  hourlyForecast: HourlyForecastPoint[];
  metadata: {
    provider: string;
    kind: "model_forecast";
    generatedAt: string;
    timezone: string;
    spatialResolution: string;
    quality: AirQualityFlag;
    sourceUrl: string;
    attribution: string;
    limitationNote: string;
  };
}

const POLLUTANT_MAP: Array<{
  field: "pm2_5" | "pm10" | "nitrogen_dioxide" | "sulphur_dioxide" | "ozone" | "carbon_monoxide";
  code: PollutantCode;
}> = [
  { field: "pm2_5", code: "PM2.5" },
  { field: "pm10", code: "PM10" },
  { field: "nitrogen_dioxide", code: "NO2" },
  { field: "ozone", code: "O3" },
  { field: "sulphur_dioxide", code: "SO2" },
  { field: "carbon_monoxide", code: "CO" },
];

export const OPEN_METEO_SOURCE_URL = "https://open-meteo.com/en/docs/air-quality-api";
export const OPEN_METEO_ATTRIBUTION =
  "Open-Meteo Air Quality API (Copernicus CAMS atmospheric model)";
export const OPEN_METEO_RESOLUTION =
  "Modelled grid (~45 km global CAMS / ~11 km European CAMS), not a local reference station";
export const OPEN_METEO_LIMITATION =
  "Values come from an atmospheric model forecast, not an on-ground CPCB monitor or official India National AQI.";

function computeIanaOffsetSeconds(utcGuessMs: number, timezone: string): number | null {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(new Date(utcGuessMs));
    const lookup = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((p) => p.type === type)?.value);
    const y = lookup("year");
    const m = lookup("month");
    const d = lookup("day");
    const rawH = lookup("hour");
    const h = rawH === 24 ? 0 : rawH;
    const min = lookup("minute");
    const sec = lookup("second");
    if ([y, m, d, h, min, sec].some((n) => !Number.isFinite(n))) return null;
    const localAsUtcMs = Date.UTC(y, m - 1, d, h, min, sec);
    return Math.round((localAsUtcMs - utcGuessMs) / 1000);
  } catch {
    return null;
  }
}

export function parseOpenMeteoLocalAsMs(
  timeStr: string,
  timezone?: string,
  utcOffsetSeconds?: number
): number | null {
  if (!timeStr || typeof timeStr !== "string") return null;

  if (/(?:Z|[+-]\d{2}:\d{2})$/i.test(timeStr)) {
    const parsed = Date.parse(timeStr);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const match = timeStr
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] ?? "0");

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  const utcNaiveMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const check = new Date(utcNaiveMs);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  let resolvedOffset: number | null = null;
  if (
    typeof utcOffsetSeconds === "number" &&
    Number.isFinite(utcOffsetSeconds) &&
    utcOffsetSeconds >= -43200 &&
    utcOffsetSeconds <= 50400
  ) {
    resolvedOffset = utcOffsetSeconds;
  } else if (timezone) {
    resolvedOffset = computeIanaOffsetSeconds(utcNaiveMs, timezone);
  }

  if (resolvedOffset === null) {
    return null;
  }

  return utcNaiveMs - resolvedOffset * 1000;
}

export function parseOpenMeteoAirPayload(
  rawPayload: unknown,
  locationLabel: string,
  retrievedAt: string,
  nowMs = Date.now()
): OpenMeteoAirParsed {
  const parsed = OpenMeteoAirResponseSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new Error("Open-Meteo air-quality payload failed validation");
  }

  const data = parsed.data;
  const timezone = data.timezone ?? "Asia/Kolkata";
  const currentTime = data.current?.time;
  const currentMs = currentTime
    ? parseOpenMeteoLocalAsMs(currentTime, data.timezone, data.utc_offset_seconds)
    : null;
  const isCurrentStale =
    currentMs === null ? true : (nowMs - currentMs) / (1000 * 60 * 60) > FORECAST_STALE_HOURS;

  const currentReadings: AirReading[] = [];
  if (data.current) {
    for (const item of POLLUTANT_MAP) {
      const value = data.current[item.field];
      if (typeof value !== "number" || !Number.isFinite(value)) continue;
      const plausible = isPlausiblePollutantValue(item.code, value);
      const quality: AirQualityFlag = !plausible
        ? "suspect"
        : isCurrentStale
          ? "stale"
          : "valid";

      currentReadings.push({
        id: `om-current-${item.code.toLowerCase()}`,
        provider: "open-meteo-cams",
        kind: "model_forecast",
        locationLabel,
        pollutant: item.code,
        value: Math.round(value * 10) / 10,
        unit: normalizeUnit(data.current_units?.[item.field], "µg/m³"),
        forecastFor: data.current.time,
        retrievedAt,
        timezone,
        quality,
        spatialResolution: OPEN_METEO_RESOLUTION,
        sourceUrl: OPEN_METEO_SOURCE_URL,
        attribution: OPEN_METEO_ATTRIBUTION,
        limitationNote: OPEN_METEO_LIMITATION,
      });
    }
  }

  const hourlyForecast: HourlyForecastPoint[] = [];
  if (data.hourly?.time) {
    const times = data.hourly.time;
    for (let i = 0; i < times.length; i++) {
      const time = times[i];
      if (!time) continue;
      const pm25 = data.hourly.pm2_5?.[i] ?? null;
      const pm10 = data.hourly.pm10?.[i] ?? null;
      const no2 = data.hourly.nitrogen_dioxide?.[i] ?? null;
      const o3 = data.hourly.ozone?.[i] ?? null;
      const so2 = data.hourly.sulphur_dioxide?.[i] ?? null;
      const co = data.hourly.carbon_monoxide?.[i] ?? null;

      const suspect =
        (pm25 !== null && !isPlausiblePollutantValue("PM2.5", pm25)) ||
        (pm10 !== null && !isPlausiblePollutantValue("PM10", pm10));

      hourlyForecast.push({
        time,
        pm25: pm25 !== null ? Math.round(pm25 * 10) / 10 : null,
        pm10: pm10 !== null ? Math.round(pm10 * 10) / 10 : null,
        no2: no2 !== null ? Math.round(no2 * 10) / 10 : null,
        o3: o3 !== null ? Math.round(o3 * 10) / 10 : null,
        so2: so2 !== null ? Math.round(so2 * 10) / 10 : null,
        co: co !== null ? Math.round(co * 10) / 10 : null,
        quality: suspect ? "suspect" : isCurrentStale ? "stale" : "valid",
      });
    }
  }

  const overallQuality: AirQualityFlag =
    currentReadings.length === 0 && hourlyForecast.length === 0
      ? "unknown"
      : isCurrentStale || isTimestampStale(retrievedAt, FORECAST_STALE_HOURS, nowMs)
        ? "stale"
        : "valid";

  return {
    timezone,
    currentReadings,
    hourlyForecast,
    metadata: {
      provider: "open-meteo-cams",
      kind: "model_forecast",
      generatedAt: data.current?.time ?? hourlyForecast[0]?.time ?? retrievedAt,
      timezone,
      spatialResolution: OPEN_METEO_RESOLUTION,
      quality: overallQuality,
      sourceUrl: OPEN_METEO_SOURCE_URL,
      attribution: OPEN_METEO_ATTRIBUTION,
      limitationNote: OPEN_METEO_LIMITATION,
    },
  };
}

export async function fetchOpenMeteoAirQuality(params: {
  latitude: number;
  longitude: number;
  locationLabel: string;
}): Promise<OpenMeteoAirParsed> {
  const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  url.searchParams.set("latitude", String(params.latitude));
  url.searchParams.set("longitude", String(params.longitude));
  url.searchParams.set(
    "hourly",
    "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone"
  );
  url.searchParams.set(
    "current",
    "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone"
  );
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "2");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Open-Meteo Air Quality returned HTTP ${response.status}`);
    }
    const raw = await response.json();
    return parseOpenMeteoAirPayload(raw, params.locationLabel, new Date().toISOString());
  } finally {
    clearTimeout(timeout);
  }
}
