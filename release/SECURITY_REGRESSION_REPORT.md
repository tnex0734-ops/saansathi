# Security Regression Report — Saansathi

**Branch:** `score-optimization-96-41`  
**Date:** 28 November 2026  
**Baseline Security Score:** `99 / 100`  
**Status:** **PASS — Zero Security Regressions Found (Multiple Defences Strengthened)**

---

## 1. Security Controls Revalidated After All Changes

| Security Control | Pre-Optimization State | Post-Optimization Verification | Result |
|---|---|---|---|
| **HTTP Security Headers & CSP** ([next.config.ts](../next.config.ts)) | CSP (`default-src 'self'`, `'unsafe-eval'` blocked, `frame-ancestors 'none'`, `object-src 'none'`, `connect-src 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `poweredByHeader: false`. | Unmodified and verified via `security-headers.test.ts` (`2/2` pass). | **PASS** |
| **Server-Side Credential Isolation** | Keys (`GEMINI_API_KEY`, `DATA_GOV_IN_API_KEY`) read server-side only; zero `NEXT_PUBLIC_` secrets. | Verified `clientProcessEnvHits: []` across all non-test `src/` files and `jsSecretPathHits: []` across all `20` `.next/static` JS chunks. `/api/health` tested with a fake key stub proving zero secret characters leak in response JSON (`api-routes.test.ts`). | **PASS** |
| **Inbound API Validation** ([schemas.ts](../src/lib/ai/schemas.ts), `api/*`) | Strict Zod validation on `/api/geocode`, `/api/air-quality`, `/api/assistant`. | Aligned `AssistantRequestSchema.airContext` directly to `AirContextBundle` (removed unsafe `as AirContextBundle` cast in `/api/assistant/route.ts`), plus added Zod validation on client `/api/assistant`, `/api/health`, and `localStorage` deserializers (`local-store.ts`). | **PASS (Improved)** |
| **Prompt Injection & AI Guardrails** ([prompts.ts](../src/lib/ai/prompts.ts), [schemas.ts](../src/lib/ai/schemas.ts)) | Bracket/bidi sanitization, XML boundary tags, server-side plan recomputation (`generateDeterministicPlan`), allow-list enforcement, clause-level claim/outdoor checks. | Preserved server-side plan recomputation and extended `validateAndFilterAssistantOutput` to scan `dataCaveat` and `followUpQuestion` for banned `%`/mass/CO2/ozone/plant claims and unsafe outdoor prompts (`ai-guardrails.test.ts`). | **PASS (Strengthened)** |
| **DoS / Unbounded Memory Bounds** ([cache.ts](../src/lib/air-quality/cache.ts), [rate-limit.ts](../src/lib/utils/rate-limit.ts)) | Unbounded in-memory Maps on cache & rate limiter. | Added `MAX_SERVER_CACHE_ENTRIES = 200` and `MAX_RATE_LIMIT_BUCKETS = 1000` expiry-first eviction so repeated unique requests cannot grow heap unboundedly. | **PASS (Strengthened)** |
| **External Links & DOM XSS** | Zero `dangerouslySetInnerHTML`, `eval`, or unguarded `target="_blank"`. | Automated scan verified `unsafeTargetBlank: []` and zero `dangerouslySetInnerHTML` in `src/`. | **PASS** |
| **Dependency Vulnerabilities (`npm audit`)** | `0` vulnerabilities. | `npm audit` after all edits returned `found 0 vulnerabilities`; zero new dependencies added. | **PASS** |

---

## 2. Verdict
No security controls were weakened or removed during score optimization. Server-side boundaries, cache bounds, local storage parsing, and AI output validation across secondary fields (`dataCaveat`, `followUpQuestion`) are strictly stronger than the `99` baseline.
