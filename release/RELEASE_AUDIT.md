# Saansathi — Release Candidate Audit (Read-Only)

**Audit date:** 28 November 2026  
**Scope:** Independent read-only release audit per Prompt 1. No source files, dependencies, Git state, or deployment providers were modified during that audit.  
> **Post-hardening status (Prompt 2):** All five verified P1 findings (`AUD-P1-01` through `AUD-P1-05`) have since been resolved, regression-tested, and verified in [HARDENING_REPORT.md](./HARDENING_REPORT.md) and [HARDENING_CHANGELOG.md](./HARDENING_CHANGELOG.md).

---

## 1. Executive Verdict

**Verdict:** **SAFE TO PROCEED TO RELEASE HARDENING (Prompt 2) — CONDITIONAL GO**

The Saansathi Next.js application compiles cleanly, passes `eslint` (`0` errors, `0` warnings), `tsc --noEmit` (`0` errors), all `21/21` Vitest unit/component tests, `next build` (`14/14` routes), `npm audit` (`0` vulnerabilities), and live headless Chromium walkthroughs against `next start` using live Open-Meteo APIs and rule-based AI fallback.

**Why conditional (blockers / items before GitHub & Vercel release):**
1. **P1 functional/safety/provenance findings** identified in code inspection and live Playwright walkthrough should be fixed in Prompt 2 before releasing (detailed in Section 8 below):
   - `evaluateSafetyPosture` falls through to `"Official CPCB AQI unavailable..."` when a verified official AQI `< 201` (`Good` / `Satisfactory` / `Moderate`) is supplied.
   - `ProvenanceBadge` returns early for `kind === "demo_fixture"` before checking `quality === "stale"`, hiding the explicit `Stale` status badge in the `demo_stale_outage` station card.
   - `/api/assistant` (`AssistantRequestSchema`) validates `stationObservations`, `modelCurrentReadings`, `hourlyForecast`, and `forecastMetadata` with `z.any()`, and `prompts.ts` does not strip delimiters from external `stationName` / `locationLabel` strings; additionally `schemas.ts` only applies `UNSUPPORTED_CLAIM_PATTERN` to `summary` when `!officialAqiAvailable`.
   - `parseOpenMeteoLocalAsMs` only applies a hardcoded `+05:30` offset for `Asia/Kolkata`, risking mis-evaluated staleness for non-IST cities when running in UTC server environments (e.g., Vercel).
   - `LocationPicker` modal (`role="dialog"`) does not close on `Escape` key press (verified in Playwright).
2. **Repository & environment readiness gaps (expected pre-Prompt 3/4/5):**
   - Workspace is **not yet a Git repository** (`git status` fails with `not a git repository`).
   - Official organiser brief and scoring rubric in `docs/SUBMISSION_BRIEF_INTAKE.md` and `docs/EVALUATION_AND_SCORECARD.md` remain **Pending**; no challenge score can be claimed.
   - `GEMINI_API_KEY` and `DATA_GOV_IN_API_KEY` are not configured locally (`.env.local` absent), so live Gemini network generation and live OGD/CPCB station telemetry remain unverified against real credentials (tested via mocked SDK and deterministic fallback/parsers).

---

## 2. Detected Stack & Runtime

Verified directly from `package.json`, `package-lock.json`, `next.config.ts`, `src/`, and shell checks:

