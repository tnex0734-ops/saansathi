# Evaluator Signal Analysis — Saansathi

**Baseline score:** `96.41 / 100` *(category weights proprietary and not supplied; not assumed equal)*  
**Goal:** Improve defensible engineering quality toward `98+` strictly through verified improvements in the weakest categories (`Code Quality: 88`, `Testing: 96`, `Accessibility: 98`) while preserving `Security: 99`, `Efficiency: 100`, and `Problem Statement Alignment: 100`.

---

## 1. Code Quality (`88 / 100` — Primary Bottleneck)

### Observed Evidence in Source
1. **Oversized multi-responsibility modules:** `today-dashboard.tsx` (`612` lines), `rules.ts` (`541` lines with `310`-line `generateDeterministicPlan`), `setup-wizard.tsx` (`493` lines), and `gemini.ts` (`385` lines) bundle orchestration, state transitions, mapping, and inline fallback construction together.
2. **Async race & state bugs:** `saansathi-provider.tsx` (`fetchAir`) lacks `AbortController`/sequence guarding, notifies `"Air context refreshed"` even on failure, and `impact/page.tsx` initializes controlled `<select>` state to an unmatched option value (`"Replaced solo commute with metro / carpool"`) before hydration.
3. **Duplicated transformations & boilerplate:**
   - 5 duplicated `AssistantActionSuggestion` mapping blocks in `gemini.ts` + repeated timeout/`AbortController` `fetch` blocks across `open-meteo-aq.ts`, `open-meteo-geocode.ts`, and `ogd-cpcb.ts`.
   - Duplicated UTC `"todayPrefix"` date-prefix checks in `action-card.tsx` and `home-air/page.tsx` (failing during `00:00–05:30 IST`).
   - Duplicated unavailable `OfficialAqiRecord` construction in `normalise.ts` and `ask/page.tsx`.
   - Dead branch in `rules.ts:468` (`profile.purifierAvailability === "hepa_available" ? "R04" : "R04"`).
4. **Unsafe TypeScript assertions & unvalidated boundaries:** `airContext as AirContextBundle` in `/api/assistant/route.ts`, unvalidated JSON casts in `local-store.ts`, `as HealthStatus` / `as AssistantApiResult` API fetch casts, and `15` non-null assertions (`!`) across non-test code (`hourly-trend-chart.tsx`, `today-dashboard.tsx`, `rules.ts`, `ask/page.tsx`, `setup-wizard.tsx`, `open-meteo-geocode.ts`).
5. **Unbounded state & calendar validation gaps:** Unbounded in-memory Maps (`cache.ts`, `rate-limit.ts`), `parseOgdTimestamp` missing calendar date validation (`32-13-2026`), and stale `aiResult` / `language` draft sync issues (`today-dashboard.tsx`, `setup-wizard.tsx`).

### Engineering Improvements & Regression Risk
- Decompose `rules.ts`, `gemini.ts`, and `today-dashboard.tsx` cleanly while preserving public exports and test selectors.
- Replace unsafe `as` and `!` patterns with Zod validation (`local-store.ts`, `AirContextSchema` matching `AirContextBundle`) and explicit null guards.
- Fix async race condition with `AbortController` + request sequence guard (`saansathi-provider.tsx`), `impact/page.tsx` controlled option + post-hydration state, and timezone-aware `isSameLocalDay`.
- **Expected direction:** **Substantial upward lift** in Code Quality (`88` -> meaningfully higher maintainability, type safety, state correctness, and modularity).

---

## 2. Testing (`96 / 100` — High-Value Gap)

