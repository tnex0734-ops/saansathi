# Requirements Traceability

Populate this file during implementation and after the official rubric arrives. Note: official challenge brief details remain pending in `docs/SUBMISSION_BRIEF_INTAKE.md`.

| ID | Requirement | Source (PRD / official rubric) | Screen / module | Test or proof | Demo time | Status |
|---|---|---|---|---|---|---|
| FR-01 | Manual location search works without geolocation | PRD US-01 | Setup (`src/components/app-shell/location-picker.tsx`, `/api/geocode`) | Playwright E2E + RTL `ui-components.test.tsx` | 0:12–0:28 | Verified |
| FR-02 | Data provenance and freshness are always visible | PRD US-02 | Today (`src/components/air-quality/provenance-badge.tsx`, `today-dashboard.tsx`) | `air-quality-providers.test.ts` + RTL `ui-components.test.tsx` + `scripts/playwright-regression.mjs` | 0:28–0:45 | Verified |
| FR-03 | Forecast is never labelled official CPCB AQI | Safety | `open-meteo-aq.ts`, `ogd-cpcb.ts`, `provenance.ts` | `air-quality-providers.test.ts` | 0:28–0:45 | Verified |
| FR-04 | Time-based family plan is generated from allowed rules | PRD US-03 | Today (`src/lib/recommendations/rules.ts`, `action-card.tsx`) | `safety-rules.test.ts` + `scripts/playwright-regression.mjs` | 0:45–1:10 | Verified |
| FR-05 | Severe official alert blocks unsafe active-outdoor actions | Safety | `src/lib/recommendations/rules.ts` | `safety-rules.test.ts` + Playwright severe demo E2E | 0:45–1:10 | Verified |
| FR-06 | Gemini output is schema-validated and allow-listed | PRD US-04 | `src/lib/ai/schemas.ts`, `prompts.ts`, `gemini.ts`, `/api/assistant` | `ai-guardrails.test.ts` + `scripts/playwright-regression.mjs` | 1:10–1:28 | Verified |
| FR-07 | Useful fallback exists without Gemini key | PRD US-04 | `src/lib/ai/gemini.ts`, `/ask` | `ai-guardrails.test.ts` + Playwright `/ask` E2E | 1:10–1:28 | Verified |
| FR-08 | Indoor source-control guidance is available | PRD US-05 | Home Air (`src/app/home-air/page.tsx`, `library.ts`) | `safety-rules.test.ts` + Playwright `/home-air` | 0:45–1:10 | Verified |
| FR-09 | Impact counters use transparent behaviour proxies | PRD US-07 | Impact (`src/app/impact/page.tsx`, `impact.ts`) | `impact-and-storage.test.ts` + Playwright `/impact` | 1:28–1:48 | Verified |
| FR-10 | Seeded community data is labelled demo | PRD US-08 | Community (`src/app/community/page.tsx`, `library.ts`) | `ui-components.test.tsx` + Playwright `/community` | 1:28–1:48 | Verified |
| FR-11 | Local data can be reset | Privacy | Settings (`src/app/settings/page.tsx`, `local-store.ts`) | `impact-and-storage.test.ts` + Playwright reset E2E | Settings | Verified |
| NFR-01 | Mobile responsive and keyboard accessible | PRD | `app-shell.tsx`, `globals.css`, all routes | Playwright at 360px, 375px, 768px, 1280px + Tab check | All | Verified |
