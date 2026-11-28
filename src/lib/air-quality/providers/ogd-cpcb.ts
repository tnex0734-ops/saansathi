import { z } from "zod";
import type { AirQualityFlag, AirReading, PollutantCode, ProviderDiagnostic } from "@/types/air-quality";
import { STATION_STALE_HOURS } from "@/lib/utils/format";
import { fetchJsonWithTimeout } from "../fetch-json";
import { isPlausiblePollutantValue, normalizeUnit } from "../provenance";

export const OGD_SOURCE_URL =
  "https://data.gov.in/resource/real-time-air-quality-index-various-locations";
export const OGD_ATTRIBUTION =
  "India Open Government Data (data.gov.in) / CPCB pollutant telemetry";
export const OGD_LIMITATION =
  "Raw pollutant-specific field-instrument reading without human validation; NOT a composite official CPCB AQI.";

const OgdRecordSchema = z.object({
  country: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  station: z.string().optional().nullable(),
  last_update: z.string().optional().nullable(),
  pollutant_id: z.string().optional().nullable(),
  pollutant_min: z.union([z.number(), z.string(), z.null()]).optional(),
  pollutant_max: z.union([z.number(), z.string(), z.null()]).optional(),
  pollutant_avg: z.union([z.number(), z.string(), z.null()]).optional(),
  pollutant_unit: z.string().optional().nullable(),
});

const OgdResponseSchema = z.object({
  records: z.array(OgdRecordSchema).optional(),
});

function parseNumericField(raw: number | string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toUpperCase() === "NA" || trimmed === "-") return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

function mapPollutantId(rawId: string | null | undefined): PollutantCode | null {
  if (!rawId) return null;
  const cleaned = rawId.trim().toUpperCase();
  if (cleaned === "PM2.5" || cleaned === "PM25") return "PM2.5";
  if (cleaned === "PM10") return "PM10";
  if (cleaned === "NO2") return "NO2";
  if (cleaned === "SO2") return "SO2";
  if (cleaned === "OZONE" || cleaned === "O3") return "O3";
  if (cleaned === "CO") return "CO";
  return null;
}

/**
 * Parses OGD timestamps like "26-11-2026 17:00:00" (IST) or ISO strings.
 * Rejects impossible calendar dates/times instead of passing malformed ISO values.
 */
export function parseOgdTimestamp(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toUpperCase() === "NA") return undefined;

  // Match DD-MM-YYYY HH:MM:SS (India CPCB format)
  const dmy = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (dmy) {
    const [, dd, mm, yyyy, hh, min, sec = "00"] = dmy;
    const day = Number(dd);
    const month = Number(mm);
    const year = Number(yyyy);
    const hour = Number(hh);
    const minute = Number(min);
    const second = Number(sec);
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
      return undefined;
    }
    const check = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day
    ) {
      return undefined;
    }
    return `${yyyy}-${mm}-${dd}T${hh}:${min}:${sec}+05:30`;
  }

  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString();
  }
  return undefined;
}

