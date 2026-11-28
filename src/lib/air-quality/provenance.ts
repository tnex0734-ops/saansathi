import type {
  AdvisorySeverity,
  AirDataKind,
  AirQualityFlag,
  IndiaAqiBand,
  PollutantCode,
} from "@/types/air-quality";

/**
 * Maps a verified official India National AQI numeric value to its CPCB band.
 * Must ONLY be called with an official or verified India National AQI value,
 * never with US AQI, European AQI, or raw pollutant concentration values.
 */
export function getIndiaAqiBand(aqi: number): IndiaAqiBand {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Satisfactory";
  if (aqi <= 200) return "Moderate";
  if (aqi <= 300) return "Poor";
  if (aqi <= 400) return "Very Poor";
  return "Severe";
}

export function getIndiaAqiAdvisorySeverity(aqi: number): AdvisorySeverity {
  if (aqi <= 100) return "none";
  if (aqi <= 200) return "moderate";
  if (aqi <= 300) return "poor";
  if (aqi <= 400) return "very_poor";
  return "severe";
}

export function isPlausiblePollutantValue(pollutant: PollutantCode, value: number): boolean {
  if (!Number.isFinite(value) || value < 0) return false;
  switch (pollutant) {
    case "PM2.5":
      return value <= 2000;
    case "PM10":
      return value <= 3000;
    case "NO2":
    case "SO2":
    case "O3":
      return value <= 2000;
    case "CO":
      return value <= 50000;
    default:
      return true;
  }
}

export function normalizeUnit(unit: string | undefined, fallback = "µg/m³"): string {
  if (!unit) return fallback;
  const trimmed = unit.trim();
  if (!trimmed || trimmed === "NA") return fallback;
  if (trimmed.toLowerCase() === "ug/m3" || trimmed === "μg/m³") return "µg/m³";
  return trimmed;
}

export function getKindMetadata(kind: AirDataKind, quality: AirQualityFlag) {
  const base = (() => {
    switch (kind) {
      case "official_aqi":
        return {
          label: "Official AQI",
          shortDesc: "Verified India National AQI / authority advisory",
        };
      case "station_observation":
        return {
          label: "Station observation",
          shortDesc: "Monitor pollutant telemetry (not a composite AQI)",
        };
      case "model_forecast":
        return {
          label: "Modelled forecast",
          shortDesc: "Grid model estimate (Open-Meteo / CAMS), not a local monitor",
        };
      case "demo_fixture":
        return {
          label: "Demo fixture",
          shortDesc: "Simulated demonstration data — not live readings",
        };
    }
  })();

  const qualityLabel = (() => {
    switch (quality) {
      case "valid":
        return "Current";
      case "stale":
        return "Stale";
      case "suspect":
        return "Suspect value";
      case "unknown":
        return "Freshness unknown";
    }
  })();

  return {
    ...base,
    qualityLabel,
  };
}
