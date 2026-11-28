# Build Log

The implementation agent appends entries here after each milestone.

## Starter pack prepared
- Date: 26 November 2026
- Prepared: product brief, PRD, research/data strategy, AI guardrails, UX direction, architecture, implementation/QA plan, evaluation placeholders, demo video plan, submission intake, traceability, Antigravity rules and skills.
- Implementation status: not started in this workspace. This pack is an Antigravity handoff brief, not a completed application.

## Milestone 1 — Foundation, data providers, and provenance layer
- Date: 26 November 2026
- Promoted starter pack assets to repository root and configured Next.js 16.4.6 + React 19.3.1 + TypeScript strict mode + Tailwind CSS 4.3.5 + Vitest 5.1.2.
- Built typed provenance domain models (`src/types/*`) and Open-Meteo geocoding (`src/lib/air-quality/providers/open-meteo-geocode.ts`), Open-Meteo air-quality parser (`src/lib/air-quality/providers/open-meteo-aq.ts`), optional OGD/CPCB pollutant telemetry parser (`src/lib/air-quality/providers/ogd-cpcb.ts`), server TTL/stale cache (`src/lib/air-quality/cache.ts`), and explicitly labelled demo scenarios (`src/lib/air-quality/fixtures.ts`).

## Milestone 2 — Deterministic safety rules, impact proxies, and Gemini integration
- Date: 26 November 2026
- Implemented curated evidence library (`src/lib/recommendations/evidence.ts`) and recommendation catalog `R01`–`R12` (`src/lib/recommendations/library.ts`).
- Implemented deterministic safety posture evaluator and time-block planner (`src/lib/recommendations/rules.ts`) enforcing outdoor activity blocks during severe advisories and non-safe wording when official AQI is unavailable.
- Implemented server-side `@google/genai` Interactions API integration (`src/lib/ai/gemini.ts`) using `gemini-4-hydrogen` primary and `gemini-3.8-flash` fallback, structured JSON Schema output, Zod validation + allow-list filtering (`src/lib/ai/schemas.ts`), prompt-injection isolation (`src/lib/ai/prompts.ts`), and deterministic Quick guidance fallback.
- Added API routes `/api/geocode`, `/api/air-quality`, `/api/assistant`, and `/api/health` with Zod validation and sliding-window rate limiting.

## Milestone 3 — Editorial UI, PWA manifest, responsive & E2E verification
- Date: 26 November 2026
- Built mobile-first editorial app shell, bilingual (`en` / `hi`) support, 3-step onboarding wizard (no forced geolocation), Today dashboard with interactive 24h chart & accessible table toggle, Ask Saansathi chat, Home Air checklist, editable Impact proxy log, demo-labelled Community challenges, Settings & Sources inspector, local JSON export/reset, and PWA manifest (`src/app/manifest.ts`).
- Caught and resolved a 768px tablet header overflow, deduplicated demo banner phrasing, and aligned ActionCard header wrapping after real headless Chromium screenshot inspection.

## Prompt 2 — Targeted Release Hardening
- Date: 28 November 2026
- Resolved verified P1 findings `AUD-P1-01` through `AUD-P1-05` (`evaluateSafetyPosture` official AQI `0–200` handling, combined `DEMO DATA — NOT LIVE` + `Stale` provenance badge, typed `AssistantRequestSchema` + prompt sanitization + summary/nextStep claim/outdoor validation, timezone-accurate `utc_offset_seconds` Open-Meteo timestamp parsing, and `Escape` + focus restoration on `LocationPicker`).
- Triaged P2 items in `release/P2_TRIAGE.md` and documented hardening verification in `release/HARDENING_CHANGELOG.md` and `release/HARDENING_REPORT.md`, plus Playwright regression runner at `scripts/playwright-regression.mjs`.
