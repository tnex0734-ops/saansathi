# Hardening Report — Saansathi Release Candidate (Prompt 2)

**Report date:** 28 November 2026  
**Baseline audit reference:** [RELEASE_AUDIT.md](./RELEASE_AUDIT.md)  
**Detailed changelog:** [HARDENING_CHANGELOG.md](./HARDENING_CHANGELOG.md)  
**P2 triage:** [P2_TRIAGE.md](./P2_TRIAGE.md)

---

## 1. Executive Verdict

**Verdict: GO FOR GITHUB PREPARATION (Prompt 3)**

All five verified P1 findings (`AUD-P1-01` through `AUD-P1-05`) have been fixed incrementally without redesigning screens, disabling checks, adding runtime dependencies, or breaking existing live/demo/outage functionality. After the final edit, ESLint (`0` errors/warnings), TypeScript strict checking (`0` errors), Vitest (`28/28` tests across 5 suites), Next.js production build (`14/14` routes), `npm audit` (`0` vulnerabilities across `617` dependencies), client-bundle secret scanning (`0` leaked keys), and live Playwright headless Chromium regression checks (`375x812` mobile and `1280x800` desktop against `next start -p 3100`) all passed with zero browser console or page errors.

---

## 2. Five P1 Findings and Their Resolution

| Audit ID | Finding Summary | Resolution Implemented | Verification |
|---|---|---|---|
| **AUD-P1-01** | `evaluateSafetyPosture` in `src/lib/recommendations/rules.ts` fell through to `"Official CPCB AQI unavailable — modelled trend for planning only"` when `officialAqi.status === "available"` with verified AQI `0–200` (`Good`, `Satisfactory`, `Moderate`). | Added finite `0–1000` validation and an explicit `hasFreshOfficial` branch handling `Good`, `Satisfactory`, and `Moderate` AQI categories accurately without ever stating air pollution is harmless, while treating `stale` or invalid official AQI values as unverified when no fresh trend is present. | `src/test/safety-rules.test.ts` (6/6 passing, including 2 new regression tests covering `38`/`82`/`164`, `260` Poor, stale AQI `40`, and invalid `-15`). |
| **AUD-P1-02** | `ProvenanceBadge` in `src/components/air-quality/provenance-badge.tsx` returned early on `kind === "demo_fixture"` before inspecting `quality === "stale"` or `"suspect"`, suppressing `Stale` in `demo_stale_outage`. | Updated `demo_fixture` to render both `DEMO DATA — NOT LIVE` and `Stale` / `Suspect value` badges together when degraded; ensured `unavailable` + `stale` renders both indicators and `Official AQI · Stale` stays distinct from valid official data. | `src/test/ui-components.test.tsx` (3/3 passing) + Playwright check on `demo_stale_outage` confirming visible `DEMO DATA — NOT LIVE` and `Stale` badges in Station telemetry. |
| **AUD-P1-03** | `AssistantRequestSchema` used `z.any()` for reading/forecast structures; `prompts.ts` interpolated external location/station labels without stripping delimiters; `schemas.ts` only checked certain claims or outdoor advice on subset fields/conditions. | Replaced all `z.any()` fields in `src/lib/ai/schemas.ts` (`src/app/api/assistant/route.ts`) with strict typed schemas; added `sanitizeUntrustedText` + `<external_location_label>` / `<external_station_name>` boundaries in `src/lib/ai/prompts.ts`; applied clause-level negation-aware `containsUnsupportedClaim` and `containsUnsafeOutdoorAdvice` to `summary`, `nextStep`, and `actions` regardless of `officialAqiAvailable`. | `src/test/ai-guardrails.test.ts` (8/8 passing, +3 new tests) + Playwright live HTTP `400` rejection of malformed `/api/assistant` payload and deterministic fallback verification. |
| **AUD-P1-04** | `parseOpenMeteoLocalAsMs` in `src/lib/air-quality/providers/open-meteo-aq.ts` only handled a hardcoded `+05:30` offset for `Asia/Kolkata`, risking wrong UTC conversion and staleness evaluation in UTC hosts for non-IST cities. | Parsed `utc_offset_seconds` from Open-Meteo responses and computed UTC epoch arithmetically without host-local timezone assumptions, falling back safely to `Intl.DateTimeFormat` IANA lookup and returning `null` for invalid calendar dates or missing/malformed timezone+offset inputs. | `src/test/air-quality-providers.test.ts` (9/9 passing, +2 new tests covering IST `+19800s`, UTC `0s`, NY `-18000s`, Kathmandu `+20700s`, St Johns `-12600s`, IANA fallback, invalid date `2026-02-30`, and `-18000s` staleness). |
| **AUD-P1-05** | `LocationPicker` dialog in `src/components/app-shell/app-shell.tsx` did not close on `Escape` and lacked focus management back to its trigger button. | Added a clean `Escape` keydown listener with effect cleanup, backdrop click close, initial focus move into the dialog close control, and focus restoration back to `previousFocusRef` on close. | `scripts/playwright-regression.mjs` verified dialog close on `Escape`, focus entry & restoration, and location selection on both mobile (`375x812`) and desktop (`1280x800`). |

