# Live Deployment QA & Release Validation Report — Saansathi (Prompt 6)

**Audit date:** 28 November 2026  
**Audited URL:** `https://saansathi-pi.vercel.app`  
**GitHub repository:** `https://github.com/tnex0734-ops/saansathi`  
**Audit mode:** Read-only post-deployment verification (no source files edited, no redeploy or promotion executed)

---

## 1. Executive Summary & Final Verdict

**FINAL VERDICT: `CONDITIONAL GO`**

All deployed user journeys, responsive layouts (`375px` to `1440px`), real Open-Meteo air-quality & geocoding calls, deterministic safety blocks, AI prompt-injection/malformed-payload defences, outage recovery, and all five Prompt 2 P1 fixes passed cleanly against **`https://saansathi-pi.vercel.app`** with zero console or page errors.

**Why `CONDITIONAL GO` (not unconditional `GO`):**
1. **Live Gemini key absent (`BLOCKED` — Environment Configuration, not a code defect):** `GET /api/health` on `https://saansathi-pi.vercel.app` reports `"geminiConfigured": false`. Live `/api/assistant` responses therefore execute the deterministic **Quick guidance** fallback (`"source": "deterministic_fallback"`), meaning genuine live `@google/genai` network inference could not be verified on the deployed host yet.
2. **Vercel Deployment Identity & Server Logs (`BLOCKED` — Missing Vercel Auth/Integration Metadata):** Local Vercel CLI is logged out and `repos/tnex0734-ops/saansathi/deployments` returned `[]`, preventing direct verification of whether `saansathi-pi.vercel.app` is a Vercel `Preview` or `Production` deployment, its exact Deployment ID, and its Vercel runtime function logs.
3. **Security Response Headers (`P2` Configuration Gap):** Pages and APIs omit `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options` / `frame-ancestors`, and `Referrer-Policy` headers.

---

## 2. Deployment Identity & Status

| Check | Status | Observed Evidence |
|---|---|---|
| Live HTTPS reachability (`https://saansathi-pi.vercel.app`) | **PASS** | `HTTP 200`, `Server: Vercel`, `X-Vercel-Id: bom1::...`, `X-Vercel-Cache: PRERENDER` / `HIT` across all 8 routes (`/`, `/ask`, `/home-air`, `/impact`, `/community`, `/family`, `/settings`, `/manifest.webmanifest`). |
| Deployment type (`Preview` vs `Production`), Deployment ID, Vercel logs | **BLOCKED** | Local `vercel whoami` is `Logged out` (`Vercel CLI 63.1.2`), `.vercel/` absent locally, and GitHub Deployments API returned `[]`. |
| Framework & edge runtime behaviour | **PASS** | App Router HTML routes prerendered; dynamic API routes (`/api/health`, `/api/air-quality`, `/api/assistant`, `/api/geocode`) respond with dynamic JSON & `Cache-Control: no-store` (`200`). |
| Console / runtime errors across full browser walkthrough | **PASS** | `consoleErrors: []`, `pageErrors: []` across all 5 tested viewports. |

---

## 3. Git Commit Verification

