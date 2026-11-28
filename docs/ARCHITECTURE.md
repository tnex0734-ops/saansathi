# Technical Architecture

## 1. Recommended stack
- Next.js App Router + React + TypeScript (strict mode).
- Tailwind CSS for tokens/layout; use accessible primitives (e.g. shadcn/ui) selectively rather than styling every component as a generic card.
- `lucide-react` for consistent icons.
- Zod for request/response validation.
- `@google/genai` for Gemini server-side requests.
- Recharts or another lightweight accessible chart library for pollutant trends.
- Vitest/Jest + React Testing Library as appropriate for the generated project.
- PWA manifest/service worker only after the core app is stable.

Ask Antigravity to use compatible current stable releases, pin them in the lockfile, and verify official package docs at implementation time. Do not invent package versions.

## 2. High-level flow

```text
User / Family Profile
        |
        v
Next.js UI  <---- local-first profile + action log
        |
        +---- /api/geocode ---- Open-Meteo Geocoding
        |
        +---- /api/air-quality ---- Provider Adapter
        |                         |-- Open-Meteo/CAMS forecast
        |                         |-- Optional OGD/CPCB station pollutant feed
        |                         |-- Normalise provenance + freshness
        |
        +---- Deterministic Safety & Recommendation Engine
        |                         |-- Official AQI/advisory checks
        |                         |-- Forecast trend logic
        |                         |-- Allowed recommendation IDs
        |
        +---- /api/assistant ---- Gemini structured response
                                  |-- minimal household context
                                  |-- curated recommendations only
                                  |-- Zod validation + allow-list
                                  |-- deterministic fallback
```

## 3. Suggested project layout

```text
src/
  app/
    (app)/page.tsx
    (app)/ask/page.tsx
    (app)/home-air/page.tsx
    (app)/impact/page.tsx
    (app)/community/page.tsx
    (app)/settings/page.tsx
    api/geocode/route.ts
    api/air-quality/route.ts
    api/assistant/route.ts
  components/
    app-shell/
    dashboard/
    air-quality/
    action-plan/
    assistant/
    indoor-air/
    impact/
    community/
    settings/
    ui/
  lib/
    air-quality/providers/
    air-quality/normalise.ts
    air-quality/provenance.ts
    recommendations/library.ts
    recommendations/rules.ts
    recommendations/impact.ts
    ai/gemini.ts
    ai/schemas.ts
    ai/prompts.ts
    storage/local-store.ts
    validation/
    utils/
  hooks/
  types/
  test/
public/
  brand/
  icons/
```

The final structure may differ if the repository already contains a coherent architecture; keep the same boundaries.

## 4. Data provider contract

```ts
export type AirDataKind =
  | "official_aqi"
  | "station_observation"
  | "model_forecast"
  | "demo_fixture";

export interface AirReading {
  id: string;
  provider: string;
  kind: AirDataKind;
  locationLabel: string;
  stationName?: string;
  pollutant: "PM2.5" | "PM10" | "NO2" | "SO2" | "O3" | "CO";
  value: number;
  unit: string;
  observedAt?: string;
  forecastFor?: string;
  retrievedAt: string;
  timezone: string;
  quality: "valid" | "suspect" | "stale" | "unknown";
  spatialResolution?: string;
  sourceUrl: string;
  attribution: string;
}
```

Keep official AQI as a distinct typed object with source/methodology, not a generic pollutant measurement.

## 5. API routes
- `GET /api/geocode?q=`: validates query, calls Open-Meteo geocoding, returns candidate cities and coordinates. Do not expose extra personal info.
- `GET /api/air-quality?lat=&lon=&label=`: validates coordinates, fetches forecast and optional configured OGD data, normalises readings, caches appropriately, returns provider status and source metadata.
- `POST /api/assistant`: accepts bounded question + minimal context + allowed recommendation IDs; invokes Gemini server-side; validates structured response; verifies all IDs; falls back safely.

Set timeouts, retries only when sensible, rate limiting, response size limits, and safe error messages. Do not expose raw keys or provider stack traces.

## 6. Client storage
Use localStorage or IndexedDB for MVP:
- household preferences;
- completed action log;
- selected location label/coordinate (offer clear/reset control);
- language preference.

Do not store names, exact home addresses, free-text diagnoses, or unnecessary sensitive data. Document the local-first behaviour. If a future cloud backend is added, require a separate privacy/security review and explicit consent.

## 7. Caching and resilience
- Cache geocoding results briefly.
- Cache forecast payloads according to provider update cadence and terms; do not poll every minute.
- Cache OGD station results with a reasonable hourly cadence; show `last_update` from the record separately from app retrieval time.
- When the provider is down, preserve last-known values with stale labels; do not update timestamps to make stale data look fresh.
- Use rule-based plans if Gemini is unavailable.

## 8. Security
- Server-side keys only; `.env.local` ignored.
- Validate all route inputs with Zod and reject invalid coordinates/oversized prompts.
- Never render untrusted AI HTML; render plain text/structured fields.
- Prevent prompt injection by treating user text and provider payloads as data, not instructions.
- Rate limit Gemini route and constrain output tokens.
- Add safe error boundaries and no PII in logs.
