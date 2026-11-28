# Testing Optimization Report — Saansathi

**Branch:** `score-optimization-96-41`  
**Date:** 28 November 2026  
**Baseline test suite:** `6` files, `32/32` tests passed  
**Post-optimization test suite:** `7` files, `52/52` tests passed (`npm test`, exit `0`, `5.61s`)

---

## 1. Test Gaps Identified in Baseline

Although baseline `32` tests covered core safety rules, Open-Meteo offset parsing, and basic AI fallback/headers, inspection revealed key production code paths with zero or minimal test coverage:
1. **Unverified HTTP API Route Handlers:** Zero automated unit/integration tests for `GET /api/health`, `GET /api/geocode`, and `GET /api/air-quality`.
2. **Provider Orchestration & Cache/Limiter Mechanics:** Zero tests for `normalise.ts` (`getAirContextBundle` cache hits, stale downgrade on upstream outage, cold outage failure surface), bounded eviction/expiry in `cache.ts`, `searchLocations` offline fallback, OGD invalid calendar date rejection, and `rate-limit.ts` sliding-window recovery.
3. **Threshold & Routine Variants:** Missing CPCB threshold boundary checks (`50/51/101/200/201/400/401`), modelled `PM2.5 >= 150` fallback outdoor blocks, `findBestVentilationWindow` behavior, and `solid_fuel_mixed` / `hepa_available` branches in `rules.ts`.
4. **AI Guardrail Edge Cases:** Unverified fenced Markdown JSON repair success (`Attempt #2`), unsafe claims inside `dataCaveat`/`followUpQuestion`, Hindi deterministic fallback fields, and `free_only` suppression of `R09`.
5. **Client State, Timezone & Interactive UI:** Uncovered UTC-vs-IST (`00:00–05:30 IST`) `"Logged today"` boundary, corrupted `localStorage` Zod recovery, `LocationPicker` modal keyboard `Tab`/`Shift+Tab` focus trap, `HourlyTrendChart` table semantics/slider `aria-valuetext`, `ImpactPage` hydration & edit/undo, and `SaansathiProvider` async race abort protection.

---

## 2. Automated Suite Expansion (`32` -> `52` Passing Tests)

| Test Suite | Before | After | New Assertions Added |
|---|---:|---:|---|
| [api-routes.test.ts](../src/test/api-routes.test.ts) *(new)* | `0` | `3` | `GET /api/health` flags without key leakage; `GET /api/geocode` <2-char `400`, India-first sort, PIN `110001` fallback, `429`; `GET /api/air-quality` coord `400`, demo payloads, mocked live bundle, `429`. |
| [air-quality-providers.test.ts](../src/test/air-quality-providers.test.ts) | `9` | `13` | OGD invalid date rejection (`32-13-2026`, `31-02-2026`, `NA`), cross-city station isolation, `normalizeUnit("μg/m3")`, TTL expiry -> stale cache preservation, bounded `MAX_SERVER_CACHE_ENTRIES` eviction, `normalise.ts` stale downgrade & cold outage, offline geocoding fallback. |
| [safety-rules.test.ts](../src/test/safety-rules.test.ts) | `6` | `8` | Exact CPCB AQI thresholds (`50/51/101/200/201/400/401`), high modelled PM2.5 (`165 µg/m³`) outdoor blocking without official AQI, `findBestVentilationWindow` (`isVerifiedSafe === false`), and `solid_fuel_mixed` / `hepa_available` plan generation. |
| [ai-guardrails.test.ts](../src/test/ai-guardrails.test.ts) | `10` | `12` | Blocking unsafe claims/outdoor prompts in `dataCaveat` and `followUpQuestion`, fenced JSON single repair-retry recovery (`2` calls, primary model preserved, deduplicated `evidenceIds`), `free_only` `R09` exclusion, Hindi fallback copy, unverified `"cannot verify"` response. |
| [impact-and-storage.test.ts](../src/test/impact-and-storage.test.ts) | `2` | `6` | Corrupted JSON & out-of-range field recovery in `local-store.ts`, minimal <-> full profile symmetry, UTC vs `Asia/Kolkata` (`19:00Z` vs `00:30 IST`) day boundary (`isSameLocalDay`), and sliding-window `checkRateLimit` reset. |
| [ui-components.test.tsx](../src/test/ui-components.test.tsx) | `3` | `8` | `SetupWizard` empty-location `role="alert"` + sidebar language preservation on save, `HourlyTrendChart` `aria-valuetext` + table `<caption>`/`scope`, `AppShell` `Tab`/`Shift+Tab` modal focus trap + `Escape`, `ImpactPage` hydration + log/edit/undo, and `SaansathiProvider` `AbortController` race cancellation + stale AI card clearing. |
| [security-headers.test.ts](../src/test/security-headers.test.ts) | `2` | `2` | Existing CSP & HTTP security header checks preserved cleanly. |

---

## 3. End-to-End Playwright Suite Expansion (`scripts/playwright-regression.mjs`)

Executed locally against `npm run start -- -p 3100` (`task-1346`, exit `0`, `consoleErrors: []`, `pageErrors: []`), verifying all **10 critical user journeys**:
1. Family onboarding (`SetupWizard`) without forcing geolocation.
2. Live `Delhi` search & `Mumbai` location switch (`LocationPicker` `Shift+Tab` focus trap, `Escape` dismissal, focus restoration on `375×812` & `1280×800`).
3. Live dashboard provenance (`Modelled`, `Official CPCB AQI unavailable`), chart `"Data table"` (`table caption`) <-> `"Show chart"`.
4. `demo_stale_outage` (`DEMO DATA — NOT LIVE` + `Stale`) and `demo_severe_delhi` (`432 Severe`, `Blocked: active outdoor commute`).
5. Expanding daily plan `ActionCard` (`aria-expanded="true"`) & AI fallback guidance.
6. `/home-air` ozone (`R10`), houseplant disclaimers, and logging an indoor checklist item (`Logged today`).
7. `/ask` contextual Q&A fallback (`Quick guidance`) & malformed API `HTTP 400` check.
8. `/impact` `"How we count this"` formulas disclosure, quick commute log (`16 km`), inline edit (`21 km`), and `Undo`.
9. `/community` `DEMO COMMUNITY BENCHMARKS — SEEDED DATA` banner & local challenge logging.
10. Simulated `HTTP 500` outage alert recovery (`"Retry live fetch"`) and `/settings` two-step confirmed local data reset back to onboarding.

---

## 4. Test Quality & Determinism Safeguards
- No live third-party credentials or external API calls are depended on in Vitest (`fetch` and `GeminiInteractionsClient` are cleanly stubbed at module/global boundaries with `vi.unstubAllGlobals()` and `vi.unstubAllEnvs()` in `afterEach`).
- Coverage tool note: `@vitest/coverage-v8` / `istanbul` is not installed in `package.json` and was not added unnecessarily per project dependency discipline.
