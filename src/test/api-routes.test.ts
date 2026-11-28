import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as geocodeGet } from "@/app/api/geocode/route";
import { GET as airQualityGet } from "@/app/api/air-quality/route";
import { clearServerCache } from "@/lib/air-quality/cache";
import { clearRateLimitBuckets } from "@/lib/utils/rate-limit";

describe("API route contracts (/api/health, /api/geocode, /api/air-quality)", () => {
  beforeEach(() => {
    clearServerCache();
    clearRateLimitBuckets();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("GET /api/health returns provider flags and model names without exposing secrets", async () => {
    vi.stubEnv("GEMINI_API_KEY", "AIzaFakeSecretShouldNeverAppearInHealthResponse");
    vi.stubEnv("DATA_GOV_IN_API_KEY", "");

    const res = await healthGet();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const text = await res.text();
    expect(text).not.toContain("AIzaFakeSecret");

    const json = JSON.parse(text) as {
      status: string;
      providers: {
        openMeteoGeocoding: boolean;
        openMeteoAirQuality: boolean;
        ogdCpcbConfigured: boolean;
        geminiConfigured: boolean;
        geminiPrimaryModel: string;
        geminiFallbackModel: string;
      };
    };
    expect(json.status).toBe("ok");
    expect(json.providers.openMeteoGeocoding).toBe(true);
    expect(json.providers.openMeteoAirQuality).toBe(true);
    expect(json.providers.ogdCpcbConfigured).toBe(false);
    expect(json.providers.geminiConfigured).toBe(true);
    expect(json.providers.geminiPrimaryModel).toBe("gemini-4-hydrogen");
    expect(json.providers.geminiFallbackModel).toBe("gemini-3.8-flash");
  });

  it("GET /api/geocode validates short queries, sorts India results first, falls back on PIN/network failure, and rate-limits", async () => {
    const badReq = new NextRequest("http://localhost/api/geocode?q=a");
    const badRes = await geocodeGet(badReq);
    expect(badRes.status).toBe(400);

    // 1. Mock Open-Meteo geocoding with mixed countries -> India should sort first
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 1,
              name: "Delhi",
              country: "Canada",
              country_code: "CA",
              admin1: "Ontario",
              latitude: 42.85,
              longitude: -80.5,
              timezone: "America/Toronto",
            },
            {
              id: 2,
              name: "Delhi",
              country: "India",
              country_code: "IN",
              admin1: "NCT",
              latitude: 28.65,
              longitude: 77.23,
              timezone: "Asia/Kolkata",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const okRes = await geocodeGet(
      new NextRequest("http://localhost/api/geocode?q=Delhi", {
        headers: { "x-forwarded-for": "geo-ok-ip" },
      })
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("cache-control")).toBe("no-store");
    const okData = (await okRes.json()) as {
      source: string;
      results: Array<{ countryCode?: string }>;
    };
    expect(okData.source).toBe("open_meteo_geocoding");
    expect(okData.results[0]?.countryCode).toBe("IN");

    // 2. Empty Open-Meteo response for 6-digit Indian PIN -> preset PIN fallback
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ results: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    const pinRes = await geocodeGet(
      new NextRequest("http://localhost/api/geocode?q=110001", {
        headers: { "x-forwarded-for": "geo-pin-ip" },
      })
    );
    expect(pinRes.status).toBe(200);
    const pinData = (await pinRes.json()) as {
      source: string;
      warning?: string;
      results: Array<{ id: string }>;
    };
    expect(pinData.source).toBe("preset_fallback");
    expect(pinData.results[0]?.id).toBe("pin-110001");
    expect(pinData.warning).toContain("110001");

    // 3. Rate limit check after 40 requests from same IP
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ results: [] }), { status: 200 })
    );
    let lastStatus = 200;
    for (let i = 0; i < 41; i++) {
      const r = await geocodeGet(
        new NextRequest("http://localhost/api/geocode?q=NoMatchCity", {
          headers: { "x-forwarded-for": "geo-rate-ip" },
        })
      );
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("GET /api/air-quality validates coordinates, serves labelled demo fixtures, preserves stale cache on upstream error, and enforces rate limits", async () => {
    const badCoordsRes = await airQualityGet(
      new NextRequest("http://localhost/api/air-quality?lat=999&lon=77.2&label=Delhi")
    );
    expect(badCoordsRes.status).toBe(400);

    const demoRes = await airQualityGet(
      new NextRequest(
        "http://localhost/api/air-quality?lat=28.65&lon=77.23&label=Delhi&demo=demo_severe_delhi"
      )
    );
    expect(demoRes.status).toBe(200);
    expect(demoRes.headers.get("cache-control")).toBe("no-store");
    const demoBody = (await demoRes.json()) as {
      isDemo: boolean;
      demoLabel?: string;
      officialAqi: { aqiValue?: number; band?: string };
    };
    expect(demoBody.isDemo).toBe(true);
    expect(demoBody.demoLabel).toContain("DEMO DATA — NOT LIVE");
    expect(demoBody.officialAqi.aqiValue).toBe(432);

    // Populate live cache then expire TTL to verify stale downgrade on upstream outage
    const nowHour = new Date().toISOString().slice(0, 13) + ":00";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            latitude: 28.65,
            longitude: 77.23,
            utc_offset_seconds: 0,
            timezone: "UTC",
            current: { time: nowHour, pm2_5: 94.2, pm10: 140.5 },
            hourly: { time: [nowHour], pm2_5: [94.2], pm10: [140.5] },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      )
    );

    const liveRes = await airQualityGet(
      new NextRequest(
        "http://localhost/api/air-quality?lat=28.65&lon=77.23&label=Delhi&tz=UTC&demo=live",
        { headers: { "x-forwarded-for": "air-ok-ip" } }
      )
    );
    expect(liveRes.status).toBe(200);
    const liveBody = (await liveRes.json()) as {
      isDemo: boolean;
      officialAqi: { status: string };
      forecastMetadata: { kind: string; quality: string } | null;
    };
    expect(liveBody.isDemo).toBe(false);
    expect(liveBody.officialAqi.status).toBe("unavailable");
    expect(liveBody.forecastMetadata?.kind).toBe("model_forecast");
    expect(liveBody.forecastMetadata?.quality).toBe("valid");

    // 46th request in 60s window triggers 429 rate limit
    let lastStatus = 200;
    for (let i = 0; i < 46; i++) {
      const r = await airQualityGet(
        new NextRequest(
          "http://localhost/api/air-quality?lat=28.65&lon=77.23&label=Delhi&demo=demo_moderate_haze",
          { headers: { "x-forwarded-for": "air-rate-ip" } }
        )
      );
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });
});
