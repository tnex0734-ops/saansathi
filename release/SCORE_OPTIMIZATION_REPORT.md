# Score Optimization Report — Saansathi (`96.41` Candidate)

**Branch:** `score-optimization-96-41`  
**Date:** 28 November 2026  
**Verified Local Production Build & Tests:** `eslint` (`0/0`), `tsc --noEmit` (`0`), Vitest (`7` files, `52/52` tests), `next build` (`14/14` routes), `npm audit` (`0` vulnerabilities), Playwright (`11/11` checks across 10 journeys on `http://localhost:3100`).  
*(Note: Production Vercel deployment at `https://saansathi-pi.vercel.app` was NOT modified during optimization.)*

---

## 1. Original Score Reported
- **Overall:** `96.41 / 100`

## 2. Original Category Scores
- **Code Quality:** `88`
- **Security:** `99`
- **Efficiency:** `100`
- **Testing:** `96`
- **Accessibility:** `98`
- **Problem Statement Alignment:** `100`

---

## 3. Main Code Quality Weaknesses Found
1. **Async Fetch Race & Stale Error State (`saansathi-provider.tsx`):** `fetchAir` did not abort superseded requests on rapid location/scenario switching and displayed `"Air context refreshed"` toast even on failure.
2. **Oversized Functions & Duplication (`rules.ts`, `gemini.ts`, `today-dashboard.tsx`):** `generateDeterministicPlan` spanned `310` lines with a redundant `R04`/`R04` branch; `gemini.ts` repeated the same `AssistantActionSuggestion` mapping 5 times and left several deterministic Hindi fallback fields in English; `today-dashboard.tsx` spanned `612` lines and left stale `aiResult` displayed after switching cities (`AUD-P2-01`).
3. **Unsafe Casts, Non-Null Assertions (`!`), & Unvalidated Boundaries:** `15` non-null assertions (`!`) existed across non-test `src/` files; `/api/assistant/route.ts` used `airContext as AirContextBundle`; `local-store.ts` parsed `localStorage` JSON via `as` casts without schema checks; client API consumers used `as AssistantApiResult` / `as HealthStatus` without parsing.
4. **Provider & State Bugs:** Duplicated `AbortController` fetch timeouts missed `finally` cleanup in `open-meteo-geocode.ts` and `ogd-cpcb.ts`; `parseOgdTimestamp` accepted impossible calendar dates (`32-13-2026`); `cache.ts` and `rate-limit.ts` Maps had no upper bound; `action-card.tsx` and `home-air/page.tsx` used UTC dates for `"Logged today"` (`00:00–05:30 IST` mismatch); `setup-wizard.tsx` could overwrite sidebar language changes on `/family`; `impact/page.tsx` had a default `<select>` mismatch (`"Replaced solo commute with metro / carpool"` vs `"metro / bus"`) and captured `customKm` prior to hydration.

---

## 4. Code Quality Changes Implemented
- **Async & State Reliability (`OPT-CQ-01`, `OPT-CQ-06`):** Added `AbortController` + monotonic `airRequestSeqRef` + `AbortError` suppression + conditional toast in [saansathi-provider.tsx](../src/components/providers/saansathi-provider.tsx); split [air-sources-grid.tsx](../src/components/dashboard/air-sources-grid.tsx) and [family-safety-panel.tsx](../src/components/dashboard/family-safety-panel.tsx) from [today-dashboard.tsx](../src/components/dashboard/today-dashboard.tsx) (`612` -> `265` lines) with keyed `aiState` invalidation on city/scenario change; fixed `SetupWizard` language preservation and `ImpactPage` `<select>` option + post-hydration form initialization; added timezone-aware `isSameLocalDay` in [format.ts](../src/lib/utils/format.ts) for `ActionCard` and `HomeAirPage`.
- **Decomposition & Bilingual Parity (`OPT-CQ-02`, `OPT-CQ-04`):** Decomposed [rules.ts](../src/lib/recommendations/rules.ts) into single-purpose time-block builder functions and removed dead ternary/non-null assertions; extracted `toAssistantActionSuggestion`, topic builders, `buildDataCaveat`, and `runModelWithSingleRepair` in [gemini.ts](../src/lib/ai/gemini.ts) with complete Hindi `nextStep`/`followUpQuestion`/topic copy.
- **Strict Boundaries & Shared Provider Helpers (`OPT-CQ-03`, `OPT-CQ-05`):** Eliminated all `15` non-null assertions in non-test code (`0` remaining); aligned `/api/assistant/route.ts` with `AirContextBundle` cleanly without casts and reused `buildProfileFromMinimalContext`; added Zod validation schemas in [local-store.ts](../src/lib/storage/local-store.ts) and [schemas.ts](../src/lib/ai/schemas.ts) (`AssistantApiResultSchema`, `HealthStatusSchema`); centralized provider HTTP timeout/cleanup into [fetch-json.ts](../src/lib/air-quality/fetch-json.ts) and unavailable AQI construction into [provenance.ts](../src/lib/air-quality/provenance.ts); bounded [cache.ts](../src/lib/air-quality/cache.ts) and [rate-limit.ts](../src/lib/utils/rate-limit.ts); validated OGD calendar dates in [ogd-cpcb.ts](../src/lib/air-quality/providers/ogd-cpcb.ts).