---

## 3. Files Modified & Created

- **Hardened source files:** `src/lib/recommendations/rules.ts`, `src/components/air-quality/provenance-badge.tsx`, `src/lib/ai/schemas.ts`, `src/lib/ai/prompts.ts`, `src/app/api/assistant/route.ts`, `src/lib/air-quality/providers/open-meteo-aq.ts`, `src/components/app-shell/app-shell.tsx`
- **Regression test & verification files:** `src/test/safety-rules.test.ts`, `src/test/ui-components.test.tsx`, `src/test/ai-guardrails.test.ts`, `src/test/air-quality-providers.test.ts`, `scripts/playwright-regression.mjs`
- **Audit, triage & engineering logs:** `release/P2_TRIAGE.md`, `release/RELEASE_AUDIT.md`, `release/HARDENING_CHANGELOG.md`, `release/HARDENING_REPORT.md`, `docs/BUILD_LOG.md`, `docs/REQUIREMENTS_TRACEABILITY.md`

---

## 4. Tests Added

- **Vitest + React Testing Library (`+7` tests; `21` -> `28` total passing):**
  - `src/test/safety-rules.test.ts`: 2 new tests covering valid `Good`/`Satisfactory`/`Moderate` AQI (`38`, `82`, `164`), `Poor` (`260`), stale AQI `40`, and invalid `-15`.
  - `src/test/ui-components.test.tsx`: Expanded provenance matrix assertions covering `demo_fixture` (`valid`, `stale`, `suspect`) and `unavailable` (`valid`, `stale`) alongside live/official/station states.
  - `src/test/ai-guardrails.test.ts`: 3 new tests covering multilingual preservation + delimiter stripping on `stationName`/`locationLabel`, strict `AssistantRequestSchema` rejection of malformed payloads, and `summary`/`nextStep` claim & outdoor safety enforcement when `officialAqiAvailable: true` without blocking valid negated warnings.
  - `src/test/air-quality-providers.test.ts`: 2 new tests covering IST, UTC, negative (`-18000s`), non-hour (`+20700s`, `-12600s`), IANA fallback, invalid dates/zones, and negative-offset staleness calculation.
- **Playwright headless Chromium suite (`scripts/playwright-regression.mjs`):**
  - End-to-end assertions across `375x812` mobile and `1280x800` desktop against `next start -p 3100`, validating keyboard `Escape` + focus restoration, search/selection, live `Modelled` / `Official CPCB AQI unavailable`, `demo_stale_outage` combined badges, severe blocking, deterministic AI fallback, malformed `/api/assistant` HTTP `400` response, and HTTP `500` live outage banner.

---

## 5. Before-and-After Quality Results

