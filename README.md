# Saansathi

**Your family’s everyday guide to cleaner air.**

Saansathi is a mobile-first, GenAI-powered family and community air-action planner built with Next.js App Router, TypeScript, Tailwind CSS, and the Google GenAI Interactions API (`@google/genai`). It translates local air-quality context and everyday household routines into clear, evidence-linked daily decisions—while keeping deterministic safety rules authoritative, data provenance unambiguous, and impact counters honest.

---

## 1. The Real-World Problem

During severe winter smog and high-pollution episodes, public dashboards usually show raw numbers or single city averages without explaining what a household should actually change today:

- Raw pollutant concentrations (`µg/m³`) are frequently confused with composite India National AQI (`CPCB AQI`), and gridded atmospheric forecasts are often presented without resolution or freshness caveats.
- Families still lack practical, time-bound answers for daily trade-offs: when to avoid outdoor school runs or morning exercise, how to vent cooking smoke safely when outdoor air is poor, and which low-cost steps matter before buying equipment.
- Generic chatbots can fabricate statistics (`"% safer"`, `"grams of PM avoided"`), invent AQI scores when official feeds are absent, or promote unverified devices such as ozone generators or plants-as-purifiers.

## 2. The Solution

Saansathi pairs a **deterministic, evidence-linked safety engine** with **optional server-side Gemini personalisation** and **strict air-data provenance**:

1. **Routine-aware daily planning (`/`):** Captures city/PIN, commute mode, morning/midday/evening windows, cooking fuel, kitchen exhaust setup, purifier availability, budget band, language (`English` / `हिन्दी`), and an optional broad extra-caution flag—never names, addresses, or medical diagnoses.
2. **Safety gates first, GenAI second:** A rule-based engine checks official advisory posture, freshness, and budget constraints to determine allowed recommendation IDs (`R01`–`R12`) *before* Gemini drafts plain-language explanations or Q&A responses.
3. **Full no-key & outage resilience:** Works out of the box using live Open-Meteo forecasts (zero key required), explicitly labelled built-in demo scenarios, and deterministic **Quick guidance** fallback whenever `GEMINI_API_KEY` is absent or unavailable.

---

## 3. Core Features

- **Manual Location & Privacy-First Onboarding (`/`, `/family`):** City, locality, and 6-digit Indian PIN prefix search via `/api/geocode`, plus optional coarse browser geolocation (`~0.001°` rounded) without forcing location permissions.
- **Today Dashboard (`/`):** Separates **Official CPCB AQI**, **Station telemetry (pollutant-specific)**, and **Modelled context (Open-Meteo CAMS)** with distinct visual badges (`Official CPCB AQI`, `Station observation`, `Modelled forecast`, `DEMO DATA — NOT LIVE`, `Stale`, `Unavailable`), an interactive 24-hour trend chart with an accessible HTML data-table toggle, and labelled demo scenarios (`demo_severe_delhi`, `demo_moderate_haze`, `demo_stale_outage`).
- **Ask Saansathi (`/ask` & `/api/assistant`):** Context-grounded family Q&A backed by server-side safety recomputation, urgent medical-symptom escalation detection, strict schema validation, and deterministic fallback.
- **Home Air (`/home-air`):** Three-tier household checklist structured around *Source control → Safe ventilation → Supplemental HEPA filtration*, including explicit warnings against ozone generators, ionisers, and claiming houseplants replace room air filtration.
- **Impact Log (`/impact`):** Editable local behaviour-proxy tracker (`outdoorBlocksRescheduled`, `vehicleKmAvoided`, `indoorSourceActionsCompleted`, `cleanAirRoutineCompletions`, `communityActionsCompleted`) with transparent formula documentation and zero fabricated health or emissions claims.
- **Community Benchmarks (`/community`):** Seeded local clean-air challenges permanently labelled **`DEMO COMMUNITY BENCHMARKS — SEEDED DATA`**.
- **Settings & Sources (`/settings`):** Live server provider status via `/api/health`, latest upstream diagnostics, direct reference links ([evidence.ts](./src/lib/recommendations/evidence.ts)), local JSON export, and two-step full data reset.

---

## 4. How the Personalised Air-Action Planner Works

