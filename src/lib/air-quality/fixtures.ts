import type { AirContextBundle, DemoScenarioId, HourlyForecastPoint } from "@/types/air-quality";

function buildDemoHourlySeries(
  baseDateIso: string,
  pattern: "severe" | "moderate"
): HourlyForecastPoint[] {
  const day = baseDateIso.slice(0, 10);
  const severeCurve = [
    285, 292, 298, 290, 276, 265, 272, 295, 312, 278, 224, 188,
    162, 148, 142, 150, 174, 212, 256, 288, 310, 318, 305, 294,
  ];
  const moderateCurve = [
    84, 88, 92, 90, 86, 82, 85, 94, 98, 86, 68, 54,
    46, 42, 44, 48, 58, 72, 89, 102, 108, 104, 96, 90,
  ];
  const values = pattern === "severe" ? severeCurve : moderateCurve;

  return values.map((pm25, hour) => {
    const hh = String(hour).padStart(2, "0");
    return {
      time: `${day}T${hh}:00`,
      pm25,
      pm10: Math.round(pm25 * 1.55),
      no2: pattern === "severe" ? 86 : 42,
      o3: hour >= 12 && hour <= 16 ? 78 : 24,
      so2: pattern === "severe" ? 28 : 14,
      co: pattern === "severe" ? 1850 : 720,
      quality: "valid",
    };
  });
}