export function parseOgdRecords(
  rawPayload: unknown,
  targetLocationLabel: string,
  retrievedAt: string,
  nowMs = Date.now()
): AirReading[] {
  const parsed = OgdResponseSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new Error("Malformed OGD/CPCB station payload");
  }

  const records = parsed.data.records ?? [];
  const cityToken = targetLocationLabel.split(",")[0]?.trim().toLowerCase() ?? "";

  // Prefer matching city records when present; otherwise return empty to avoid claiming another city's station
  const matchingRecords = cityToken
    ? records.filter((rec) => {
        const city = rec.city?.toLowerCase() ?? "";
        const station = rec.station?.toLowerCase() ?? "";
        const state = rec.state?.toLowerCase() ?? "";
        return (
          city.includes(cityToken) ||
          station.includes(cityToken) ||
          (cityToken === "delhi" && (city.includes("delhi") || state.includes("delhi")))
        );
      })
    : records;

  const readings: AirReading[] = [];
  for (let i = 0; i < matchingRecords.length; i++) {
    const rec = matchingRecords[i];
    if (!rec) continue;
    const pollutant = mapPollutantId(rec.pollutant_id);
    const avg = parseNumericField(rec.pollutant_avg);
    if (!pollutant || avg === null) continue;

    const minValue = parseNumericField(rec.pollutant_min) ?? undefined;
    const maxValue = parseNumericField(rec.pollutant_max) ?? undefined;
    const observedAt = parseOgdTimestamp(rec.last_update);

    let quality: AirQualityFlag = "valid";
    if (!isPlausiblePollutantValue(pollutant, avg)) {
      quality = "suspect";
    } else if (!observedAt) {
      quality = "unknown";
    } else {
      const obsMs = Date.parse(observedAt);
      if (Number.isNaN(obsMs) || (nowMs - obsMs) / (1000 * 60 * 60) > STATION_STALE_HOURS) {
        quality = "stale";
      }
    }

    const stationName = [rec.station, rec.city].filter(Boolean).join(", ") || "CPCB Station";
    readings.push({
      id: `ogd-${i}-${pollutant.toLowerCase()}`,
      provider: "data-gov-in-cpcb",
      kind: "station_observation",
      locationLabel: targetLocationLabel,
      stationName,
      pollutant,
      value: Math.round(avg * 10) / 10,
      unit: normalizeUnit(rec.pollutant_unit ?? undefined, "µg/m³"),
      minValue: minValue !== undefined ? Math.round(minValue * 10) / 10 : undefined,
      maxValue: maxValue !== undefined ? Math.round(maxValue * 10) / 10 : undefined,
      observedAt,
      retrievedAt,
      timezone: "Asia/Kolkata",
      quality,
      spatialResolution: "Point station monitor (ambient neighbourhood vary by distance)",
      sourceUrl: OGD_SOURCE_URL,
      attribution: OGD_ATTRIBUTION,
      limitationNote: OGD_LIMITATION,
    });
  }

  return readings.slice(0, 12);
}

export async function fetchOgdStationObservations(params: {
  locationLabel: string;
}): Promise<{
  observations: AirReading[];
  diagnostic: ProviderDiagnostic;
}> {
  const apiKey = process.env.DATA_GOV_IN_API_KEY?.trim();
  const resourceId =
    process.env.DATA_GOV_IN_RESOURCE_ID?.trim() || "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69";
  const retrievedAt = new Date().toISOString();

  if (!apiKey) {
    return {
      observations: [],
      diagnostic: {
        provider: "data-gov-in-cpcb",
        status: "not_configured",
        message:
          "Optional DATA_GOV_IN_API_KEY is not configured on the server; station pollutant telemetry skipped.",
        retrievedAt,
        sourceUrl: OGD_SOURCE_URL,
      },
    };
  }

  const cityName = params.locationLabel.split(",")[0]?.trim() ?? "";
  const endpoint = new URL(`https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}`);
  endpoint.searchParams.set("api-key", apiKey);
  endpoint.searchParams.set("format", "json");
  endpoint.searchParams.set("limit", "100");
  if (cityName) {
    endpoint.searchParams.set("filters[city]", cityName);
  }

  try {
    const outcome = await fetchJsonWithTimeout(endpoint.toString(), 8000);
    if (!outcome.ok) {
      return {
        observations: [],
        diagnostic: {
          provider: "data-gov-in-cpcb",
          status: "error",
          message: `OGD/CPCB feed returned HTTP ${outcome.status}.`,
          retrievedAt,
          sourceUrl: OGD_SOURCE_URL,
        },
      };
    }

    const observations = parseOgdRecords(outcome.data, params.locationLabel, retrievedAt);

    if (observations.length === 0) {
      return {
        observations: [],
        diagnostic: {
          provider: "data-gov-in-cpcb",
          status: "unavailable",
          message: `No matching CPCB/OGD station pollutant records returned for ${cityName || "this location"}.`,
          retrievedAt,
          sourceUrl: OGD_SOURCE_URL,
        },
      };
    }

    const hasStale = observations.some((o) => o.quality === "stale");
    return {
      observations,
      diagnostic: {
        provider: "data-gov-in-cpcb",
        status: hasStale ? "stale" : "ok",
        message: hasStale
          ? `Loaded ${observations.length} station pollutant record(s); some readings are older than 3 hours.`
          : `Loaded ${observations.length} station pollutant record(s) (raw telemetry, not composite AQI).`,
        retrievedAt,
        sourceUrl: OGD_SOURCE_URL,
      },
    };
  } catch {
    return {
      observations: [],
      diagnostic: {
        provider: "data-gov-in-cpcb",
        status: "error",
        message: "OGD/CPCB station request timed out or failed; falling back to available forecast context.",
        retrievedAt,
        sourceUrl: OGD_SOURCE_URL,
      },
    };
  }
}
