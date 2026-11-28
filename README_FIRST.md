# Saansathi — Antigravity Starter Pack

**Working tagline:** Your family’s everyday guide to cleaner air.

This folder is the product, research, design, safety, and execution brief for the Saansathi challenge. It is deliberately structured for Google Antigravity: workspace rules live in `AGENTS.md` / `.agents/rules/`, and reusable workflows live in `.agents/skills/`.

## Start here
1. Extract this folder into a new project directory.
2. Open that directory as the Antigravity workspace.
3. Select **Gemini 4 Hydrogen — Extra High** for product planning, architecture, implementation, security, and final QA.
4. (Recommended) Install Google’s Gemini API development skill in the workspace terminal: `npx skills add google-gemini/gemini-skills --skill gemini-api-dev`. This supplements the bundled Saansathi skills with current Gemini SDK/API guidance.
5. Read `docs/SUBMISSION_BRIEF_INTAKE.md` when the official challenge rules arrive. Add the challenge brief, scoring rubric, required technology, allowed APIs, deliverable format, demo duration, and submission deadline there.
6. Paste the prompt in `prompts/ANTIGRAVITY_MASTER_BUILD_PROMPT.md` into Antigravity.
7. Let the agent build in phases, inspect the generated implementation, and require it to run every validation command before delivery.

## What is already prepared
- Product concept, target users, value proposition, core user journeys, and MVP scope.
- Evidence and data-source strategy for India-first air-quality context.
- AI system behaviour, structured response contract, safety guardrails, and deterministic recommendation policy.
- UX principles, visual direction, screen inventory, architecture, test plan, evaluation framework, and demo-video storyboard.
- Project-level Antigravity rules and four focused agent skills.
- Environment-variable template and a small brand mark.

## Important setup notes
- `GEMINI_API_KEY` is needed for live Gemini responses. Keep it in `.env.local`; never put it in client code or Git.
- `OPEN_METEO` air-quality and geocoding endpoints can be used without a standard personal API key for non-commercial use; check current terms before public/commercial use.
- `DATA_GOV_IN_API_KEY` is optional. It enables an official Indian government/CPCB pollutant observation feed. The API records pollutant-level readings; do **not** automatically call them a composite CPCB AQI.
- The app must remain useful without keys, using rule-based guidance and a visibly labelled demo fixture. Demo data must never masquerade as live data.
- No production AQI threshold, health statement, or emissions calculation should be invented. Follow `docs/RESEARCH_AND_DATA.md` and `docs/AI_BEHAVIOUR_AND_GUARDRAILS.md`.

## Suggested first Antigravity run
Use the master prompt as-is. The agent should inspect the workspace, create an implementation plan, build the working product, perform QA, and prepare GitHub-ready documentation. It should not push to a repository until the user explicitly provides/authorises the repository and confirms the required submission workflow.

## Files to update when the organiser shares requirements
- `docs/SUBMISSION_BRIEF_INTAKE.md`
- `docs/EVALUATION_AND_SCORECARD.md`
- `docs/REQUIREMENTS_TRACEABILITY.md`
- `docs/DEMO_VIDEO_PLAN.md`

The target score is an aspiration, not a guarantee. Optimise for the actual official rubric once it is available; do not claim a score in advance.
