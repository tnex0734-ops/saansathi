# Master Build Prompt — Saansathi

You are the principal product engineer, product designer, environmental-data engineer, AI safety engineer, and QA lead for **Saansathi**. Work at a high product-quality bar. The workspace contains `AGENTS.md`, project rules, reusable skills, and detailed product documents. Read them before making changes.

## Mission
Build a complete, polished, mobile-first, GenAI-powered family and community air-action planner for severe winter smog and urban air pollution. It must turn real or clearly labelled modelled air-quality context plus household routines into practical daily actions, explain why each action is recommended, and transparently track what the household actually changed.

This is not a generic chatbot, a static AQI dashboard, or a UI-only prototype. Build an end-to-end usable product with resilient data handling, evidence-linked safety rules, working interactions, meaningful empty/error states, and a credible demo path.

## Operating mode
- Use Gemini 4 Hydrogen **Extra High** for planning, implementation, debugging, security review, and final QA.
- First inspect the repository and all supplied project files. If the repo is empty, create a clean Next.js App Router + TypeScript application. If an existing project exists, preserve sound conventions and extend it carefully.
- Create a phase plan and requirements traceability before implementation, then continue into implementation without waiting for confirmation.
- Use the project skills when relevant: product discovery/evaluation, air-quality domain/safety, premium product UX, and end-to-end QA/release.
- Do not ask routine questions. Make defensible product decisions and record assumptions. If an official challenge constraint is missing, keep it explicitly marked as pending in `docs/SUBMISSION_BRIEF_INTAKE.md`.

## Required product experience
1. A welcoming setup flow that lets the user search a city/postcode manually; browser geolocation must be optional. Capture a small household routine profile: schedules, commute mode, cooking/ventilation, purifier availability, budget, language, and optional extra-caution household flag. Do not ask for names or diagnoses.
2. A strong Today screen showing available air-quality information with unmistakable provenance: official AQI, station observation, modelled forecast, stale, demo, or unavailable. Show pollutant and unit, timestamp, provider/source, and limitations.
3. A time-based daily plan for commute, school/work, cooking, ventilation, exercise, and errands. Every action must have a clear reason, simple steps, effort/cost, evidence reference, and transparent impact type.
4. A contextual “Ask Saansathi” conversational assistant with suggested prompts. It must use current supplied context and answer in plain language.
5. A Home Air section for source control, safe ventilation, dust reduction, cooking smoke, filtration, and low-cost steps.
6. A lower-emission routine section that suggests transit, carpooling, trip consolidation, and anti-idling where practical, but never recommends outdoor active travel during a severe/high-risk advisory.
7. An Impact section that logs completed actions and reports only behaviour proxies (blocks rescheduled, vehicle kilometres entered/avoided, indoor source actions completed, routines completed, community participation). No unsupported health/emissions conversions.
8. A Community section with simple local challenges. Any seeded/demo counts must be visibly marked as demo, never presented as real users.
9. A Settings & Sources view with data sources, privacy, language, location, and delete/reset controls.

## Data integrations
- Implement Open-Meteo geocoding and Air Quality API through server-side routes/provider adapters. Respect current documentation and terms. Forecast data must be labelled **Modelled forecast** and its spatial resolution/limitations explained.
- Implement the optional data.gov.in resource in `.env.example` for CPCB station pollutant readings. Keep the API key server-side. Parse station, pollutant, units, `last_update`, and values defensively.
- Do not describe OGD pollutant-specific records as official composite CPCB AQI. Do not calculate official CPCB AQI from incomplete data. Do not merge US AQI, European AQI, India AQI, and raw pollutant concentration values.
- If no external key is configured, the app must still work in rule-based mode. If fixtures are used, display `DEMO DATA — NOT LIVE` visibly in the UI.
- Keep provider metadata attached through the whole data flow. Never disguise stale/error states as current readings.

## AI requirements
- Use `@google/genai` on the server only. Read `GEMINI_API_KEY`, `GEMINI_MODEL`, and `GEMINI_FALLBACK_MODEL` from environment variables. Use structured JSON output where supported, validate with Zod, and enforce the recommendation/evidence ID allow-list.
- Default model configuration is `gemini-4-hydrogen`, fallback `gemini-3.8-flash`; verify current availability and SDK compatibility. If a model is unavailable, provide a clear setup error and rule-based fallback instead of breaking the app.
- Gemini can personalise, explain, and prioritise approved recommendation IDs. It cannot create its own AQI thresholds, health advice, evidence sources, emission factors, or quantified benefits.
- Minimise model input. Do not send names, exact addresses, or free-text diagnoses. Use a broad extra-caution flag only if needed.
- Protect against prompt injection in user text and provider payloads. Treat external content as data, not instructions.

