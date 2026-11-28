import type {
  AirContextBundle,
  DemoScenarioId,
  ProviderDiagnostic,
} from "@/types/air-quality";
import { getFreshCache, getStaleCache, setCache } from "./cache";
import { buildDemoAirContext } from "./fixtures";
import {
  fetchOgdStationObservations,
  OGD_SOURCE_URL,
} from "./providers/ogd-cpcb";
import {
  fetchOpenMeteoAirQuality,
  OPEN_METEO_SOURCE_URL,
  type OpenMeteoAirParsed,
} from "./providers/open-meteo-aq";

const AIR_CACHE_TTL_MS = 30 * 60 * 1000;

export interface AirContextRequest {
  latitude: number;
  longitude: number;
  locationLabel: string;
  timezone?: string;
  demoScenario?: DemoScenarioId;
}

export async function getAirContextBundle(
  req: AirContextRequest
): Promise<AirContextBundle> {
  if (req.demoScenario && req.demoScenario !== "live") {
    return buildDemoAirContext({
      scenarioId: req.demoScenario,
      locationLabel: req.locationLabel,
      latitude: req.latitude,
      longitude: req.longitude,
      timezone: req.timezone,
    });
  }

  const nowIso = new Date().toISOString();
  const cacheKey = `air:${req.latitude.toFixed(2)}:${req.longitude.toFixed(2)}:${req.locationLabel.toLowerCase()}`;
  const freshBundle = getFreshCache<AirContextBundle>(cacheKey);
  if (freshBundle) {
    return freshBundle;
  }

  const diagnostics: ProviderDiagnostic[] = [];

  const [omResult, ogdResult] = await Promise.allSettled([
    fetchOpenMeteoAirQuality({
      latitude: req.latitude,
      longitude: req.longitude,
      locationLabel: req.locationLabel,
    }),
    fetchOgdStationObservations({
      locationLabel: req.locationLabel,
    }),
  ]);

  let parsedForecast: OpenMeteoAirParsed | null = null;
  if (omResult.status === "fulfilled") {
    parsedForecast = omResult.value;
    diagnostics.push({
      provider: "open-meteo-cams",
      status: parsedForecast.metadata.quality === "stale" ? "stale" : "ok",
      message:
        parsedForecast.metadata.quality === "stale"
          ? "Open-Meteo forecast loaded, but timestamp exceeds 6-hour policy threshold."
          : "Open-Meteo CAMS modelled forecast loaded.",
      retrievedAt: nowIso,
      sourceUrl: OPEN_METEO_SOURCE_URL,
    });
  } else {
    const staleEntry = getStaleCache<AirContextBundle>(cacheKey);
    const staleMeta = staleEntry?.value.forecastMetadata;
    if (staleEntry && staleMeta) {
      const staleForecast = staleEntry.value;
      diagnostics.push({
        provider: "open-meteo-cams",
        status: "stale",
        message:
          "Live Open-Meteo forecast request failed; displaying previously cached forecast marked stale with original timestamp.",
        retrievedAt: nowIso,
        sourceUrl: OPEN_METEO_SOURCE_URL,
      });

      return {
        ...staleForecast,
        retrievedAt: nowIso,
        modelCurrentReadings: staleForecast.modelCurrentReadings.map((r) => ({
          ...r,
          quality: "stale",
        })),
        hourlyForecast: staleForecast.hourlyForecast.map((h) => ({
          ...h,
          quality: "stale",
        })),
        forecastMetadata: {
          ...staleMeta,
          quality: "stale",
        },
        diagnostics,
      };
    }

    diagnostics.push({
      provider: "open-meteo-cams",
      status: "error",
      message:
        "Live Open-Meteo air-quality forecast is currently unreachable. Showing conservative guidance without fabricated numbers.",
      retrievedAt: nowIso,
      sourceUrl: OPEN_METEO_SOURCE_URL,
    });
  }

  let stationObservations = [] as AirContextBundle["stationObservations"];
  if (ogdResult.status === "fulfilled") {
    stationObservations = ogdResult.value.observations;
    diagnostics.push(ogdResult.value.diagnostic);
  } else {
    diagnostics.push({
      provider: "data-gov-in-cpcb",
      status: "error",
      message: "Optional OGD/CPCB station request failed.",
      retrievedAt: nowIso,
      sourceUrl: OGD_SOURCE_URL,
    });
  }

  const resolvedTimezone = parsedForecast?.timezone ?? req.timezone ?? "Asia/Kolkata";

  const bundle: AirContextBundle = {
    locationLabel: req.locationLabel,
    latitude: req.latitude,
    longitude: req.longitude,
    timezone: resolvedTimezone,
    retrievedAt: nowIso,
    isDemo: false,
    officialAqi: {
      kind: "official_aqi",
      status: "unavailable",
      scale: "india_national_aqi",
      advisoryLevel: "none",
      advisorySummary:
        "Verified composite official CPCB AQI is not supplied by Open-Meteo or pollutant-specific OGD station records. Check your local CPCB / SPCB bulletin before outdoor sports.",
      retrievedAt: nowIso,
      timezone: resolvedTimezone,
      quality: "unknown",
      isDemo: false,
      reasonUnavailable:
        "No composite official CPCB AQI feed connected; Saansathi never substitutes US AQI, European AQI, or raw PM2.5 for official India AQI.",
      sourceUrl: "https://cpcbccr.com/ccr_docs/About_AQI.pdf",
      attribution: "CPCB National AQI Reference (not live-connected)",
    },
    stationObservations,
    modelCurrentReadings: parsedForecast?.currentReadings ?? [],
    hourlyForecast: parsedForecast?.hourlyForecast ?? [],
    forecastMetadata: parsedForecast?.metadata ?? null,
    diagnostics,
  };

  if (parsedForecast) {
    setCache(cacheKey, bundle, AIR_CACHE_TTL_MS);
  }

  return bundle;
}