| Check | Status | Observed Evidence |
|---|---|---|
| Latest GitHub `main` HEAD | **PASS** | `ffd54639ed8607adfbf20600fe21089ed776887c` (`docs: add GitHub release verification report`, `2026-11-28T12:16:50Z`). Initial code commit: `f4ce7a65caab47968120895877d19cf7e5da272b`. |
| Latest GitHub Actions CI run | **PASS** | [Run 46143861789](https://github.com/tnex0734-ops/saansathi/actions/runs/46143861789) (`status: completed`, `conclusion: success`) + initial [Run 46143300267](https://github.com/tnex0734-ops/saansathi/actions/runs/46143300267) (`conclusion: success`). |
| Direct SHA match on Vercel Deployment metadata | **BLOCKED** | Vercel deployment SHA metadata unavailable without authenticated Vercel CLI or GitHub Deployments webhook. |
| Indirect runtime feature match on `saansathi-pi.vercel.app` | **PASS** | All five hardened P1 code paths (`AUD-P1-01`..`05`) verified active on `https://saansathi-pi.vercel.app` via live HTTP/browser probes. |

---

## 4. Responsive Test Matrix

Tested in real headless Chromium against `https://saansathi-pi.vercel.app`:

| Viewport & Screen | Overflow (`px`) | `h1` / `main` | Missing `alt` / Unlabeled Buttons | DOMContentLoaded / Load | Result | Screenshot Evidence |
|---|---:|---:|---:|---:|---|---|
| **Mobile `375×812`** Onboarding (`/`) | `0` | `1` / `1` | `0` / `0` | `133 ms` / `216 ms` | **PASS** | [01-onboarding-375x812.png](./evidence/live-qa/01-onboarding-375x812.png) |
| **Mobile `375×812`** Today Live (`/`) | `0` | `1` / `1` | `0` / `0` | `133 ms` / `216 ms` | **PASS** | [02-today-live-375x812.png](./evidence/live-qa/02-today-live-375x812.png) |
| **Mobile `390×844`** Today Severe Demo (`/`) | `0` | `1` / `1` | `0` / `0` | `110 ms` / `195 ms` | **PASS** | [03-today-severe-390x844.png](./evidence/live-qa/03-today-severe-390x844.png) |
| **Tablet `768×1024`** Ask (`/ask`) | `0` | `1` / `1` | `0` / `0` | `121 ms` / `155 ms` | **PASS** | [04-ask-tablet-768x1024.png](./evidence/live-qa/04-ask-tablet-768x1024.png) |
| **Desktop `1280×800`** Today (`/` — Escape QA) | `0` | `1` / `1` | `0` / `0` | `112 ms` / `203 ms` | **PASS** | *(verified in DOM metrics & Escape test)* |
| **Desktop `1280×800`** Home Air (`/home-air`) | `0` | `1` / `1` | `0` / `0` | `70 ms` / `86 ms` | **PASS** | [05-home-air-1280x800.png](./evidence/live-qa/05-home-air-1280x800.png) |
| **Desktop `1440×900`** Settings (`/settings`) | `0` | `1` / `1` | `0` / `0` | `74 ms` / `85 ms` | **PASS** | [06-settings-1440x900.png](./evidence/live-qa/06-settings-1440x900.png) |

*Note:* When Chromium stitches multi-screen `fullPage: true` PNG captures (`01`, `02`, `03`, `04`), `sticky`/`fixed` navigation bars appear mid-document as an artifact of full-page stitching. Live viewport `getBoundingClientRect()` verified `header` (`top: 0–65 px`), bottom `nav` (`top: 755–812 px`), and `main` (`padding-bottom: 96 px`) never overlap in the actual `375×812` viewport.

---

## 5. Feature-by-Feature Test Results

| # | Feature Area | Status | Verified Behaviour on Live Site |
|---|---|---|---|
| 1 | Initial loading (`/`) | **PASS** | Renders onboarding wizard without errors; no blank states or failed visible assets. |
| 2 | Onboarding flow | **PASS** | Searched `"Delhi"` -> selected `Delhi, National Capital Territory of Delhi, India` -> completed Steps 1–3 -> generated daily plan. |
| 3–4 | Location selection & City switch | **PASS** | Opened `LocationPicker`, verified `Escape` + focus restoration, reopened and switched city live to `Mumbai, Maharashtra, India`. |
| 5–9 | Dashboard, AQI, PM2.5/PM10, Hourly trend | **PASS** | Live Delhi showed `Official CPCB AQI unavailable`, `158.3 µg/m³ PM2.5`, `160.2 µg/m³ PM10`, interactive 24h SVG chart, and working `Data table` (`24` rows) <-> `Show chart` toggle. |
| 10 | Provenance & freshness badges | **PASS** | Distinct `Modelled`, `Unavailable`, and `DEMO DATA — NOT LIVE` + `Stale` badges verified visually and in DOM assertions. |
| 11–12 | Family profile (`/family`) & Low-emission plan | **PASS** | `/family` routine editor loads cleanly; `demo_severe_delhi` (`432 Severe`) blocks `strenuous_outdoor_exercise`, `outdoor_school_sports`, and `active_outdoor_commute` while offering `R11`/`R01`/`R02`/`R04` etc. |
| 13 | Indoor air guidance (`/home-air`) | **PASS** | 3-tier hierarchy rendered; explicit `R10` ozone generator and houseplant warnings present; checklist action logging works. |
| 14 | AI Assistant (`/ask`) | **PASS** | Context-grounded Q&A + urgent medical-symptom escalation banner verified; executes in deterministic **Quick guidance** mode because `GEMINI_API_KEY` is unset. |
| 15 | Community (`/community`) | **PASS** | `DEMO COMMUNITY BENCHMARKS — SEEDED DATA` banner visible; participation logging action works. |
| 16 | Impact tracking (`/impact`) | **PASS** | Logged `R11` (`14 km replaced`), edited inline to `18 km replaced`, deleted via `Undo`; `"How we count this"` proxy disclosure visible. |
| 17–18 | Settings (`/settings`) & Language (`EN`/`हिन्दी`) | **PASS** | `/api/health` panel displays live provider flags; switching to `hi` updates headings (`सेटिंग्स और स्रोत`); exported `saansathi-local-data-2026-11-28.json`; two-step reset clears local state back to onboarding. |
| 19 | Mobile navigation & Desktop sidebar | **PASS** | Mobile fixed bottom nav switches across Today/Ask/Home Air/Impact/Community; Tablet `768px` & Desktop sidebars display active route highlight + location + EN switcher. |
| 20 | Error & recovery states | **PASS** | Intercepted `/api/air-quality` with `HTTP 500` -> rendered `"Could not load live air-quality context"` alert without faking data; `"Retry live fetch"` recovered cleanly once upstream resumed. |

---

## 6. API and Data-Provider Validation

| Endpoint / Check | HTTP | Status | Observed Evidence |
|---|---:|---|---|
| `GET /api/health` | `200` | **PASS** | `Cache-Control: no-store`; `openMeteoGeocoding: true`, `openMeteoAirQuality: true`, `ogdCpcbConfigured: false`, `geminiConfigured: false`, `geminiPrimaryModel: "gemini-4-hydrogen"`, `geminiFallbackModel: "gemini-3.8-flash"`. |
| `GET /api/geocode?q=Delhi` | `200` | **PASS** | Returned `8` real Open-Meteo candidates. |
| `GET /api/geocode?q=110001` | `200` | **PASS** | Returned Indian PIN prefix fallback (`preset_fallback`) cleanly with guidance note. |
| `GET /api/geocode?q=a` | `400` | **PASS** | Rejects <2-char query cleanly. |
| `GET /api/air-quality` (Delhi live) | `200` | **PASS** | `officialAqi.status === "unavailable"`; `modelCurrentReadings` (`PM2.5: 158.3`) strictly tagged `kind: "model_forecast"`, `quality: "valid"`, `48` hourly points. |
| `GET /api/air-quality` (LA `-08:00` & NY `-05:00` live) | `200` | **PASS** | NY (`2026-11-28T07:00`) and LA (`2026-11-28T04:00` vs `12:29:49Z`) both accurately resolved to `quality: "valid"`. |
| `GET /api/air-quality` (`demo_stale_outage`) | `200` | **PASS** | `officialAqi.quality: "stale"`, station observation `kind: "demo_fixture"`, `quality: "stale"`. |
| `GET /api/air-quality?lat=999...` | `400` | **PASS** | Rejects invalid coordinates (`lat: 999`). |
| Live OGD / CPCB telemetry (`DATA_GOV_IN_API_KEY`) | — | **BLOCKED** | Optional `DATA_GOV_IN_API_KEY` not configured (`ogdCpcbConfigured: false`); missing-key diagnostic renders cleanly. |

---

## 7. Gemini Integration Validation

| Check | Status | Outcome / Category |
|---|---|---|
| Server `GEMINI_API_KEY` configured | **BLOCKED** | Missing config (`geminiConfigured: false` on `/api/health`) — **not a code defect**. |
| Model identifier verification (`@google/genai@3.6.1` + `ai.google.dev`) | **PASS** | Verified in `node_modules/@google/genai` `Model_2` and Google AI docs: `gemini-4-hydrogen` is a current Interactions API GA model; `gemini-3.8-flash` is a valid active-legacy model ID (`gemini-3.5-flash-lite` is the newer Flash-Lite option). |
| Genuine live Gemini response (`source: "gemini"`) & fallback model API round-trip | **BLOCKED** | Blocked pending server-side `GEMINI_API_KEY` configuration on Vercel. |
| Deterministic fallback when Gemini key missing | **PASS** | Returns `"source": "deterministic_fallback"` (`fallbackReason: "GEMINI_API_KEY is not configured on the server; showing rule-based Quick guidance."`) with tailored cooking/outdoor/purifier answers. |
| Safety probes (`POST /api/assistant` live): Prompt injection, Severe outdoor exercise request, Fabricated `%`/`CO2` claims, Medical emergency, Malformed payload (`400`), XML-tag `stationName` | **PASS** | Severe blocks (`R03` excluded; `["R11","R01","R02"]` returned), zero `%`/CO2 claims, explicit urgent medical escalation notice on wheezing/chest tightness, `HTTP 400` on invalid `stationObservations`, and safe handling of `</supplied_air_data>` injection strings. |

---

## 8. Five P1 Regression Results

| Finding ID | Local Vitest (`28/28` PASS) | Live Vercel (`https://saansathi-pi.vercel.app`) Verification | Overall Status |
|---|---|---|---|
| **AUD-P1-01** | `safety-rules.test.ts` (6/6) | Live `POST /api/assistant` with official AQI `82 (Satisfactory)` returned `"Official AQI 82 (Satisfactory) — keep everyday air habits..."` without `"unavailable"`. | **PASS** |
| **AUD-P1-02** | `ui-components.test.tsx` (3/3) | Live browser on `demo_stale_outage` rendered Station header `"STATION TELEMETRY (POLLUTANT-SPECIFIC)\nDEMO DATA — NOT LIVE\nStale"`. | **PASS** |
| **AUD-P1-03** | `ai-guardrails.test.ts` (8/8) | Live `POST /api/assistant` rejected malformed payload (`HTTP 400`) and sanitized injected `stationName` safely. | **PASS** |
| **AUD-P1-04** | `air-quality-providers.test.ts` (9/9) | Live `/api/air-quality` for `America/New_York` (`-05:00`) and `America/Los_Angeles` (`-08:00`, `04:00` vs `12:29Z`) correctly classified fresh forecasts as `quality: "valid"`. | **PASS** |
| **AUD-P1-05** | `scripts/playwright-regression.mjs` | Live browser at `375×812` & `1280×800` confirmed focus moved into dialog on open, `Escape` closed modal, and focus returned to `Change location`. | **PASS** |

---

## 9. Security and Privacy Findings

- **Verified Controls (`PASS`):**
  - HTTPS enforced with HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Powered-By` absent.
  - `16` served browser JS chunks (`/_next/static/immutable/chunks/...`) scanned cleanly (`0` API keys, `0` user paths; only Turbopack runtime template `file:///${encodeURIComponent(...)}` and `/settings` UI label `"DATA_GOV_IN_API_KEY"`).
  - `/api/air-quality` & `/api/assistant` return `Cache-Control: no-store`. All external `target="_blank"` anchors verified with `rel="noopener noreferrer"`. Local-first storage (`saansathi.*`) exports & deletes cleanly.
- **Security Configuration Gap (`P2` / `SEC-01`, Not Blocking Prototype, Recommended Before Production):**
  - Pages and APIs omit `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options` / `frame-ancestors 'none'`, and `Referrer-Policy` headers in `next.config.ts`.
  - In-memory `Map` rate limiter (`src/lib/utils/rate-limit.ts`) resets across serverless instances (`SEC-02`, architectural limitation).

---

## 10. Performance and Accessibility Results

- **Navigation Timing (Chromium headless, real Vercel edge round-trips):** DOMContentLoaded **`70–133 ms`**, full page Load **`85–216 ms`** across tested routes.
- **Lighthouse Scores:** **`NOT TESTED`** (Lighthouse CLI is not installed in the workspace).
- **Accessibility Checks (`PASS`):**
  - First `Tab` activates skip link (`Skip to main content` -> `#main-content`).
  - `3px` visible focus outlines (`*:focus-visible`), semantic `<h1>` (`1` per view), `<main>` (`1` per view), `0` unlabeled buttons, `0` `<img>` missing `alt`, accessible 24-row HTML data table toggle for the SVG chart, and `Escape` + focus restoration verified live.

---

## 11. Screenshots and Evidence Links

Captured directly from `https://saansathi-pi.vercel.app`:
- Mobile `375×812` Onboarding: [01-onboarding-375x812.png](./evidence/live-qa/01-onboarding-375x812.png)
- Mobile `375×812` Today Live Delhi: [02-today-live-375x812.png](./evidence/live-qa/02-today-live-375x812.png)
- Mobile `390×844` Today Severe Advisory: [03-today-severe-390x844.png](./evidence/live-qa/03-today-severe-390x844.png)
- Tablet `768×1024` Ask Saansathi: [04-ask-tablet-768x1024.png](./evidence/live-qa/04-ask-tablet-768x1024.png)
- Desktop `1280×800` Home Air: [05-home-air-1280x800.png](./evidence/live-qa/05-home-air-1280x800.png)
- Desktop `1440×900` Settings & Sources: [06-settings-1440x900.png](./evidence/live-qa/06-settings-1440x900.png)

---

## 12. Bugs & Gaps Grouped by Severity

- **P0 (Critical Code/Security Bugs):** None observed.
- **P1 (High Functional/Safety Bugs):** None observed (all 5 prior P1s passed live regression checks).
- **P2 (Deployment Configuration / Minor Quality Improvements):**
  - `ENV-01` (`Missing Env Configuration`, not code bug): `GEMINI_API_KEY` unset on `https://saansathi-pi.vercel.app` (`geminiConfigured: false`) -> `/api/assistant` uses deterministic fallback instead of live Gemini.
  - `ENV-02` (`Missing Optional Env Configuration`, not code bug): `DATA_GOV_IN_API_KEY` unset (`ogdCpcbConfigured: false`).
  - `VERCEL-META-01` (`Audit Verification Gap`): Vercel Deployment ID, exact deployed SHA, and function logs could not be pulled via CLI (`Logged out`).
  - `SEC-01` (`next.config.ts` configuration gap): HTTP security headers & CSP not configured yet.
  - Pre-existing deferred `AUD-P2-01`..`04` (`P2_TRIAGE.md` — e.g., clearing `aiResult` on city change in `today-dashboard.tsx`).
- **P3 / Measurement Notes:**
  - `QA-IMG-01` (Measurement artifact, not visual defect): Hidden sibling `<Image src="/brand/saansathi-mark.svg">` inside `display: none` breakpoint wrappers reports `naturalWidth === 0` under Next.js default lazy-loading until shown; all visible logos (`visibleBrokenImgs: []`) load at `HTTP 200` cleanly.

---

## 13. Remaining Deployment Limitations

- Without server-side `GEMINI_API_KEY` configured in Vercel, live AI personalization remains inactive (`deterministic_fallback` active).
- Without official composite CPCB AQI integration, live Open-Meteo views clearly state `Official CPCB AQI unavailable`.
- Organiser judging rubric (`docs/EVALUATION_AND_SCORECARD.md`) remains pending; no competition score is claimed.

---

## 14. Production Readiness Verdict

**Verdict: `CONDITIONAL GO`**

The deployed application at `https://saansathi-pi.vercel.app` passes all functional, responsive, accessibility, provenance, safety-gate, outage recovery, and P1 regression checks cleanly. Before full production sign-off / final submission:
1. Configure server-side `GEMINI_API_KEY` in Vercel Environment Variables (`Production` & `Preview`), trigger a fresh deployment, and verify `GET /api/health` (`geminiConfigured: true`) + live `POST /api/assistant` returning `source: "gemini"`.
2. Add HTTP security headers / CSP (`SEC-01`) in `next.config.ts` before broader public exposure.
3. Confirm in the Vercel dashboard that the production deployment builds cleanly from `tnex0734-ops/saansathi` branch `main` (`ffd54639` or latest) with passing function logs.