---

## 5. Testing Improvements
Expanded automated test suite from **`32/32` (`6` files)** to **`52/52` (`7` files)** + upgraded headless Chromium E2E across **10 user journeys**:
- Added [api-routes.test.ts](../src/test/api-routes.test.ts) (`3` integration tests covering `/api/health`, `/api/geocode`, `/api/air-quality` validation, PIN fallback, mocked Open-Meteo bundles, secret non-disclosure, and HTTP `429` limits).
- Added boundary, stale-fallback, bounded-eviction, corruption-recovery, repair-retry, Hindi fallback, timezone rollover, modal focus-trap, chart semantics, and abort-race tests across all existing suites (`air-quality-providers.test.ts` `9->13`, `safety-rules.test.ts` `6->8`, `ai-guardrails.test.ts` `10->12`, `impact-and-storage.test.ts` `2->6`, `ui-components.test.tsx` `3->8`).
- Full details in [TESTING_OPTIMIZATION_REPORT.md](./TESTING_OPTIMIZATION_REPORT.md).

---

## 6. Accessibility Improvements
- Added keyboard **focus trap** (`Tab` / `Shift+Tab`) and background scroll lock to `LocationPicker` dialog ([app-shell.tsx](../src/components/app-shell/app-shell.tsx)).
- Added `aria-valuetext` to `#hour-slider` and `<caption className="sr-only">` + `scope="col"` / `scope="row"` to chart data table ([hourly-trend-chart.tsx](../src/components/air-quality/hourly-trend-chart.tsx)).
- Added `aria-current="step"` and inline `role="alert"` validation feedback to [setup-wizard.tsx](../src/components/onboarding/setup-wizard.tsx).
- Synchronized `<html lang>` (`en`/`hi`) in [saansathi-provider.tsx](../src/components/providers/saansathi-provider.tsx), added `aria-controls` on disclosures, added `role="status"` loading indicator on `/ask`, and raised inline secondary action controls to `min-h-[40px]`.
- Full details in [ACCESSIBILITY_OPTIMIZATION_REPORT.md](./ACCESSIBILITY_OPTIMIZATION_REPORT.md).

---

## 7. Security Regression Results
**PASS (`0` regressions)** — Preserved CSP/security headers (`security-headers.test.ts` `2/2`), server-side API key isolation (`0` hits in `20` `.next/static` JS chunks and `0` client `process.env` reads), unsafe-claim checks extended to `dataCaveat`/`followUpQuestion`, bounded rate-limit/cache Maps, and `npm audit` `0` vulnerabilities. See [SECURITY_REGRESSION_REPORT.md](./SECURITY_REGRESSION_REPORT.md).

---

## 8. Efficiency Regression Results
**PASS (No performance regression)** — Zero new npm runtime or dev dependencies added (`package.json` and `package-lock.json` untouched). Compiled `.next/static` JS output is `20` files totaling `936.3 KB` (vs `21` files / `927.3 KB` baseline — `+9.0 KB` total across bundles for full Zod local-storage and response validation), `SaansathiProvider` value memoized cleanly, and superseded `/api/air-quality` network fetches now cancel immediately via `AbortController`.