export function buildDemoAirContext(params: {
  scenarioId: Exclude<DemoScenarioId, "live">;
  locationLabel?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  now?: Date;
}): AirContextBundle {
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();
  const locationLabel = params.locationLabel || "Delhi, NCT of Delhi, India";
  const latitude = params.latitude ?? 28.65195;
  const longitude = params.longitude ?? 77.23149;
  const timezone = params.timezone ?? "Asia/Kolkata";

  if (params.scenarioId === "demo_severe_delhi") {
    const hourly = buildDemoHourlySeries(nowIso, "severe");
    const observedAt = new Date(now.getTime() - 35 * 60 * 1000).toISOString();

    return {
      locationLabel,
      latitude,
      longitude,
      timezone,
      retrievedAt: nowIso,
      isDemo: true,
      demoScenarioId: "demo_severe_delhi",
      demoLabel: "DEMO DATA — NOT LIVE (Simulated Winter Smog Severe Episode)",
      officialAqi: {
        kind: "demo_fixture",
        status: "available",
        scale: "india_national_aqi",
        aqiValue: 432,
        band: "Severe",
        prominentPollutant: "PM2.5",
        advisoryLevel: "severe",
        advisorySummary:
          "DEMO FIXTURE: Simulates an official CPCB Severe advisory (401–500). Strenuous outdoor exercise, school outdoor sports, and active outdoor commuting are restricted.",
        stationOrAuthority: "Demo Official Bulletin Simulation (CPCB Band Reference)",
        observedAt,
        retrievedAt: nowIso,
        timezone,
        quality: "valid",
        isDemo: true,
        sourceUrl: "https://cpcbccr.com/ccr_docs/About_AQI.pdf",
        attribution: "Demo Fixture (simulated Severe CPCB advisory)",
      },
      stationObservations: [
        {
          id: "demo-station-pm25",
          provider: "demo-fixture",
          kind: "demo_fixture",
          locationLabel,
          stationName: "Demo Monitoring Station (Simulated ITO/Central)",
          pollutant: "PM2.5",
          value: 268,
          unit: "µg/m³",
          minValue: 175,
          maxValue: 342,
          observedAt,
          retrievedAt: nowIso,
          timezone,
          quality: "valid",
          spatialResolution: "Simulated single-point demonstration fixture",
          sourceUrl: "https://data.gov.in/resource/real-time-air-quality-index-various-locations",
          attribution: "DEMO DATA — NOT LIVE",
          limitationNote: "Simulated station pollutant fixture for severe smog safety testing.",
        },
        {
          id: "demo-station-pm10",
          provider: "demo-fixture",
          kind: "demo_fixture",
          locationLabel,
          stationName: "Demo Monitoring Station (Simulated ITO/Central)",
          pollutant: "PM10",
          value: 415,
          unit: "µg/m³",
          minValue: 280,
          maxValue: 495,
          observedAt,
          retrievedAt: nowIso,
          timezone,
          quality: "valid",
          spatialResolution: "Simulated single-point demonstration fixture",
          sourceUrl: "https://data.gov.in/resource/real-time-air-quality-index-various-locations",
          attribution: "DEMO DATA — NOT LIVE",
          limitationNote: "Simulated station pollutant fixture for severe smog safety testing.",
        },
      ],
      modelCurrentReadings: [
        {
          id: "demo-model-pm25",
          provider: "demo-fixture",
          kind: "demo_fixture",
          locationLabel,
          pollutant: "PM2.5",
          value: 245,
          unit: "µg/m³",
          forecastFor: nowIso.slice(0, 13) + ":00",
          retrievedAt: nowIso,
          timezone,
          quality: "valid",
          spatialResolution: "Simulated modelled curve (~45 km demo grid)",
          sourceUrl: "https://open-meteo.com/en/docs/air-quality-api",
          attribution: "DEMO DATA — NOT LIVE",
          limitationNote: "Simulated severe winter inversion profile for demonstration.",
        },
      ],
      hourlyForecast: hourly,
      forecastMetadata: {
        provider: "demo-fixture",
        kind: "demo_fixture",
        generatedAt: nowIso,
        timezone,
        spatialResolution: "Simulated hourly profile (DEMO DATA — NOT LIVE)",
        quality: "valid",
        sourceUrl: "https://open-meteo.com/en/docs/air-quality-api",
        attribution: "DEMO DATA — NOT LIVE",
        limitationNote: "Simulated forecast curve; switch to Live mode in Settings for real Open-Meteo data.",
      },
      diagnostics: [
        {
          provider: "demo-fixture",
          status: "demo",
          message:
            "DEMO DATA — NOT LIVE: Severe winter smog scenario active to demonstrate deterministic outdoor-activity safety gates.",
          retrievedAt: nowIso,
          sourceUrl: "https://cpcbccr.com/ccr_docs/About_AQI.pdf",
        },
      ],
    };
  }

  if (params.scenarioId === "demo_moderate_haze") {
    const hourly = buildDemoHourlySeries(nowIso, "moderate");
    return {
      locationLabel,
      latitude,
      longitude,
      timezone,
      retrievedAt: nowIso,
      isDemo: true,
      demoScenarioId: "demo_moderate_haze",
      demoLabel: "DEMO DATA — NOT LIVE (Simulated Modelled-Only Haze)",
      officialAqi: {
        kind: "demo_fixture",
        status: "unavailable",
        scale: "india_national_aqi",
        advisoryLevel: "none",
        advisorySummary:
          "Verified official CPCB AQI is unavailable in this demo scenario. Only modelled trend context is shown.",
        retrievedAt: nowIso,
        timezone,
        quality: "unknown",
        isDemo: true,
        reasonUnavailable: "Simulated absence of official AQI feed (never substituted with model numbers).",
        sourceUrl: "https://cpcbccr.com/ccr_docs/About_AQI.pdf",
        attribution: "DEMO DATA — NOT LIVE",
      },
      stationObservations: [],
      modelCurrentReadings: [
        {
          id: "demo-mod-pm25",
          provider: "demo-fixture",
          kind: "demo_fixture",
          locationLabel,
          pollutant: "PM2.5",
          value: 78,
          unit: "µg/m³",
          forecastFor: nowIso.slice(0, 13) + ":00",
          retrievedAt: nowIso,
          timezone,
          quality: "valid",
          spatialResolution: "Simulated ~45 km model forecast grid",
          sourceUrl: "https://open-meteo.com/en/docs/air-quality-api",
          attribution: "DEMO DATA — NOT LIVE",
          limitationNote: "Modelled demo values; cannot certify outdoor air as safe.",
        },
      ],
      hourlyForecast: hourly,
      forecastMetadata: {
        provider: "demo-fixture",
        kind: "demo_fixture",
        generatedAt: nowIso,
        timezone,
        spatialResolution: "Simulated modelled forecast (~45 km demo grid)",
        quality: "valid",
        sourceUrl: "https://open-meteo.com/en/docs/air-quality-api",
        attribution: "DEMO DATA — NOT LIVE",
        limitationNote: "Demonstrates modelled-only trend planning without official CPCB AQI.",
      },
      diagnostics: [
        {
          provider: "demo-fixture",
          status: "demo",
          message: "DEMO DATA — NOT LIVE: Modelled haze scenario active.",
          retrievedAt: nowIso,
          sourceUrl: "https://open-meteo.com/en/docs/air-quality-api",
        },
      ],
    };
  }

  // demo_stale_outage
  const staleTime = new Date(now.getTime() - 14 * 60 * 60 * 1000).toISOString();
  return {
    locationLabel,
    latitude,
    longitude,
    timezone,
    retrievedAt: nowIso,
    isDemo: true,
    demoScenarioId: "demo_stale_outage",
    demoLabel: "DEMO DATA — NOT LIVE (Simulated Stale Station & Outage State)",
    officialAqi: {
      kind: "demo_fixture",
      status: "unavailable",
      scale: "india_national_aqi",
      advisoryLevel: "none",
      advisorySummary:
        "Official CPCB AQI is unavailable and the last station observation is 14 hours old (stale).",
      retrievedAt: nowIso,
      timezone,
      quality: "stale",
      isDemo: true,
      reasonUnavailable: "Upstream feeds simulated as stale/unavailable.",
      sourceUrl: "https://cpcbccr.com/ccr_docs/About_AQI.pdf",
      attribution: "DEMO DATA — NOT LIVE",
    },
    stationObservations: [
      {
        id: "demo-stale-station-pm25",
        provider: "demo-fixture",
        kind: "demo_fixture",
        locationLabel,
        stationName: "Demo Station (Last Reading 14h Old)",
        pollutant: "PM2.5",
        value: 142,
        unit: "µg/m³",
        observedAt: staleTime,
        retrievedAt: nowIso,
        timezone,
        quality: "stale",
        spatialResolution: "Simulated stale station reading",
        sourceUrl: "https://data.gov.in/resource/real-time-air-quality-index-various-locations",
        attribution: "DEMO DATA — NOT LIVE",
        limitationNote: "Reading is >3 hours old (14h) and must not be treated as current.",
      },
    ],
    modelCurrentReadings: [],
    hourlyForecast: [],
    forecastMetadata: null,
    diagnostics: [
      {
        provider: "demo-fixture",
        status: "stale",
        message: "DEMO DATA — NOT LIVE: Simulates stale station data (14h old) and forecast outage.",
        retrievedAt: nowIso,
        sourceUrl: "https://open-meteo.com/en/docs/air-quality-api",
      },
    ],
  };
}