```text
1. Household Profile (localStorage) + Location Selection (/api/geocode)
         │
         ▼
2. Air Context Bundle (/api/air-quality)
   ├── Official CPCB AQI record (available vs explicitly unavailable)
   ├── Optional India OGD / CPCB pollutant telemetry (when DATA_GOV_IN_API_KEY set)
   └── Open-Meteo / Copernicus CAMS hourly & current µg/m³ forecast (UTC offset aware)
         │
         ▼
3. Deterministic Engine (src/lib/recommendations/rules.ts)
   ├── evaluateSafetyPosture() -> severe_advisory | high_pollution_caution | elevated_trend | unverified_conditions
   ├── Blocks strenuous outdoor exercise, school sports & active commute when official AQI is severe
   └── Filters allowed library items R01–R12 and ranks time-window actions
         │
         ▼
4. Optional AI Explanation (/api/assistant)
   ├── Server recomputes deterministic allow-list from request context
   ├── Invokes Gemini server-side (if GEMINI_API_KEY set) OR returns deterministic Quick guidance
   └── Zod schema + safety guardrail filter rejects ungrounded claims/actions
```

---

## 5. AI Architecture

- **SDK & Models:** Uses the official `@google/genai` SDK (`client.interactions.create` with `store: false` and structured JSON Schema output) inside [gemini.ts](./src/lib/ai/gemini.ts). Configured via `GEMINI_MODEL` (`gemini-4-hydrogen` default) with `GEMINI_FALLBACK_MODEL` (`gemini-3.8-flash` default).
- **Authoritative Guardrails:**
  - `POST /api/assistant` ([route.ts](./src/app/api/assistant/route.ts)) validates inbound payloads with strict Zod schemas (`AssistantRequestSchema`) and recomputes `generateDeterministicPlan` server-side so callers cannot tamper with `allowedRecommendationIds`.
  - [prompts.ts](./src/lib/ai/prompts.ts) strips control/bidi characters and angle brackets (`sanitizeUntrustedText`) from questions, location labels, and station names, isolating external inputs with explicit XML-style delimiters (`<user_question>`, `<supplied_air_data>`, `<external_location_label>`, `<external_station_name>`).
  - [schemas.ts](./src/lib/ai/schemas.ts) validates returned JSON, drops unapproved `recommendationId` / `evidenceId` entries, enforces negation-aware checks for banned claims (`% exposure reduction`, `g/kg PM`, `CO2 saved`, ozone/plant myths, hallucinated CPCB AQI) and unsafe outdoor advice across `summary`, `nextStep`, and `actions`, and runs one automatic repair attempt before falling back to deterministic **Quick guidance**.
- **Optional Integration:** Gemini is strictly optional. Without `GEMINI_API_KEY`, Saansathi never fails silently or fakes AI output—it serves rule-based **Quick guidance** cleanly labelled by source.

---

## 6. Air-Quality Data Provenance

Saansathi treats every air-quality source according to strict domain boundaries in [AGENTS.md](./AGENTS.md) and [DATA & SAFETY RULES](./.agents/rules/data-and-safety.md):

| Provenance Kind | Upstream Source | Meaning & UI Label | Explicit Boundary |
|---|---|---|---|
| **Official CPCB AQI** (`official_aqi`) | Verified official bulletin / fixture | `Official CPCB AQI` or `Official CPCB AQI unavailable` | Never synthesized from US AQI, European AQI, Open-Meteo, or single raw pollutant concentrations. |
| **Station Telemetry** (`station_observation`) | Optional India OGD (`api.data.gov.in`) | `Station observation` / `Station · Stale` / `Station · Suspect value` | Raw point-monitor concentrations; explicitly annotated *not a composite official CPCB AQI*. |
| **Modelled Forecast** (`model_forecast`) | Open-Meteo Air Quality API (Copernicus CAMS) | `Modelled forecast` / `Forecast · Stale` | Gridded atmospheric forecast (`~45 km global / ~11 km European`); used for relative timing context only. Timestamps convert to UTC via provider `utc_offset_seconds` + IANA fallback. |
| **Demo Fixture** (`demo_fixture`) | Built-in deterministic fixtures | `DEMO DATA — NOT LIVE` (paired with `Stale` / `Suspect value` when applicable) | Selected explicitly via scenario switcher; never used to disguise live API outages (`HTTP 500` shows an explicit retry alert). |

---

## 7. Technology Stack & System Architecture

- **Framework & UI:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.1`, TypeScript `^5.8.3` (`strict`, `noUncheckedIndexedAccess`), Tailwind CSS `4.3.5`, `lucide-react` `1.81.0`
- **Validation & AI:** Zod `4.6.7`, `@google/genai` `3.6.1`
- **Testing & QA:** Vitest `5.1.2`, React Testing Library (`@testing-library/react`), `jsdom`, ESLint `9.39.0`, `playwright-core` `^1.56.0` (headless Chromium regression script)

```text
saansathi/
├── .agents/                  # Workspace safety, UX, QA, and Gemini skills & rules
├── .github/workflows/ci.yml  # GitHub Actions CI (lint, typecheck, test, build)
├── docs/                     # Brief, PRD, architecture, guardrails, traceability, build log
├── public/brand/             # Brand mark SVG
├── release/                  # Release audits, P2 triage, hardening changelog & readiness reports
├── scripts/                  # Playwright keyboard & hardening E2E script
└── src/
    ├── app/                  # App Router pages, manifest.ts, API routes (/geocode, /air-quality, /assistant, /health)
    ├── components/           # Dashboard, setup wizard, app shell, location picker, action cards, trend chart, provenance badge
    ├── lib/                  # Deterministic rules/evidence/library, AI schemas/prompts/client, AQ providers, local store
    ├── test/                 # Vitest + RTL test suites (28 tests)
    └── types/                # Shared TypeScript contracts