### Observed Evidence in Source
- Existing `32` Vitest tests cover core safety gates, Open-Meteo DST/offset parsing, fallback errors, security headers, and basic UI badges.
- **Verified untested production code paths:**
  - Zero unit/integration tests for `GET /api/air-quality`, `GET /api/geocode`, `GET /api/health`.
  - Zero tests for `normalise.ts` (`getAirContextBundle` cache hits, upstream failure -> stale downgrade, complete cold outage), `cache.ts` (TTL transition & eviction), `open-meteo-geocode.ts` (PIN prefix match, offline preset fallback), and `rate-limit.ts` window expiry.
  - Missing boundary assertions in `rules.ts` (`findBestVentilationWindow`, CPCB threshold edges `50/51/100/101/200/201/300/301/400/401`, modelled `>= 150 µg/m³` active-travel gate, `solid_fuel_mixed`, `hepa_available`) and `ai-guardrails` (`dataCaveat`/`followUpQuestion` claim checks, repair-retry success on attempt 2, Hindi fallback paths).
  - Limited UI integration tests (`3` tests in `ui-components.test.tsx`; no RTL coverage of `LocationPicker`, `HourlyTrendChart`, `ImpactPage`, `SetupWizard`, or `AppShell` focus trap).
  - `scripts/playwright-regression.mjs` did not yet assert `Home Air`, `/ask` medical escalation, `/impact` edit/undo, `/community`, `/settings` reset, or modal `Tab` focus trapping in one run.

### Engineering Improvements & Verification
- Add focused tests targeting every real branch and boundary above without testing trivial mocks or loosening existing assertions.
- **Expected direction:** **Strong upward lift** toward `99+`.

---

## 3. Accessibility (`98 / 100` — Targeted Polish)

### Observed Evidence in Source
- Contrast, landmarks, skip link, reduced-motion CSS, and `Escape` dismissal already pass cleanly.
- **Remaining concrete WCAG 2.2 / screen-reader gaps:**
  - `AppShell` (`role="dialog"`, `aria-modal="true"`) lacks a keyboard **focus trap** (`Tab` / `Shift+Tab` escapes behind backdrop) and scroll lock.
  - `HourlyTrendChart` `#hour-slider` lacks `aria-valuetext` (reads index `0..23` instead of hour + µg/m³), and the accessible HTML table lacks `<caption>` and `scope="col"` / `scope="row"`.
  - `SetupWizard` step indicator buttons lack `aria-current="step"` and inline `role="alert"` step-error text.
  - `ActionCard`, `TodayDashboard`, and `ImpactPage` disclosure toggles (`aria-expanded`) lack `aria-controls`; `AskPage` lacks a loading `role="status"` announcement; `SaansathiProvider` does not sync `<html lang="hi">`; and minor inline button targets (`min-h-[34px]`/`36px`) can consistently reach `min-h-[40px]` without hurting layout.

### Engineering Improvements & Verification
- Fix each semantic/focus-trap gap in place and verify via both React Testing Library keyboard assertions and live Playwright keyboard checks.
- **Expected direction:** **Refined toward `100`**.

---

## 4. Protected Categories (`99–100`)

| Category | Current | Protection Strategy | Regression Tests |
|---|---|---|---|
| **Security** | `99` | Preserve `next.config.ts` CSP (`'unsafe-eval'` disallowed) & headers, server-only `GEMINI_API_KEY` / `DATA_GOV_IN_API_KEY`, server-side safety recomputation, tightened `dataCaveat`/`followUpQuestion` validation, bounded cache/rate-limit Maps, `npm audit` clean. | `security-headers.test.ts`, `ai-guardrails.test.ts`, client bundle secret check |
| **Efficiency** | `100` | Avoid adding runtime npm dependencies, keep lightweight SVG chart + RSC static shell + small bounded helpers, avoid heavy abstraction layers or extra client effects, verify chunk sizes and build output do not regress. | `next build` chunk byte comparison + Playwright timing check |
| **Problem Alignment** | `100` | Preserve every core user journey, provenance distinction (`official_aqi` vs `station_observation` vs `model_forecast` vs `demo_fixture`), safety blocking, honest proxy impact limits, and zero-chatbot-bloat principle. | All 32+ regression tests + full 10-journey Playwright suite |