---

## 9. Problem Statement Alignment Regression Results
**PASS (Full preservation + accuracy gains)** — Every core product invariant remains intact and reinforced: strict separation between `Official CPCB AQI`, `Station observation`, `Modelled forecast`, and `DEMO DATA — NOT LIVE`; severe outdoor exercise/active travel blocks; zero fabricated PM/CO2/% impact numbers; indoor hierarchy & ozone/plant warnings; and rule-based **Quick guidance** resilience without keys.

---

## 10. Files Modified & Added on `score-optimization-96-41`
- **Modified (`24` code/script files + `docs/BUILD_LOG.md` & `README.md`):**
  - `src/app/api/assistant/route.ts`, `src/app/ask/page.tsx`, `src/app/home-air/page.tsx`, `src/app/impact/page.tsx`, `src/app/settings/page.tsx`
  - `src/components/action-plan/action-card.tsx`, `src/components/air-quality/hourly-trend-chart.tsx`, `src/components/app-shell/app-shell.tsx`, `src/components/app-shell/location-picker.tsx`, `src/components/dashboard/today-dashboard.tsx`, `src/components/onboarding/setup-wizard.tsx`, `src/components/providers/saansathi-provider.tsx`
  - `src/lib/ai/gemini.ts`, `src/lib/ai/schemas.ts`, `src/lib/air-quality/cache.ts`, `src/lib/air-quality/normalise.ts`, `src/lib/air-quality/provenance.ts`, `src/lib/air-quality/providers/ogd-cpcb.ts`, `src/lib/air-quality/providers/open-meteo-aq.ts`, `src/lib/air-quality/providers/open-meteo-geocode.ts`, `src/lib/recommendations/rules.ts`, `src/lib/storage/local-store.ts`, `src/lib/utils/format.ts`, `src/lib/utils/rate-limit.ts`
  - `src/test/ai-guardrails.test.ts`, `src/test/air-quality-providers.test.ts`, `src/test/impact-and-storage.test.ts`, `src/test/safety-rules.test.ts`, `src/test/ui-components.test.tsx`, `scripts/playwright-regression.mjs`
  - `README.md`, `docs/BUILD_LOG.md`
- **Added (`4` source/test files + optimization reports):**
  - `src/lib/air-quality/fetch-json.ts`
  - `src/components/dashboard/air-sources-grid.tsx`
  - `src/components/dashboard/family-safety-panel.tsx`
  - `src/test/api-routes.test.ts`
  - `release/SCORE_OPTIMIZATION_BASELINE.md`, `release/EVALUATOR_SIGNAL_ANALYSIS.md`, `release/SCORE_OPTIMIZATION_AUDIT.md`, `release/TESTING_OPTIMIZATION_REPORT.md`, `release/ACCESSIBILITY_OPTIMIZATION_REPORT.md`, `release/SECURITY_REGRESSION_REPORT.md`, `release/SCORE_OPTIMIZATION_REPORT.md`, `release/SCORE_OPTIMIZATION_CHANGELOG.md`

---

## 11. Tests Introduced
`+20` new Vitest unit/integration tests (`32 -> 52` passing across `7` suites) plus `4` additional E2E check areas in `scripts/playwright-regression.mjs` (`11` named journey checks passing against `http://localhost:3100`).

---

## 12. Before-and-After Technical Verification

| Metric | Baseline (`main @ 743e735`) | Post-Optimization (`score-optimization-96-41`) |
|---|---|---|
| `npm run lint` (`eslint .`) | Passed (`0` errors, `0` warnings) | Passed (`0` errors, `0` warnings) |
| `npm run typecheck` (`tsc --noEmit`) | Passed (`0` errors) | Passed (`0` errors) |
| `npm test` (`vitest run`) | `6` files, `32/32` passed (`7.50s`) | **`7` files, `52/52` passed (`5.61s`)** |
| `npm run build` (`next build`) | `14/14` routes (`21` chunks / `927.3 KB`) | `14/14` routes (`20` chunks / `936.3 KB`) |
| `npm audit` | `0` vulnerabilities | `0` vulnerabilities |
| Playwright E2E (`playwright-regression.mjs`) | Passed (`7` checks; lacked focus-trap, Home Air checklist, `/impact` edit/undo, `/community`, reset in one run) | **Passed (`11/11` checks across all 10 journeys on `localhost:3100`, `consoleErrors: []`, `pageErrors: []`)** |
| Non-null assertions (`!`) in non-test `src/` | `15` | **`0`** |
| Client-chunk secrets / unsafe `_blank` links | `0` | **`0`** (`20` chunks scanned) |