- **Framework:** Next.js `16.4.6` (App Router, Turbopack build) + React `19.3.1` + React DOM `19.3.1`
- **Language & Type Checking:** TypeScript `^5.8.3` (`strict: true`, `noUncheckedIndexedAccess: true`)
- **Package Manager & Runtime:** `npm` `10.9.3` on Node `v22.20.0` (Windows host)
- **Styling & Icons:** Tailwind CSS `4.3.5` (`@tailwindcss/postcss`), `lucide-react` `1.81.0`, `clsx`, `tailwind-merge`
- **Validation & AI SDK:** Zod `4.6.7`, `@google/genai` `3.6.1` (`client.interactions.create` with `store: false`, `response_format` JSON schema)
- **Testing & QA:** Vitest `5.1.2`, `@testing-library/react` `^16.3.0`, `@testing-library/jest-dom`, `jsdom`, `playwright-core` `^1.56.0` (devDependency)
- **Scripts (`package.json`):** `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:watch`
- **App Pages (`src/app/`):** `/`, `/ask`, `/home-air`, `/impact`, `/community`, `/family`, `/settings`, `/manifest.webmanifest`
- **Server API Routes (`src/app/api/`):**
  - `GET /api/geocode` → Open-Meteo Geocoding API + Indian 6-digit PIN prefix hint fallback + preset fallback on network error
  - `GET /api/air-quality` → Open-Meteo Air Quality API + optional India OGD/CPCB station pollutant feed + 30-min TTL/stale cache + explicit demo scenarios
  - `POST /api/assistant` → Server-side deterministic plan/allow-list recomputation + `@google/genai` Interactions API (`GEMINI_MODEL` / `GEMINI_FALLBACK_MODEL`) + Zod/safety validation + deterministic fallback
  - `GET /api/health` → Non-secret provider/model availability booleans
- **Storage Approach:** Local-first browser `localStorage` (`saansathi.profile.v1`, `saansathi.action_logs.v1`, `saansathi.chat_history.v1`, `saansathi.demo_scenario.v1`); no server database.
- **Deployment Assumptions:** Node-capable Next.js host (e.g., Vercel) documented in `README.md`; `next.config.ts` sets `poweredByHeader: false` and `images: { unoptimized: true }`. Note: server-side in-memory caches (`cache.ts`) and rate limiters (`rate-limit.ts`) are per-instance in serverless deployments.
- **Environment Variables:**
  - Referenced in `src/`: `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-4-hydrogen`), `GEMINI_FALLBACK_MODEL` (default `gemini-3.8-flash`), `DATA_GOV_IN_API_KEY`, `DATA_GOV_IN_RESOURCE_ID` (default `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`).
  - Present in `.env.example` but **unused in `src/`**: `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_DEFAULT_COUNTRY`.

---

## 3. Repository State