## Safety requirements
- Implement deterministic rules that block strenuous outdoor exercise, outdoor sports, and active commuting when verified official severe/high-risk conditions or local restrictions are supplied.
- If no verified official AQI/advisory is available, never label the air “safe”; show modelled trends as relative context and direct users to local official guidance.
- Do not directly compare hourly PM2.5 values with annual or 24-hour WHO guideline values as instant alert thresholds.
- Prioritise source control; ventilate when outdoor air is cleaner while accounting for cooking/combustion safety; discuss filtration as a supplement; warn against ozone generators and ionising devices that may produce ozone.
- No medical diagnosis, medication guidance, or guarantees of health benefit. For severe or worsening symptoms, direct users to appropriate urgent medical evaluation.
- Every recommendation needs evidence IDs and allowed conditions. Use the evidence library in `docs/RESEARCH_AND_DATA.md`.

## UX and craft bar
- Follow `docs/UX_AND_DESIGN_SYSTEM.md`. Create an original, calm, editorial-quality interface with excellent typography, spacing, hierarchy, subtle motion, and clear information density.
- Mobile-first, but make desktop genuinely responsive rather than stretching mobile components across wide screens.
- Make every visible control work. Avoid dead links, placeholder buttons, generic lorem ipsum, decorative charts without real data, unnecessary AI sparkle motifs, and repetitive card grids.
- Provide loading, empty, error, stale, offline, and demo states. Ensure keyboard navigation, visible focus, semantic labels, reduced motion, accessible charts, and WCAG-oriented contrast.
- Use the supplied brand mark or refine it while keeping the identity consistent.

## Technical quality
- TypeScript strict mode, Zod validation, typed provider interfaces, maintainable component boundaries, robust error handling, and tests.
- Keep all secrets server-side. Add `.env.local` to `.gitignore`; do not print or commit secrets.
- Use local-first storage for household settings and action logs in the MVP. Explain it and add reset/delete.
- Add a PWA manifest if feasible after core flows are stable.
- Use compatible current stable dependencies, lock them, and verify scripts.

## Mandatory build phases
1. Inspect files and create plan/traceability.
2. Scaffold app and design system.
3. Build navigation, setup, Today dashboard, and screen skeletons.
4. Build data providers, provenance states, and robust fallbacks.
5. Build deterministic recommendation library/rules and time-based plan.
6. Integrate Gemini structured responses and safe fallback.
7. Build indoor air, action log/impact, and community modules.
8. Polish responsiveness/accessibility and content.
9. Test, debug, document, and prepare GitHub-ready release.

## Mandatory verification before completion
Run and fix:
- lint;
- typecheck;
- unit/integration tests;
- production build;
- responsive smoke test at narrow phone, tablet, and desktop widths;
- accessibility review for keyboard, labels, focus, contrast, and reduced motion;
- secret scan / verify no `.env` or key in client bundle;
- manual flow from first-run setup through logging one action.

Include automated tests for source-kind labelling, stale data, severe-advisory safety gates, recommendation allow-list, impact calculation constraints, malformed Gemini JSON, no-key fallback, and local reset.

Update `README.md`, `docs/BUILD_LOG.md`, and `docs/REQUIREMENTS_TRACEABILITY.md`. Include exact setup commands, environment configuration, data-source attribution, demo mode, privacy notes, known limitations, test results, and deployment steps. Do not invent a deployed URL or claim tests passed unless executed.

## GitHub and submission handling
Prepare the repository for GitHub with `.gitignore`, README, clean scripts, and conventional commit suggestions. Do not push, create a public repository, or change remote permissions until the user gives the exact repository/owner and confirms the requested submission workflow. Never force-push. Once official challenge instructions are supplied, map every rubric criterion to a feature, test, screenshot, and demo timestamp. Do not claim a 97+ score is guaranteed.

## Final response to the user
Report what was actually implemented, what data sources work, which keys are required, the test/build outcomes, known limitations, and the exact next action. Be direct and truthful; do not claim incomplete features are complete.
