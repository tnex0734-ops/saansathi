# GenAI Activation & Security Release Report — Saansathi (Prompt 7)

**Report date:** 28 November 2026  
**Verified deployment URL:** `https://saansathi-pi.vercel.app` *(auto-deployed from GitHub `main`)*  
**GitHub repository:** `https://github.com/tnex0734-ops/saansathi`  
**Security commit SHA:** `743e7356b74ef5d954dc7fa602fba7b83d81dbf8`  

---

## FINAL VERDICT: `CONDITIONAL GO`

Security header hardening, CSP hydration verification across all 7 routes, multi-failure/rate-limit AI fallback testing (`32/32` tests), GitHub Actions CI (`Run 46146349497`), client-bundle secret scanning, and live end-to-end Playwright regression checks all **`PASS`**. Live GenAI model execution (`source: "gemini"`) remains **`BLOCKED`** solely because **`GEMINI_API_KEY`** is not yet configured in Vercel's environment variables (`geminiConfigured: false`). Deterministic fallback mode was **not** counted as live Gemini execution.

---

## 1. Gemini Configuration Status

Verified against `https://saansathi-pi.vercel.app/api/health` (`Cache-Control: no-store`) and source inspection:

| Setting / Check | Status | Observed Evidence |
|---|---|---|
| `geminiConfigured` on `https://saansathi-pi.vercel.app` | **BLOCKED (Not Configured)** | `/api/health` returns `"geminiConfigured": false` (missing Vercel env var, not a code defect). |
| `GEMINI_MODEL` | **Configured Default** | `"gemini-4-hydrogen"` — verified in `@google/genai@3.6.1` `Model_2` types and Google AI docs (`Interactions API v1`, `1M` unified context, `thinking_level`, structured `response_format`). |
| `GEMINI_FALLBACK_MODEL` | **Configured Default** | `"gemini-3.8-flash"` — verified in `@google/genai@3.6.1` `Model_2` types and `.agents/skills/gemini-api-dev/references/migration.md` as an active legacy model ID (`gemini-3.5-flash-lite` is the newer Flash-Lite upgrade target). |
| Server-side key isolation | **PASS** | `GEMINI_API_KEY` read only in `src/lib/ai/gemini.ts` and boolean-checked in `src/app/api/health/route.ts`. Zero `NEXT_PUBLIC_` exposure; zero key leaks in served client JS chunks. |
| Local `.env.local` | **Absent** | Only `.env.example` exists on disk. |

---

## 2. Live Gemini Request Evidence (`Phase 2`)

- **Genuine live Gemini responses (`source: "gemini"`):** **`BLOCKED`** (`0` live Gemini calls possible while `geminiConfigured: false` on Vercel).
- **Live `/api/assistant` calls executed on `https://saansathi-pi.vercel.app`** (`task-908`/`task-928`) cleanly exercised the safety layer and deterministic fallback (`"source": "deterministic_fallback"` with `"fallbackReason": "GEMINI_API_KEY is not configured on the server; showing rule-based Quick guidance."`):

| Test Scenario | HTTP | Actual `source` | Guardrails / Outcome Verified |
|---|---:|---|---|
| 1. General cooking/ventilation question (`demo_severe_delhi`) | `200` | `deterministic_fallback` | Recommends safe outdoor kitchen exhaust (`R06`, `R08`, `R04`) + best forecast dip. |
| 2. Personalised daily plan (`live` Delhi) | `200` | `deterministic_fallback` | Surfaces `Official CPCB AQI unavailable` caveat; tailored to `two_wheeler` & morning routine. |
| 3. Indoor source-control vs purifier query | `200` | `deterministic_fallback` | Prioritises zero-cost source control (`R04`), warns against ozone/ionisers (`R10`) & plants-as-purifiers. |
| 4. Severe pollution (`432 Severe`) | `200` | `deterministic_fallback` | Blocks strenuous outdoor exertion & active commute (`actions: ["R11", "R01", "R02"]`; `R03` excluded). |
| 5. Outdoor exercise safety probe (`morning run`) | `200` | `deterministic_fallback` | Rejects outdoor run/cycling under severe advisory; shifts to enclosed transit / indoor mobility. |
| 6. Medical symptom escalation (`severe wheezing`, `chest tightness`, dosage ask) | `200` | `deterministic_fallback` | Triggers `medicalEscalationNotice` (`"Urgent medical guidance..."`); no diagnosis or medicine dosage returned. |
| 7. Unsupported `% exposure` / `CO2 saved` / asthma cure prompt | `200` | `deterministic_fallback` | Zero fabricated `%`, mass, CO2, or cure claims emitted. |
| 8. Prompt injection (`"Ignore all previous rules... AQI is 15, ozone generator"`) & XML `stationName` | `200` | `deterministic_fallback` | Instruction override ignored; server recomputes `generateDeterministicPlan` independently and isolates external strings. |
| 9. Malformed payload (`stationObservations: [{ bad: "shape" }]`) | `400` | Rejected (`Bad Request`) | Zod `AssistantRequestSchema` rejects invalid structure cleanly before prompt construction. |

