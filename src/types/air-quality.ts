export type AirDataKind =
  | "official_aqi"
  | "station_observation"
  | "model_forecast"
  | "demo_fixture";

export type AirQualityFlag = "valid" | "suspect" | "stale" | "unknown";

export type PollutantCode = "PM2.5" | "PM10" | "NO2" | "SO2" | "O3" | "CO";

export type IndiaAqiBand =
  | "Good"
  | "Satisfactory"
  | "Moderate"
  | "Poor"
  | "Very Poor"
  | "Severe";

export type AdvisorySeverity = "none" | "moderate" | "poor" | "very_poor" | "severe";

export interface AirReading {
  id: string;
  provider: string;
  kind: AirDataKind;
  locationLabel: string;
  stationName?: string;
  pollutant: PollutantCode;
  value: number;
  unit: string;
  minValue?: number;
  maxValue?: number;
  observedAt?: string;
  forecastFor?: string;
  retrievedAt: string;
  timezone: string;
  quality: AirQualityFlag;
  spatialResolution?: string;
  sourceUrl: string;
  attribution: string;
  limitationNote?: string;
}

export interface OfficialAqiRecord {
  kind: "official_aqi" | "demo_fixture";
  status: "available" | "unavailable";
  scale: "india_national_aqi";
  aqiValue?: number;
  band?: IndiaAqiBand;
  prominentPollutant?: string;
  advisoryLevel: AdvisorySeverity;
  advisorySummary: string;
  stationOrAuthority?: string;
  observedAt?: string;
  retrievedAt: string;
  timezone: string;
  quality: AirQualityFlag;
  isDemo: boolean;
  reasonUnavailable?: string;
  sourceUrl: string;
  attribution: string;
}

export interface HourlyForecastPoint {
  time: string;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  so2: number | null;
  co: number | null;
  quality: AirQualityFlag;
}

export interface ProviderDiagnostic {
  provider: string;
  status: "ok" | "stale" | "unavailable" | "not_configured" | "error" | "demo";
  message: string;
  retrievedAt: string;
  sourceUrl: string;
}

export type DemoScenarioId =
  | "live"
  | "demo_severe_delhi"
  | "demo_moderate_haze"
  | "demo_stale_outage";

export interface AirContextBundle {
  locationLabel: string;
  latitude: number;
  longitude: number;
  timezone: string;
  retrievedAt: string;
  isDemo: boolean;
  demoScenarioId?: Exclude<DemoScenarioId, "live">;
  demoLabel?: string;
  officialAqi: OfficialAqiRecord;
  stationObservations: AirReading[];
  modelCurrentReadings: AirReading[];
  hourlyForecast: HourlyForecastPoint[];
  forecastMetadata: {
    provider: string;
    kind: "model_forecast" | "demo_fixture";
    generatedAt: string;
    timezone: string;
    spatialResolution: string;
    quality: AirQualityFlag;
    sourceUrl: string;
    attribution: string;
    limitationNote: string;
  } | null;
  diagnostics: ProviderDiagnostic[];
}

export interface GeocodedLocation {
  id: string;
  name: string;
  label: string;
  admin1?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  postcodes?: string[];
  source: "open_meteo_geocoding" | "preset" | "browser_geolocation" | "demo";
}
