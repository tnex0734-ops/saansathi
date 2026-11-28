# Score Optimization Baseline — Saansathi

**Baseline date:** 28 November 2026 (`18:45 IST`)  
**Repository:** `https://github.com/tnex0734-ops/saansathi`  
**Live Deployment URL:** `https://saansathi-pi.vercel.app`  
**Reported AI Evaluation Baseline:** `96.41 / 100` (`Code Quality: 88`, `Security: 99`, `Efficiency: 100`, `Testing: 96`, `Accessibility: 98`, `Problem Statement Alignment: 100`)

---

## 1. Git & Working-Tree State at Phase Zero

- **Branch:** `main`
- **Local `HEAD` & Remote `origin/main`:** `743e7356b74ef5d954dc7fa602fba7b83d81dbf8` (`feat(security): add CSP and HTTP security headers with failover tests`)
- **Recent Commits:**
  - `743e735` — `feat(security): add CSP and HTTP security headers with failover tests`
  - `ffd5463` — `docs: add GitHub release verification report`
  - `f4ce7a6` — `feat: launch Saansathi air quality assistant`
- **Preserved Untracked Files (kept untouched on disk):**
  - `release/GENAI_AND_SECURITY_RELEASE_REPORT.md`
  - `release/LIVE_DEPLOYMENT_QA_REPORT.md`
  - `release/evidence/` (6 responsive QA PNGs)
- **Dedicated Branch Status:** Not yet created at Phase Zero baseline capture; created cleanly as `score-optimization-96-41` upon starting implementation.

---

## 2. Environment & Integration Configuration Status

| Check | Local Workspace | Deployed (`https://saansathi-pi.vercel.app`) | Notes |
|---|---|---|---|
| `.env*` files on disk | Only `.env.example` | Managed externally via Vercel | No `.env` or `.env.local` exists locally. |
| `GEMINI_API_KEY` | Unset (`false`) | `geminiConfigured: false` (`/api/health`) | Deterministic **Quick guidance** fallback active; live Gemini network calls require server key. |
| `GEMINI_MODEL` / `GEMINI_FALLBACK_MODEL` | Defaults in code | `"gemini-4-hydrogen"` / `"gemini-3.8-flash"` | Verified directly via live `GET https://saansathi-pi.vercel.app/api/health`. |
| `DATA_GOV_IN_API_KEY` | Unset (`false`) | `ogdCpcbConfigured: false` (`/api/health`) | Optional station telemetry skipped cleanly. |
| Open-Meteo Geocoding & AQ | Enabled (no key) | `openMeteoGeocoding: true`, `openMeteoAirQuality: true` | Modelled forecast & city geocoding active. |
| Coverage tooling (`@vitest/coverage-v8` / `istanbul`) | Not installed | N/A | Only packages locked in `package.json` / `package-lock.json` are present. |
| Local Chromium / Edge | Installed | N/A | `chrome.exe` and `msedge.exe` verified present for Playwright execution. |

---

## 3. Verified Local Automated Baseline (`HEAD: 743e735`)

Run sequentially in clean local shell (`task-1127`, all exit `0`):

| Check | Command | Observed Result |
|---|---|---|
| ESLint | `npm run lint` (`eslint .`) | **Passed** (`0` errors, `0` warnings) |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | **Passed** (`0` errors, `strict: true`, `noUncheckedIndexedAccess: true`) |
| Unit & Component Tests | `npm test` (`vitest run`) | **Passed** — `6` files, `32/32` tests in `7.50s` (`security-headers.test.ts` (2), `impact-and-storage.test.ts` (2), `safety-rules.test.ts` (6), `air-quality-providers.test.ts` (9), `ai-guardrails.test.ts` (10), `ui-components.test.tsx` (3); Gemini SDK mocked) |
| Production Build | `npm run build` (`next build`) | **Passed** — `14/14` routes generated (`/` & static pages + 4 dynamic API routes) |
| Static Bundle Footprint | `.next/static` JS scan | `21` JS files totaling `927.3 KB` |
| Vulnerability Audit | `npm audit` | **`0` vulnerabilities** |

---

## 4. Baseline Static Source Inventory & Observations

Scanned all 52 `.ts`/`.tsx` files under `src/`:
- **Explicit `any` type annotations in non-test code:** `0`
- **Largest modules (`lines`):**
  - `src/components/dashboard/today-dashboard.tsx` (`612`)
  - `src/lib/recommendations/rules.ts` (`541`)
  - `src/components/onboarding/setup-wizard.tsx` (`493`)
  - `src/app/ask/page.tsx` (`424`)
  - `src/lib/ai/schemas.ts` (`421`)
  - `src/lib/ai/gemini.ts` (`385`)
  - `src/components/providers/saansathi-provider.tsx` (`372`)
  - `src/app/impact/page.tsx` (`365`)
- **Verified baseline code smells & defects:**
  - Uncancelled async `fetchAir` race condition + unconditional refresh toast in `src/components/providers/saansathi-provider.tsx`.
  - Multiple type assertions (`as AirContextBundle`, `as AssistantApiResult`, `as HealthStatus`, `as Partial<HouseholdProfile>`, `as LoggedActionEntry[]`, `as ChatTurn[]`) and non-null assertions (`!`) across UI components, `rules.ts`, `hourly-trend-chart.tsx`, `setup-wizard.tsx`, `today-dashboard.tsx`, `ask/page.tsx`, and `open-meteo-geocode.ts`.
  - Controlled `<select>` default value mismatch (`"Replaced solo commute with metro / carpool"` vs `"Replaced solo commute with metro / bus"`) + pre-hydration default km capture in `src/app/impact/page.tsx`.
  - Stale `aiResult` across city switches in `today-dashboard.tsx`; language overwrite risk in `setup-wizard.tsx`; UTC vs household-timezone date prefix comparison in `action-card.tsx` and `home-air/page.tsx`.
  - Unbounded in-memory Maps in `cache.ts` and `rate-limit.ts`; non-`finally` `clearTimeout` in `open-meteo-geocode.ts` and `ogd-cpcb.ts`; unvalidated calendar bounds in `parseOgdTimestamp`.
  - Zero unit/integration tests covering `/api/air-quality`, `/api/geocode`, `/api/health`, `normalise.ts`, `cache.ts`, `open-meteo-geocode.ts`, `findBestVentilationWindow`, and modal focus trapping.
- **Accessibility contrast baseline:** All 17 token foreground/background pairs computed against WCAG 2.2 AA exceed `4.5:1` (`4.94:1` minimum on `--caution` / `--caution-soft` up to `14.85:1`).