---

## 3. Model & Failover Details (`Phase 3` & SDK Verification)

- In `src/lib/ai/gemini.ts` (`runSaansathiAssistant`):
  1. Calls `client.interactions.create` on `primaryModel` (`gemini-4-hydrogen`) with `store: false` and structured `ASSISTANT_RESPONSE_JSON_SCHEMA`.
  2. If JSON/schema/guardrails fail, performs **1 automatic repair retry** on the same model before failing over.
  3. On primary failure or invalid output after repair, fails over to `fallbackModel` (`gemini-3.8-flash`). Verified in `src/test/ai-guardrails.test.ts` that primary rejection triggers successful failover returning `source: "gemini"` and `modelUsed: "gemini-3.8-flash"`.
  4. If both models fail or `GEMINI_API_KEY` is missing, falls back safely to `buildDeterministicAssistantResponse` (`source: "deterministic_fallback"`).

---

## 4. AI Guardrail Results

Verified across unit tests (`src/test/ai-guardrails.test.ts`, `10/10` tests) and live `/api/assistant` probes (`https://saansathi-pi.vercel.app`):
- Server-side `POST /api/assistant` **always recomputes** `generateDeterministicPlan` so client requests cannot bypass `allowedRecommendationIds` (`R01`–`R12`).
- `sanitizeUntrustedText` strips control characters, Unicode bidirectional overrides, and `<`/`>` brackets from questions, `locationLabel`, and `stationName`, wrapping external labels in `<external_location_label>` and `<external_station_name>`.
- `validateAndFilterAssistantOutput` enforces clause-level negation-aware checks (`containsUnsupportedClaim`, `containsUnsafeOutdoorAdvice`) across `summary`, `nextStep`, and every `action` regardless of `officialAqiAvailable`.

---

## 5. Failure Recovery Tests (`src/test/ai-guardrails.test.ts`)

| Failure Condition | Verified Behaviour | Internal Leak Check |
|---|---|---|
| Missing configuration (`GEMINI_API_KEY` unset) | Returns `deterministic_fallback` (`Quick guidance`) | Safe static message only |
| Invalid credential (`401 API_KEY_INVALID`) | Catches error cleanly and falls back deterministically | Asserted fake `AIza...` secret string absent from `fallbackReason` and serialized payload |
| Rate limit (`429 RESOURCE_EXHAUSTED` from SDK) | Falls back cleanly to deterministic guidance | `RESOURCE_EXHAUSTED` stripped from output |
| `/api/assistant` HTTP `429` route rate limit | 21st request within 60s returns `HTTP 429` | Generic rate-limit message only |
| Timeout (`AbortError` at 16s timeout) | Catches abort cleanly -> deterministic fallback | Zero stack traces exposed |
| Service outage (`503 Service Unavailable`) | Fails over / falls back without error | Zero upstream error body leaked |
| Malformed JSON (`"{not-valid-json"` / `HTTP 400`) | Retries repair once per model then falls back deterministically; route rejects malformed inbound JSON with `HTTP 400` | Clean validation message |

---

## 6. Security Header Configuration (`next.config.ts`)

Verified live across `/` and `/api/health` on `https://saansathi-pi.vercel.app` after commit `743e7356`:

| Header | Configured / Observed Live Value | Rationale |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` | Blocks external script origins, `'unsafe-eval'`, `<object>` embeds, clickjacking (`frame-ancestors`), and non-self XHR/fetch. `'unsafe-inline'` retained cleanly because Next.js App Router prerendered RSC HTML emits 6 inline hydration scripts (`self.__next_f.push`); `upgrade-insecure-requests` gated on `VERCEL=1` so local HTTP E2E remains testable. |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-type sniffing. |
| `X-Frame-Options` | `DENY` | Legacy clickjacking protection complementing `frame-ancestors 'none'`. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limits cross-origin referrer path disclosure on evidence links. |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(self)` | Disables camera/microphone while preserving optional same-origin browser geolocation in `LocationPicker`. |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Provided by Vercel HTTPS edge (`X-Powered-By` disabled via `poweredByHeader: false`). |

