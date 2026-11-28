# Implementation, QA, and Release Plan

## Phase 0 — Challenge alignment
- Read all project documents and official submission brief.
- Extract each judging criterion into a traceability table.
- Mark requirements as must-have, differentiator, evidence, demo proof, or post-MVP.
- Do not assume the score rubric; update `EVALUATION_AND_SCORECARD.md` when the organiser provides it.

## Phase 1 — Foundation
- Create a clean Next.js TypeScript app with strict mode and styling tokens.
- Add app shell, responsive navigation, brand assets, global states, theme, and page routes.
- Establish typed domain models and Zod schemas.
- Create README, `.env.example`, `.gitignore`, lint/typecheck/test/build scripts.

**Exit gate:** application runs; shell and all routes render on mobile and desktop; no console errors.

## Phase 2 — Air-quality data and provenance
- Implement Open-Meteo geocoding + air-quality forecast adapter.
- Add optional data.gov.in OGD/CPCB pollutant adapter behind an environment key.
- Attach provenance, timestamp, timezone, quality, and resolution to each reading.
- Design observed/modelled/demo/stale/error states.
- Do not derive official CPCB AQI from incomplete pollutant values.

**Exit gate:** provider parser tests pass; UI never mislabels data; demo fixtures carry a visible watermark.

## Phase 3 — Household setup and recommendation engine
- Build short onboarding for location and household routines.
- Store profile locally and provide edit/reset controls.
- Implement a curated recommendation library with evidence IDs.
- Implement deterministic rule selection for official advisories, forecast trends, indoor sources, and commute routines.
- Create the daily time-block plan and no-data fallback.

**Exit gate:** test every recommendation guardrail, including a severe-AQI scenario where outdoor active travel is blocked.

## Phase 4 — GenAI assistant
- Integrate `@google/genai` server-side.
- Use `gemini-4-hydrogen` as configurable default and `gemini-3.8-flash` as configurable fallback unless current official docs or project access require a change.
- Use structured responses, Zod parse, recommendation allow-list, prompt hardening, error handling, and deterministic fallback.
- Add contextual Q&A and suggested prompts.

**Exit gate:** test invalid JSON, made-up recommendation IDs, missing data, stale data, API timeout, rate limit, and no-key mode.

## Phase 5 — Indoor air, impact, and community
- Build simple home-air checklist and practical guidance.
- Add action log and proxy-only impact counters with “How we count this” disclosure.
- Build a community challenge view with clearly marked seeded/demo data.
- Ensure no false claims about actual neighbourhood AQI change or health outcomes.

**Exit gate:** each metric can be traced to an explicit user action and formula; demo counts are labelled.

## Phase 6 — Product polish and accessibility
- Visual QA at phone, tablet, and desktop breakpoints.
- Review type hierarchy, spacing, contrast, loading states, charts, focus states, and keyboard use.
- Remove generic filler, duplicated content, dead controls, placeholders, console warnings, and unnecessary decoration.
- Check reduced motion and screen reader labels.

**Exit gate:** critical flows are usable on small screens; WCAG-oriented accessibility review completed.

## Phase 7 — Submission and release
- Complete requirements traceability and scorecard using official rubric.
- Add source attribution, privacy note, limitations, architecture, setup, and demo instructions to README.
- Record demo using the script in `DEMO_VIDEO_PLAN.md`.
- Run lint, typecheck, all tests, production build, dependency audit, secret scan, and manual smoke test.
- Prepare conventional commits and push only after repo permission is explicit.
- Confirm deployment works and the demo URL is public or accessible to judges.

## Required automated tests
1. Open-Meteo payload parsing and missing pollutant values.
2. OGD/CPCB pollutant parsing, station timestamps, abnormal/missing values.
3. Correct `kind` labelling and no silent provider substitution.
4. Stale-data behaviour and timezone-safe time blocks.
5. CPCB AQI labels only when an official/valid CPCB index exists.
6. Severe-advisory rule blocks outdoor strenuous/active-commute actions.
7. No AQI forecast -> no false “safe” label.
8. Recommendation IDs/evidence IDs allow-list validation.
9. Impact counters never convert proxies to health or emissions claims.
10. Gemini invalid response / timeout / missing key fallback.
11. Local profile storage/reset and no secret leakage in client bundles.
12. Keyboard navigation and responsive smoke tests for all core journeys.

## Manual QA checklist
- First-time user can complete setup without granting geolocation.
- Location change refreshes data and plan.
- Data cards show source and freshness without opening settings.
- A stale station reading does not look current.
- A forecast is visibly marked as modelled.
- User with no purifier receives free/low-cost source-control actions first.
- User who commutes by two-wheeler receives practical alternatives without an unsafe walking suggestion during a severe alert.
- Chat answer says “I can’t verify” when data is missing.
- Community seed content says demo.
- Impact copy describes proxies, not health benefits.
- Reset removes locally stored profile and action data.
- No dead buttons, lorem ipsum, or broken navigation.