```

---

## 8. Local Installation & Environment Variables

### Setup
```bash
npm ci
cp .env.example .env.local
npm run dev
```
Open `http://localhost:3000`. Production mode:
```bash
npm run build
npm run start
```

### Environment Configuration (All Optional, Server-Side Only)

See [.env.example](./.env.example). No credentials are required to run Saansathi locally or in CI. Never prefix API keys with `NEXT_PUBLIC_`.

| Variable | Required | Default | Purpose & Missing Behaviour |
|---|---|---|---|
| `GEMINI_API_KEY` | Optional | *(unset)* | Enables live Gemini responses via `POST /api/assistant`. When unset, Saansathi serves rule-based **Quick guidance**. |
| `GEMINI_MODEL` | Optional | `gemini-4-hydrogen` | Primary Gemini model identifier used on the server. |
| `GEMINI_FALLBACK_MODEL` | Optional | `gemini-3.8-flash` | Secondary Gemini model used if the primary model fails schema/safety checks or errors. |
| `DATA_GOV_IN_API_KEY` | Optional | *(unset)* | Enables optional server-side polling of India OGD/CPCB pollutant records. When unset, Open-Meteo forecasts and demo modes operate normally. |
| `DATA_GOV_IN_RESOURCE_ID` | Optional | `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` | Resource identifier for India OGD station pollutant telemetry. |

For Vercel deployments, add `GEMINI_API_KEY` (and optionally `DATA_GOV_IN_API_KEY`) strictly in Vercel **Project Settings → Environment Variables** for Preview/Production environments, leaving `.env.local` out of Git.

---

## 9. Verification & Test Commands

```bash
npm run lint        # ESLint across workspace
npm run typecheck   # TypeScript strict mode (tsc --noEmit)
npm test            # Vitest + React Testing Library (5 suites, 28 tests)
npm run build       # Production Next.js build (14 routes)
npm audit           # npm vulnerability audit
```

Against a running production server (`npm run start -- -p 3100`), run the headless Chromium regression suite:
```bash
node scripts/playwright-regression.mjs
```
*(Requires local Chrome/Chromium or `CHROME_PATH` pointing to a Chromium binary.)*

---

## 10. Safety, Privacy & Current Limitations

### Safety & Privacy Principles
- **No medical diagnosis or prescribing:** Informational household planning tool only; severe breathing/chest symptoms trigger an explicit urgent-care escalation banner.
- **Evidence-linked indoor guidance:** References WHO (2021 & Oct 2024), US EPA Home Air Cleaner guide, NCDC/MoHFW, and CPCB AQI documentation. Never recommends ozone generators, ionisers, or houseplants as room-air purifiers.
- **Honest impact tracking:** Tracks countable behaviour proxies (`outdoorBlocksRescheduled`, user-entered `vehicleKmAvoided`, `indoorSourceActionsCompleted`, `cleanAirRoutineCompletions`, `communityActionsCompleted`)—no fabricated disease-prevention percentages, PM mass reductions, or CO2 savings.
- **Local-first storage:** Routine settings, action logs, and chat turns persist strictly in browser `localStorage` (`saansathi.*`) with JSON export and two-step reset controls on `/settings`.

### Current Limitations
- Live mode surfaces **Official CPCB AQI unavailable** unless a verified composite official CPCB AQI feed is connected in future releases.
- Live Gemini generation requires a valid server-side `GEMINI_API_KEY`; automated unit tests verify Gemini orchestration with a mocked SDK client alongside live testing of the deterministic fallback path.
- Local-first `localStorage` data is scoped per browser/device (no cloud accounts or server database in the MVP).
- Community challenge benchmark totals are seeded demonstration fixtures permanently labelled as demo data.
- Detailed product/release documentation lives in [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md), [docs/AI_BEHAVIOUR_AND_GUARDRAILS.md](./docs/AI_BEHAVIOUR_AND_GUARDRAILS.md), [docs/RESEARCH_AND_DATA.md](./docs/RESEARCH_AND_DATA.md), [docs/REQUIREMENTS_TRACEABILITY.md](./docs/REQUIREMENTS_TRACEABILITY.md), and the [release/](./release/) directory.