| Check | Prompt 1 Baseline (`RELEASE_AUDIT.md`) | Prompt 2 Post-Hardening (Observed Final Run) | Delta |
|---|---|---|---|
| `npm run lint` (`eslint .`) | Passed (`0` errors, `0` warnings) | Passed (`0` errors, `0` warnings) | Maintained |
| `npm run typecheck` (`tsc --noEmit`) | Passed (`0` errors) | Passed (`0` errors) | Maintained |
| `npm test` (`vitest run`) | `5` files, `21` tests passed (`6.16s`, Gemini mocked) | `5` files, `28` tests passed (`3.28s`, Gemini mocked) | **+7 regression tests** |
| `npm run build` (`next build`) | Passed (`14/14` routes) | Passed (`14/14` routes) | Maintained |
| `npm audit --json` | `0` vulnerabilities (`617` packages) | `0` vulnerabilities (`617` packages) | Maintained |
| Playwright against `next start` | Walkthrough passed with P1 defects caught (`Escape` failed, `demo_stale_outage` suppressed `Stale`) | `scripts/playwright-regression.mjs` **PASS** (mobile + desktop, `consoleErrors: []`, `pageErrors: []`) | **Both runtime P1s resolved** |
| Secret & `.env` hygiene scan | `0` leaked client keys; `.env.example` only | `18` chunks scanned, `0` API keys (`KEY_HITS=[]`), `.env*` = `[".env.example"]` | Verified clean |

---

## 6. P2 Issues Deferred

Triaged in full in [P2_TRIAGE.md](./P2_TRIAGE.md) and intentionally left untouched to preserve Prompt 2 scope discipline:

- **AUD-P2-01 (`today-dashboard.tsx`):** Switching cities via the Location picker while an `aiResult` card is open leaves the prior city's AI card rendered until clicked again or scenario changes (minor demo risk if switching cities after clicking Explain; optional tiny fix only if needed during live demo scripting).
- **AUD-P2-02 (`setup-wizard.tsx`):** On `/family` edit mode, toggling language in the desktop sidebar without changing Step 3 can be overwritten when saving `draft` (defer; low probability).
- **AUD-P2-03 (`action-card.tsx`, `home-air/page.tsx`):** `"Logged today"` indicator compares UTC `YYYY-MM-DD` rather than household timezone date between 00:00 and 05:30 IST (defer; cosmetic overnight boundary).
- **AUD-P2-04 (`app-shell.tsx`, `strings.ts`):** Mobile header omits the desktop `EN / हिं` shortcut (available in desktop sidebar & `/settings`), and planner card/checklist bodies remain English when Hindi is active (defer unless organiser rubric explicitly mandates full UI Hindi translation).
- **AUD-P2-05 (`.env.example`, `manifest.ts`):** Unused `NEXT_PUBLIC_APP_NAME` / `NEXT_PUBLIC_DEFAULT_COUNTRY` lines in `.env.example` (address in Prompt 3 repo hygiene pass); SVG-only manifest icon (defer unless Android install-banner testing requires PNGs).

---

## 7. Remaining Risks

1. **Unverified live external credentials:** Local workspace `.env.local` intentionally has no `GEMINI_API_KEY` or `DATA_GOV_IN_API_KEY` (`/api/health` reports `geminiConfigured: false`, `ogdCpcbConfigured: false`). Gemini structured generation is tested with mocked `GeminiInteractionsClient` responses and live deterministic fallback; real network calls against `@google/genai` and India OGD still require server environment variables at deployment time (Prompt 4/5).
2. **Official composite CPCB AQI live integration:** Open-Meteo supplies modelled air quality only, so live mode surfaces **Official CPCB AQI unavailable** unless a verified official composite feed is integrated post-MVP.
3. **Pending organiser brief/rubric:** `docs/SUBMISSION_BRIEF_INTAKE.md` and `docs/EVALUATION_AND_SCORECARD.md` remain pending external organiser inputs.
4. **Git & deployment prerequisites:** Workspace is not yet a Git repository (`git init`, `.gitignore` double-check, and `.env.example` cleanup belong to Prompt 3).

---

## 8. Explicit Recommendation for GitHub Preparation (Prompt 3)

**Recommendation: GO**

The codebase meets hardening stability, safety, provenance, and regression-testing readiness to enter Prompt 3 (GitHub repository preparation):
- Do **not** commit `.env.local` or secrets, run a full tracked-file diff inspection upon `git init`, keep `.env.example` aligned with live server env vars (`AUD-P2-05`), and confirm `lint`, `typecheck`, `test`, and `build` remain green on clean checkout before pushing or deploying.
