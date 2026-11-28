# Saansathi — Workspace Instructions

You are building **Saansathi**, a GenAI-powered family and community air-action planner for severe winter smog and urban air pollution.

## Read before building
1. `README_FIRST.md`
2. `docs/PRODUCT_BRIEF.md`
3. `docs/PRD.md`
4. `docs/RESEARCH_AND_DATA.md`
5. `docs/AI_BEHAVIOUR_AND_GUARDRAILS.md`
6. `docs/UX_AND_DESIGN_SYSTEM.md`
7. `docs/ARCHITECTURE.md`
8. `docs/IMPLEMENTATION_AND_QA_PLAN.md`
9. Relevant skills under `.agents/skills/`

## Non-negotiable product principles
- Build a useful product, not a generic chatbot or a static AQI dashboard.
- Turn local air-quality context + household routines into a clear, time-based family action plan.
- Clearly distinguish station observations, official AQI, modelled forecasts, demo fixtures, and unavailable data.
- Never label Open-Meteo/CAMS output as an official CPCB AQI reading.
- Never label raw CPCB pollutant concentrations as a composite AQI. Only show an official AQI when a verified source supplies it or a documented, valid CPCB calculation is implemented with all required inputs and averaging periods.
- No fabricated health outcomes, percentage exposure reductions, grams of PM avoided, or CO2 savings. Track transparent behaviour proxies unless an authoritative, local emissions methodology is implemented and cited.
- Use curated, evidence-linked recommendation rules as the safety layer. Gemini may personalise, explain, prioritise, and answer within that evidence; it must not invent health advice or override a safety rule.
- Do not recommend outdoor walking, cycling, running, or sports during officially severe/high-risk conditions. If current conditions are unknown, say so and direct the user to the relevant local authority advisory.
- Never recommend ozone generators or unverified ionising air-cleaning devices. Never imply plants replace source control, ventilation, or filtration.
- Do not give diagnosis, treatment, or medication instructions. Encourage urgent medical care for severe or worsening symptoms and clinician guidance for people with existing conditions.
- Keep API keys server-side. Never commit `.env`, credentials, user data, or real personal health details.

## Engineering and delivery rules
- Use TypeScript with strict checks, schema validation, typed API boundaries, accessible semantic UI, and maintainable components.
- Prefer a mobile-first responsive PWA. Do not make the experience desktop-only.
- Use a provider abstraction for air-quality sources and keep provenance/freshness metadata attached to every reading.
- Make a usable no-key/demo mode, with a visible `DEMO DATA — NOT LIVE` label whenever fixtures are used.
- Use local-first storage for the MVP. Explain what is stored and provide a clear reset/delete option.
- Do not leave dead controls, fake links, placeholder charts, or non-functional buttons.
- Do not hide errors behind plausible-looking data. Show a graceful empty/error state and the last-known timestamp.
- Add tests for data parsing, freshness, recommendation safety, impact calculations, and AI-output validation.
- Run lint, typecheck, tests, and production build. Fix all failures before declaring completion.
- Update `docs/BUILD_LOG.md`, `docs/REQUIREMENTS_TRACEABILITY.md`, and `README.md` as the implementation evolves.
- Before any GitHub push, inspect the diff, scan for secrets, confirm build/tests, and use a clean conventional commit. Never force-push.

## Execution behaviour
Work autonomously through the phases in `docs/IMPLEMENTATION_AND_QA_PLAN.md`. First inspect the workspace, then create a concise execution plan and implement in coherent milestones. Do not stop after writing a plan. Do not ask for confirmation for ordinary implementation decisions. Record genuine blockers and continue with the best safe fallback. Do not claim a feature, test, integration, deployment, or score is complete unless it is verifiably complete.
