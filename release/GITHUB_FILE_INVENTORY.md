# Proposed GitHub File Inventory — Saansathi

**Audit date:** 28 November 2026  
**Security review:** [PRE_GITHUB_SECURITY_AUDIT.md](./PRE_GITHUB_SECURITY_AUDIT.md)  
**Important note:** Git has **not** been initialized yet in this workspace. Apply the 2 small pre-commit hygiene fixes (`tsconfig.tsbuildinfo` in `.gitignore`, removing unused `NEXT_PUBLIC_*` placeholders from `.env.example`) before running `git init` and `git add`.

---

## 1. Files to Include in GitHub Repository

Every file below was inspected directly (`97` non-starter workspace items minus excluded build/dependency directories) and verified free of secrets or credentials:

### Root Configuration & Documentation
- `README.md` (`6,121` B)
- `README_FIRST.md` (`3,415` B)
- `AGENTS.md` (`3,924` B)
- `.env.example` (`377` B — *clean unused `NEXT_PUBLIC_*` lines before commit*)
- `.gitignore` (`210` B — *add `tsconfig.tsbuildinfo` / `*.tsbuildinfo`, `Thumbs.db`, `.vscode/`, `.idea/` before commit*)
- `package.json` (`1,121` B) & `package-lock.json` (`323,313` B)
- `next.config.ts` (`171` B)
- `next-env.d.ts` (`295` B)
- `tsconfig.json` (`779` B)
- `eslint.config.mjs` (`424` B)
- `postcss.config.mjs` (`94` B)
- `vitest.config.ts` (`415` B)
- `skills-lock.json` (`347` B)

### Workspace Rules & Agent Skills (`.agents/`)
- `.agents/rules/data-and-safety.md`, `.agents/rules/product-quality.md`
- `.agents/skills/air-quality-domain-and-safety/SKILL.md`
- `.agents/skills/end-to-end-qa-release/SKILL.md`
- `.agents/skills/gemini-api-dev/SKILL.md` & `.agents/skills/gemini-api-dev/references/migration.md`
- `.agents/skills/premium-product-ux/SKILL.md`
- `.agents/skills/product-discovery-and-evaluation/SKILL.md`

### Application Source (`src/`) & Public Assets (`public/`)
- `public/brand/saansathi-mark.svg` (`431` B)
- `src/app/` — pages (`/`, `/ask`, `/community`, `/family`, `/home-air`, `/impact`, `/settings`), layout, globals CSS, PWA manifest, and API routes (`/api/air-quality`, `/api/assistant`, `/api/geocode`, `/api/health`)
- `src/components/` — `action-plan/`, `air-quality/`, `app-shell/`, `dashboard/`, `onboarding/`, `providers/`
- `src/lib/` — `ai/` (`gemini.ts`, `prompts.ts`, `schemas.ts`), `air-quality/` (`cache.ts`, `fixtures.ts`, `normalise.ts`, `provenance.ts`, `providers/*`), `i18n/`, `recommendations/`, `storage/`, `utils/`
- `src/types/` — `air-quality.ts`, `assistant.ts`, `household.ts`, `impact.ts`, `recommendations.ts`
- `src/test/` — `setup.ts`, `ai-guardrails.test.ts`, `air-quality-providers.test.ts`, `impact-and-storage.test.ts`, `safety-rules.test.ts`, `ui-components.test.tsx`