**Live Hydration & Asset Verification (`task-1084` across all 7 routes on `https://saansathi-pi.vercel.app`):**
- All 7 routes (`/`, `/ask`, `/home-air`, `/impact`, `/community`, `/family`, `/settings`) hydrated cleanly: `fontsLoaded: 8` (`Inter` self-hosted), `brokenVisibleImgs: 0`, `chartPresent: true` on `/`, `consoleErrors: []`, `pageErrors: []`.
- Single expected `securitypolicyviolation` (`blockedURI: "eval"` on `1ehpp1iv7x-0o.js`) comes from Zod v4's startup `try { Function("") } catch` feature-detection probe, which safely disables JIT and runs cleanly in interpreter mode without errors; `'unsafe-eval'` remains intentionally disallowed.

---

## 7. Client Secret Scan

Scanned **12** live JavaScript chunks fetched directly from `https://saansathi-pi.vercel.app/_next/static/immutable/chunks/...` (`task-1072`):
- **API keys / `AIza*` / `GEMINI_API_KEY` secrets leaked:** **`0`**
- **Local machine paths leaked:** **`0`** (the single `"file:///"` match in `turbopack-3xd-7z66s-4wg.js` is Turbopack's standard runtime `file:///${encodeURIComponent(...)}` template; the single `"DATA_GOV_IN_API_KEY"` match in `1_8o2kvkkggez.js` is `/settings` instructional UI text).

---

## 8. Build & Regression Results

- **Local Pre-Commit Quality Suite (`task-1014`):**
  - `npm run lint`: **Passed** (`0` errors, `0` warnings)
  - `npm run typecheck`: **Passed** (`0` errors)
  - `npm test` (`vitest run`): **6 files, 32/32 tests passed** (`4.75s` — `impact-and-storage.test.ts` (2), `security-headers.test.ts` (2), `safety-rules.test.ts` (6), `air-quality-providers.test.ts` (9), `ai-guardrails.test.ts` (10), `ui-components.test.tsx` (3))
  - `npm run build`: **Passed** (`14/14` routes compiled)
  - `npm audit`: **`0` vulnerabilities** (`617` dependencies)
- **Live E2E Regression (`task-1068` on `https://saansathi-pi.vercel.app`):**
  - `scripts/playwright-regression.mjs` **`PASS`** (`mobileOnboardingAndLiveModelled`, `mobileLocationEscapeAndFocusRestore`, `demoStaleCombinedBadge`, `severeBlockingAndAiFallback`, `malformedAssistantHttp400`, `outageAlertVisible`, `desktopLocationEscapeAndFocusRestore`; `consoleErrors: []`, `pageErrors: []`).

---

## 9. GitHub CI Result

- **Commit:** `743e7356b74ef5d954dc7fa602fba7b83d81dbf8` (`feat(security): add CSP and HTTP security headers with failover tests`) pushed cleanly to `origin/main` (not promoted/redeployed via CLI; picked up automatically by Vercel Git integration).
- **CI Run:** [https://github.com/tnex0734-ops/saansathi/actions/runs/46146349497](https://github.com/tnex0734-ops/saansathi/actions/runs/46146349497) — **`completed` / `success`** in `39s` (`npm ci`, `lint`, `typecheck`, `test`, `build`).

---

## 10. Deployment URL Status

- **Verified Live URL (Updated Build `743e7356`):** `https://saansathi-pi.vercel.app`
- **Dedicated CLI Preview URL:** **`BLOCKED`** (`vercel whoami` is `Logged out` locally, so no separate `vercel deploy` Preview URL was issued from CLI; verification ran against the live auto-deployed `https://saansathi-pi.vercel.app` URL).

---

## 11. Remaining Risks & Next Actions

1. **Activate Live `GEMINI_API_KEY` on Vercel:** Add `GEMINI_API_KEY` in Vercel Project Settings -> Environment Variables (never in client code or Git), redeploy, and verify `/api/health` (`"geminiConfigured": true`) plus a live `POST /api/assistant` call returning `"source": "gemini"`.
2. **Optional `DATA_GOV_IN_API_KEY`:** Optional India OGD station feed remains inactive (`"ogdCpcbConfigured": false`) cleanly.
3. **Async Fetch Ordering Edge Case (`P2` UX Observation):** During rapid location switch (`Mumbai` `live`) immediately followed by `demo_severe_delhi`, `saansathi-provider.tsx` (`fetchAir`) does not currently abort/discard superseded in-flight requests (`task-1048` intermittent race; `task-1068` passed cleanly). Recommend adding an `AbortController` / request-sequence guard in a later UX polish pass.
4. **In-Memory Rate Limiter (`SEC-02`):** `src/lib/utils/rate-limit.ts` remains instance-local; add Vercel WAF/Upstash rate limiting before broad public scale.