---

## 13. Remaining Technical Weaknesses & Honest Limits
1. **Live Gemini Credentials (`GEMINI_API_KEY`):** Neither the local environment nor `https://saansathi-pi.vercel.app` currently sets `GEMINI_API_KEY`, so live Gemini API inference (`source: "gemini"`) remains unverified against Google servers in production until the key is configured.
2. **Official Composite CPCB AQI & Station Keys (`DATA_GOV_IN_API_KEY`):** No composite official CPCB AQI API feed is connected cleanly in live mode, so live screens truthfully report `Official CPCB AQI unavailable`.
3. **Ephemeral In-Memory Server Maps:** `cache.ts` and `rate-limit.ts` now bound heap growth safely, though in-memory state remains per-instance on serverless deployments (`SEC-02`; external Redis/Vercel WAF recommended for multi-instance production traffic).
4. **Partial Hindi UI Body Copy (`AUD-P2-04`):** Navigation chrome, titles, provenance badges, and deterministic/AI assistant responses support Hindi, while long static checklist/action-card copy remains English unless expanded post-MVP.
5. **No Automated Coverage `%` Reporter Installed:** `@vitest/coverage-v8` is absent from `package.json`; branch quality was inspected manually and tested via targeted cases rather than claiming an unmeasured line-coverage number.

---

## 14. Expected Evaluation Impact (With Explicit Uncertainty)
Because the external AI evaluator's rubric weights, static analyzers, and runtime probes are **proprietary and undisclosed**:
- **Expected directional impact:**
  - **Code Quality (`88` baseline):** Strongest positive movement expected due to elimination of all `15` `!` assertions, removal of unsafe `as AirContextBundle`/`as` deserialization casts, decomposition of `310`-line `rules.ts` & `612`-line `today-dashboard.tsx`, fixing the async `fetchAir` race and `ImpactPage`/`SetupWizard`/timezone state bugs, deduplication of provider fetches, and bounded server Maps.
  - **Testing (`96` baseline):** Solid upward movement expected from covering all API routes (`/api/health`, `/api/geocode`, `/api/air-quality`), provider outage/cache fallbacks, threshold edges, Zod local-storage failure cases, and full 10-journey E2E regression (`32 -> 52` meaningful tests).
  - **Accessibility (`98` baseline):** Targeted upward movement expected from `LocationPicker` keyboard focus trapping (`Tab`/`Shift+Tab`), chart `aria-valuetext` and semantic `<caption>`/`scope` table markup, `aria-current="step"`, `aria-controls`, `<html lang>` sync, and `40px+` inline controls.
  - **Security (`99`), Efficiency (`100`), Problem Alignment (`100`):** Preserved or strengthened; zero dependencies added and zero security downgrades.
- **Submission attempt limits:** Checked [SUBMISSION_BRIEF_INTAKE.md](../docs/SUBMISSION_BRIEF_INTAKE.md) and [EVALUATION_AND_SCORECARD.md](../docs/EVALUATION_AND_SCORECARD.md) — official organiser submission/attempt rules remain **Pending** in the repository, so no assumption about resubmission limits can be verified from local docs.

---

## 15. Recommendation for Next Manual Review & Resubmission
**Recommended next steps (awaiting explicit user approval before any push/deploy):**
1. Review the clean commit on branch **`score-optimization-96-41`**.
2. Confirm official hackathon submission attempt rules / limits externally (currently undocumented locally).
3. If authorized, merge or push `score-optimization-96-41` to `main`, verify Vercel auto-deploy alongside configuring `GEMINI_API_KEY` on Vercel for full live GenAI activation, and only then trigger a re-evaluation. Do **not** claim `98+` until verified by the evaluator's actual reported score.