### Verification Script, Product Docs, Prompts & Audit Trail
- `scripts/playwright-regression.mjs` (`10,104` B) — reproducible Playwright Chromium keyboard & hardening suite
- `.github/workflows/ci.yml` — GitHub Actions CI pipeline (`npm ci`, lint, typecheck, test, build)
- `docs/` — `AI_BEHAVIOUR_AND_GUARDRAILS.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `DEMO_VIDEO_PLAN.md`, `EVALUATION_AND_SCORECARD.md`, `IMPLEMENTATION_AND_QA_PLAN.md`, `PRD.md`, `PRODUCT_BRIEF.md`, `REQUIREMENTS_TRACEABILITY.md`, `RESEARCH_AND_DATA.md`, `SUBMISSION_BRIEF_INTAKE.md`, `UX_AND_DESIGN_SYSTEM.md`
- `prompts/ANTIGRAVITY_MASTER_BUILD_PROMPT.md` (`10,118` B) — hackathon prompt provenance (optional to keep for reproducibility; contains zero secrets)
- `release/` — `RELEASE_AUDIT.md`, `P2_TRIAGE.md`, `HARDENING_CHANGELOG.md`, `HARDENING_REPORT.md`, `PRE_GITHUB_SECURITY_AUDIT.md`, `GITHUB_FILE_INVENTORY.md`

---

## 2. Files & Directories to Exclude (Not Committed)

| Path / Pattern | Status in `.gitignore` | Reason for Exclusion |
|---|---|---|
| `node_modules/` | Excluded | Third-party installed packages (reproduced cleanly via `npm ci` / `npm install`). |
| `.next/`, `out/`, `dist/`, `.vercel/`, `.turbo/` | Excluded | Framework compilation, deployment, and bundler outputs. |
| `tsconfig.tsbuildinfo` (`*.tsbuildinfo`) | **Add before commit (`GIT-01`)** | TypeScript incremental build graph cache (`161,336` B on disk); noisy across machines/builds. |
| `.env`, `.env.local`, `.env.*` (except `!.env.example`) | Excluded | Prevents accidental leakage of API keys or local secrets. |
| `saansathi-antigravity-starter/` (`25` files) & `saansathi-antigravity-starter.zip` (`49,019` B) | Excluded | Legacy pre-scaffold starter backup already promoted into workspace root; avoids duplicate trees and binary archives in Git history. |
| `coverage/`, `playwright-report/`, `test-results/` | Excluded | Test runner coverage and transient browser artifacts. |
| `*.log`, `.DS_Store`, `Thumbs.db`, `.vscode/`, `.idea/` | Partially excluded (**add `Thumbs.db`, `.vscode/`, `.idea/`**) | Host-OS thumbnails, private editor workspace state, and local logs. |

---

## 3. Recommended Repository Structure

```text
saansathi/
├── .agents/                    # Project domain, UX, QA, and Gemini guardrails/skills
├── docs/                       # Product, architecture, safety, traceability, and build logs
├── prompts/                    # Build specification provenance
├── public/brand/               # Saansathi SVG brand mark
├── release/                    # Audit, P2 triage, hardening changelog/report, security & inventory docs
├── scripts/                    # Headless Chromium regression suite (playwright-regression.mjs)
├── src/
│   ├── app/                    # Next.js App Router pages, manifest, and server API routes
│   ├── components/             # UI modules, dashboard, onboarding, chart, shell, provenance badge
│   ├── lib/                    # Deterministic safety rules, providers, Gemini client, Zod schemas, local storage
│   ├── test/                   # Vitest + RTL automated test suites (28 tests)
│   └── types/                  # Strict shared TypeScript domain types
├── .env.example                # Non-secret server variable template
├── .gitignore                  # Dependency, build, secret, starter-pack, and OS exclusions
├── AGENTS.md                   # Core engineering and safety contract
├── next.config.ts              # Next.js runtime configuration
├── package.json                # Dependencies and verification scripts
├── package-lock.json           # Locked dependency graph
├── tsconfig.json               # TypeScript strict configuration
└── vitest.config.ts            # Unit/component test runner config
```

---

## 4. Recommended First Commit Message (Clean Conventional Commit)

Once `GIT-01` (`.gitignore` update) and `AUD-P2-05` (`.env.example` cleanup) are applied and `git status` confirms zero ignored/secret/cache artifacts are staged:

```text
feat: initialize hardened Saansathi family air-action planner MVP
```