- **Git status:** Not initialized (`git status` → `fatal: not a git repository (or any of the parent directories): .git`). No branch, commits, or remotes exist yet.
- **Environment files:** Only `.env.example` (`377` bytes) exists; no `.env` or `.env.local` exists in the workspace.
- **`.gitignore`:** Excludes `node_modules/`, `.next/`, `out/`, `dist/`, `coverage/`, `.env`, `.env.local`, `.env.*` (`!.env.example`), `*.log`, `.DS_Store`, `.vercel/`, `.turbo/`, `playwright-report/`, `test-results/`, `saansathi-antigravity-starter/`, and `saansathi-antigravity-starter.zip`.
- **Footprint:** Source, docs, config, public assets, and lockfile total `808,374` bytes (~`0.81 MB`). Total workspace including `node_modules/`, `.next/`, `tsconfig.tsbuildinfo`, and the ignored starter zip/folder is `641,735,307` bytes (~`641.7 MB`).
- **Docs present:** `AGENTS.md`, `README_FIRST.md`, `README.md`, and all 12 files under `docs/` (`AI_BEHAVIOUR_AND_GUARDRAILS.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `DEMO_VIDEO_PLAN.md`, `EVALUATION_AND_SCORECARD.md`, `IMPLEMENTATION_AND_QA_PLAN.md`, `PRD.md`, `PRODUCT_BRIEF.md`, `REQUIREMENTS_TRACEABILITY.md`, `RESEARCH_AND_DATA.md`, `SUBMISSION_BRIEF_INTAKE.md`, `UX_AND_DESIGN_SYSTEM.md`).

---

## 4. Rubric & Requirements Traceability

Official challenge rubric in `docs/EVALUATION_AND_SCORECARD.md` and `docs/SUBMISSION_BRIEF_INTAKE.md` is **Pending organiser details** (no weights or rubric text supplied). Internal PRD and safety requirements are assessed conservatively below:

| ID | Requirement | Evidence in Code & Tests | Status | Gap / Note |
|---|---|---|---|---|
| FR-01 | Manual location search without browser geolocation | `location-picker.tsx`, `/api/geocode`, `ui-components.test.tsx`, Playwright walkthrough | **VERIFIED** | Works end-to-end; browser geolocation stays optional. |
| FR-02 | Provenance & freshness visible on air cards | `provenance-badge.tsx`, `today-dashboard.tsx`, `air-quality-providers.test.ts` | **PARTIAL** | Live `Modelled` & `Official CPCB AQI unavailable` verified; `demo_stale_outage` suppresses the `Stale` badge behind `DEMO DATA — NOT LIVE`; `open-meteo-aq.ts` freshness parsing uses `+05:30` only for `Asia/Kolkata`. |
| FR-03 | Forecast never labelled official CPCB AQI; raw telemetry not composite AQI | `open-meteo-aq.ts`, `ogd-cpcb.ts`, `normalise.ts`, `provenance.ts`, `air-quality-providers.test.ts` | **VERIFIED** | Live API check returned `officialAqi.status: "unavailable"` alongside 6 `model_forecast` pollutants; OGD parser attaches explicit disclaimer. |
| FR-04 | Time-based family plan from allowed deterministic rules | `rules.ts`, `library.ts`, `action-card.tsx`, `safety-rules.test.ts` | **PARTIAL** | Works cleanly for severe/unverified/modelled states; edge bug in `evaluateSafetyPosture` when a verified official AQI `< 201` (`Good`/`Satisfactory`/`Moderate`) is supplied. |
| FR-05 | Severe official alert blocks strenuous outdoor activity & active commute | `rules.ts`, `safety-rules.test.ts`, Playwright severe demo walkthrough | **VERIFIED** | Blocks `strenuous_outdoor_exercise`, `outdoor_school_sports`, and `active_outdoor_commute`; `R03` excluded. |
| FR-06 | Gemini output schema-validated & allow-listed | `schemas.ts`, `gemini.ts`, `assistant/route.ts`, `ai-guardrails.test.ts` | **PARTIAL** | Allow-list, Zod parsing, repair retry, and fallback pass tests (`mocked` client). Hardening needed on `AssistantRequestSchema` (`z.any()` arrays), `summary`/`nextStep` claim checks when official AQI is available, and live credential verification when key is provided. |
| FR-07 | Useful deterministic fallback without Gemini key | `gemini.ts`, `ask/page.tsx`, `today-dashboard.tsx`, Playwright walkthrough | **VERIFIED** | Confirmed live against `/api/assistant` with no `GEMINI_API_KEY`; returns topic-aware `Quick guidance (rule-based)`. |
| FR-08 | Indoor air hierarchy, cooking venting safety, ozone/plant warnings | `home-air/page.tsx`, `library.ts`, Playwright walkthrough | **VERIFIED** | Source control → ventilation → filtration; explicit `R10` ozone and houseplant warnings rendered and tested. |
| FR-09 | Impact counters use transparent behaviour proxies only | `impact.ts`, `impact/page.tsx`, `impact-and-storage.test.ts`, Playwright CRUD | **VERIFIED** | Logs, edits, undoes actions; displays formulas and explicit limits without PM mass/CO2/health claims. |
| FR-10 | Seeded community data labelled demo | `community/page.tsx`, `library.ts`, `ui-components.test.tsx`, Playwright walkthrough | **VERIFIED** | Displays `DEMO COMMUNITY BENCHMARKS — SEEDED DATA` and per-card demo benchmark badges. |
| FR-11 | Local storage explained with clear reset/delete | `settings/page.tsx`, `local-store.ts`, `impact-and-storage.test.ts`, Playwright reset | **VERIFIED** | JSON export and two-step confirmed reset clear all `saansathi.*` keys and return to onboarding. |
| P1-I18N | Bilingual English + Hindi support | `strings.ts`, `app-shell.tsx`, `settings/page.tsx`, `prompts.ts` | **PARTIAL** | Language switcher works and translates navigation, page headings, and Gemini output instruction (`en`/`hi`); planner action cards, setup labels, checklists, and impact/community copy remain English. |
| P1-PWA | Installable PWA manifest / offline support | `src/app/manifest.ts` | **PARTIAL** | `/manifest.webmanifest` returns HTTP `200`; uses SVG icon only (`192x192`/`512x512` PNGs and offline service worker not included). |
| NFR-01 | Mobile-first responsive, keyboard accessible, WCAG contrast | `app-shell.tsx`, `globals.css`, contrast check, Playwright audit | **PARTIAL** | `0` contrast failures, `0` console/page errors, `0` dead links, clean landmarks; `LocationPicker` modal lacks `Escape` key handler and mobile top bar omits language switch. |
| RUBRIC | Official organiser rubric & demo brief | `SUBMISSION_BRIEF_INTAKE.md`, `EVALUATION_AND_SCORECARD.md` | **MISSING** | External organiser input pending. |

---

## 5. Automated Check & Walkthrough Results

| Check | Exact Command | Exit Code | Result |
|---|---|---|---|
| Lint | `npm run lint` (`eslint .`) | `0` | Passed (`0` errors, `0` warnings) |
| TypeScript strict check | `npm run typecheck` (`tsc --noEmit`) | `0` | Passed (`0` errors) |
| Unit & component suite | `npm test` (`vitest run`) | `0` | Passed (`5` test files, `21` tests in `6.16s`; Gemini SDK mocked) |
| Production build | `npm run build` (`next build`) | `0` | Passed (`14/14` routes generated; static + dynamic APIs) |
| Dependency audit | `npm audit --json` | `0` | `0` vulnerabilities across `617` packages (`64` prod) |
| Live API smoke | `GET /api/air-quality?...&demo=live` & `GET /api/health` | `0` | Live Open-Meteo returned `99 µg/m³` PM2.5 (`valid`, `model_forecast`); `ogdCpcbConfigured: false`, `geminiConfigured: false` |
| Playwright E2E walkthrough (`375x812`) | Scratch script `audit_walkthrough.mjs` against `next start -p 3100` | `0` | Onboarding, live Today, chart data table, provenance drawer, AI fallback, all 3 demo scenarios, `/ask` medical escalation, `/home-air`, `/impact` edit/undo, `/community`, `/family`, `/settings`, Hindi toggle, HTTP `500` outage alert + retry, `/manifest.webmanifest` (`200`), and full local reset all succeeded; `0` pageErrors, `0` unlabeled buttons, `0` missing `alt`, `0` dead `href`, `h1=1`, `main=1`. Caught `Escape` modal issue (`locationModalClosedOnEscape: false`) and `demo_stale_outage` badge suppression. |

---

## 6. Feature Verification Matrix

| Area / Route | Verified Functionality | Gaps / Caveats |
|---|---|---|
| `/` Onboarding (`SetupWizard`) | Manual search `"Delhi"` via Open-Meteo Geocoding, 3-step form, optional browser geolocation button, severe demo shortcut, local-first notice | `draft` state in `SetupWizard` captures `profile` on mount; toggling language in sidebar while on `/family` can be overwritten on save. |
| `/` Today (`TodayDashboard`) | Live Open-Meteo current + 24h trend chart + table toggle; Official AQI unavailable notice; provenance disclosure; deterministic daily plan + `ActionCard` km logging; AI personalisation trigger | `aiResult` local state is not cleared when switching city via `LocationPicker` modal; UTC date (`toISOString().slice(0,10)`) used for "Logged today" badge check. |
| `/ask` (`AskPage`) | Context strip (`allowedRecommendationIds`, active location), 4 suggested prompts, severe-symptom urgent care banner, structured actions with 1-click log, follow-up chip, clear history | Tested against live fallback (`GEMINI_API_KEY` unset); live Gemini network response requires user key. |
| `/home-air` (`HomeAirPage`) | 3-tier hierarchy, 8 evidence-linked checklist actions with logging, explicit ozone (`R10`) & houseplant warnings | Checklist copy is English-only even when `language === "hi"`. |
| `/impact` (`ImpactPage`) | 5 behaviour-proxy counters, "How we count this" formulas/limits, quick commute logger, Edit km/notes & Undo entry | Verified end-to-end CRUD and sanitization (`0..500 km`). |
| `/community` (`CommunityPage`) | 4 local challenges with `DEMO COMMUNITY BENCHMARKS — SEEDED DATA` banner, private local counters, optional km entry | Seeded counts (`42`, `28`, `35`, `51`) clearly labelled demo. |
| `/family` (`FamilyPage`) | Reuses `SetupWizard` in edit mode, redirects back to `/` on save | Same `draft` language sync note as above. |
| `/settings` (`SettingsPage`) | Location change, language selector, live vs demo selector, `/api/health` provider panel, latest diagnostics, evidence links, JSON export, 2-step reset | Works cleanly; `NEXT_PUBLIC_*` vars in `.env.example` are unused. |

---

## 7. Safety, Security, UX & Accessibility Findings

### Safety & Trust
- **Live & Demo Separation:** Live mode cleanly preserves `officialAqi.status === "unavailable"` and `kind === "model_forecast"`. On simulated HTTP `500` outage, UI displays `"Could not load live air-quality context"` with a **Retry live fetch** button and never substitutes demo fixtures automatically.
- **Severe Advisory Gate:** Confirmed `432 Severe` demo blocks strenuous exercise, school sports, and active outdoor commuting (`R02`, `R11` enclosed alternatives, `R03` excluded).
- **Medical & Indoor Boundaries:** Tested symptom query (`"chest tightness and severe wheezing"`) triggered the urgent medical guidance alert; no diagnosis or dosage advice exists anywhere; `R10` ozone and plant myths are explicitly stated.
- **Secret Hygiene:** Zero `process.env` reads in client components; `.env*` gitignored; `0` matches in client chunks or `TODO`/`lorem ipsum` scans.

### Contrast & Accessibility Measurements
All 11 theme foreground/background pairs computed from `src/app/globals.css` and `src/components/air-quality/provenance-badge.tsx` meet WCAG 2.2 AA (`>= 4.5:1`):
- `#172b29` on `#f6f7f2`: **13.79:1**
- `#4b5f5a` on `#f6f7f2` / `#edf2ec`: **6.33:1** / **6.00:1**
- `#1f5b50` on `#ffffff` / `#ddece5`: **7.86:1** / **6.44:1**
- `#94591b` on `#f9eedc` (caution): **4.94:1**
- `#a8403b` on `#fae9e8` (danger): **5.17:1**
- `#2c6751` on `#e1f0e9` (success): **5.64:1**
- `#5a3a08` on `#fff6dc` (demo): **9.53:1**
- `#1e4d73` on `#eaf2f8` (modelled): **7.85:1**

Playwright DOM checks confirmed `h1=1`, `main=1`, `unlabeledButtons=0`, `imgsMissingAlt=0`, `deadHref=0`, and working skip link / Tab focus order.

---

## 8. Prioritized Issue List (P0 / P1 / P2)

### P0 — Critical Release Blockers
- **None in application build/runtime** (`lint`, `typecheck`, `tests`, `build`, and core user journeys pass).  
- *(Operational pre-GitHub/deployment prerequisites, not code bugs)*: Initialize Git repository cleanly before Prompt 4 (`git init`), and insert official challenge criteria into `docs/SUBMISSION_BRIEF_INTAKE.md` / `docs/EVALUATION_AND_SCORECARD.md` once provided.

### P1 — Verified High-Priority Hardening Defects (Fixed in Prompt 2)
1. **AUD-P1-01 (`src/lib/recommendations/rules.ts`):** **Resolved in Prompt 2** — added explicit verified official AQI `0–200` (`Good`/`Satisfactory`/`Moderate`) handling in `evaluateSafetyPosture` plus stale/invalid AQI guards and regression tests in `src/test/safety-rules.test.ts`.
2. **AUD-P1-02 (`src/components/air-quality/provenance-badge.tsx`):** **Resolved in Prompt 2** — `demo_fixture` and `unavailable` now render combined `DEMO DATA — NOT LIVE` / `Unavailable` plus `Stale` / `Suspect value` pills when degraded; verified in `src/test/ui-components.test.tsx` and Playwright `demo_stale_outage`.
3. **AUD-P1-03 (`src/app/api/assistant/route.ts`, `src/lib/ai/prompts.ts`, `src/lib/ai/schemas.ts`):** **Resolved in Prompt 2** — replaced `z.any()` in `AssistantRequestSchema` with strict typed Zod schemas, sanitized and delimited external `locationLabel` and `stationName` inputs, and enforced `summary` + `nextStep` safety/claim checks regardless of `officialAqiAvailable` with regression tests in `src/test/ai-guardrails.test.ts`.
4. **AUD-P1-04 (`src/lib/air-quality/providers/open-meteo-aq.ts`):** **Resolved in Prompt 2** — `parseOpenMeteoLocalAsMs` now uses `utc_offset_seconds` (with valid IANA `Intl` fallback, no host-timezone assumption, and calendar validation) with regression tests in `src/test/air-quality-providers.test.ts`.
5. **AUD-P1-05 (`src/components/app-shell/app-shell.tsx`):** **Resolved in Prompt 2** — added `Escape` key handler, backdrop click dismissal, focus placement inside the dialog, and focus restoration to the opening trigger button, verified in `scripts/playwright-regression.mjs`.

### P2 — Small Quality & Hygiene Improvements
1. **AUD-P2-01 (`src/components/dashboard/today-dashboard.tsx`):** Clear `aiResult` when `profile.location` changes (e.g., via `useEffect` or key) so switching cities never leaves the previous city's AI card visible.
2. **AUD-P2-02 (`src/components/onboarding/setup-wizard.tsx`):** Preserve `prev.language` / `prev.location` safely when saving in edit mode so changing sidebar language on `/family` is not overwritten by stale `draft`.
3. **AUD-P2-03 (`src/components/action-plan/action-card.tsx`, `src/app/home-air/page.tsx`):** Use location-timezone date formatting (`Intl.DateTimeFormat("en-CA", { timeZone })`) instead of UTC `new Date().toISOString().slice(0, 10)` when checking `alreadyLoggedToday` between 00:00 and 05:30 IST.
4. **AUD-P2-04 (`src/components/app-shell/app-shell.tsx`):** Expose the `EN / हिं` language toggle button in the mobile header alongside desktop sidebar and Settings; expand `strings.ts` coverage for remaining page body copy if full bilingual UI is desired (or explicitly document partial UI Hindi coverage + full Hindi AI responses).
5. **AUD-P2-05 (`.env.example` / `README.md`):** Either wire `NEXT_PUBLIC_APP_NAME` / `NEXT_PUBLIC_DEFAULT_COUNTRY` or remove unused vars from `.env.example` in Prompt 3 hygiene pass so documented env vars match code 1:1. Also note `manifest.ts` SVG-only icon limitation for legacy Android PWA install prompts.

---

## 9. Prioritized Release Hardening Plan (Prompt 2)

1. Fix **AUD-P1-01** (`rules.ts` verified Good/Satisfactory/Moderate official AQI branch) + add unit test.
2. Fix **AUD-P1-02** (`provenance-badge.tsx` combined `DEMO` + `Stale` display) + add RTL test.
3. Fix **AUD-P1-03** (strict Zod schemas in `assistant/route.ts`, external payload sanitization in `prompts.ts`, summary/nextStep safety regex hardening in `schemas.ts`) + add unit tests.
4. Fix **AUD-P1-04** (`open-meteo-aq.ts` `utc_offset_seconds` timezone-independent freshness check) + add non-IST timezone unit test.
5. Fix **AUD-P1-05** + **AUD-P2-01..03** (`Escape` & backdrop on Location modal, clear `aiResult` on location switch, preserve live `language` in `SetupWizard`, timezone-local date prefix).
6. Re-run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and full Playwright verification; record all fixes in `release/RELEASE_FIX_LOG.md`.
