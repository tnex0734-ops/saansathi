# Product Requirements Document

## 1. Goals
1. Make local air-quality context understandable and trustworthy.
2. Deliver a family-specific, time-based action plan.
3. Help users improve indoor air practices without assuming they can buy expensive devices.
4. Explain how personal choices influence exposure opportunities and community behaviour.
5. Use GenAI for useful personalisation while keeping safety, data provenance, and factual limits enforceable.

## 2. MVP user stories and acceptance criteria

### US-01 — Set up a household
**As a family member**, I want to set a location and a few household routines so that the plan fits our day.
- Manual city/postcode search must work without browser geolocation.
- Browser location is optional and requires explicit permission.
- Capture schedule, main commute mode, cooking fuel/ventilation, purifier availability, and budget band.
- Include optional extra-caution household flag; do not request names or diagnoses.
- Explain local-first storage and offer reset/delete controls.

### US-02 — Understand current air conditions
**As a user**, I want to know what the air information represents.
- Display pollutant, units, source, observation/model status, timestamp, and freshness.
- Distinguish official CPCB index, station measurement, and modelled forecast.
- If official AQI cannot be established, do not fabricate an India AQI category.
- Provide empty, stale, loading, and error states.

### US-03 — Receive a daily family plan
**As a household**, I want practical actions at the times they matter.
- Plan is grouped by time block and household context.
- Each recommendation includes title, reason, simple steps, effort/cost, source reference, and impact type.
- Show a safer alternative if the preferred activity is not advised.
- Rule engine selects allowed actions; AI may rewrite/explain only within the supplied action IDs and constraints.

### US-04 — Ask the assistant
**As a user**, I want to ask a natural-language question about my family’s routine.
- Chat uses current available air data and household context.
- Answers must state uncertainty when location or live data is unavailable.
- AI outputs are schema-validated and checked against the allowed recommendation library.
- When Gemini is unavailable, show a useful rule-based answer or clear configuration guidance.

### US-05 — Improve indoor air
**As a family**, we want practical indoor actions.
- Surface source control first (smoke, incense, coils, waste burning, dust, cooking emissions).
- Explain ventilation only when outdoor air is cleaner; do not prescribe one fixed window-opening time for every city/day.
- If discussing filtration, explain HEPA/CADR/room-size and replacement needs in plain language.
- Warn against ozone generators and potentially ozone-producing ionising technologies.
- Never claim indoor plants substitute for filtration/source control.

### US-06 — Choose lower-emission routines safely
**As a commuter**, I want sustainable alternatives that do not expose me to more pollution.
- Offer transit, carpool, trip consolidation, remote options, and anti-idling suggestions.
- Suggest outdoor active travel only when the air-quality decision layer permits it.
- If data is missing or severe, prioritise official advisories and low-exposure choices rather than a walk/cycle recommendation.

### US-07 — Track action impact
**As a family**, we want to see what our actions changed.
- User can mark actions complete and optionally enter vehicle distance avoided.
- Metrics clearly name their measurement basis and never imply measured personal exposure.
- No unsupported conversion to health outcomes, grams of pollution, or CO2.
- Allow undo/edit of a logged action.

### US-08 — Join a community action
**As a neighbour**, I want to participate in achievable collective actions.
- Show community actions with clear instructions and a non-competitive tone.
- Use demo labels for seeded participation; never present seeded counts as real.
- Do not expose individual household profiles or precise location.

## 3. Information architecture
- Today
- My Family (household routine settings)
- Ask Saansathi (AI assistant)
- Home Air (indoor checklist and practical guides)
- Community (local action cards / challenges)
- Impact (personal action log and transparent counters)
- Settings & Sources (location, language, privacy, data sources, reset)

## 4. Required states
- First-time / setup
- Live or observed data available
- Modelled forecast only
- Stale data
- Location not found
- Network unavailable
- Gemini unavailable / rate limited
- Demo data mode
- No community data
- Extra-caution household flag enabled

## 5. Non-functional requirements
- Mobile-first responsive UI and installable PWA where feasible.
- WCAG 2.2 AA-oriented contrast, keyboard navigation, focus visibility, reduced motion, labelled controls, and semantic landmarks.
- Fast first meaningful render; cache data according to provider freshness and rate limits.
- Strict server-side key management and request validation.
- No personal data sent to analytics by default.
- Clear source attribution and an accessible “How this is calculated” explanation.

## 6. Release priorities
**P0:** onboarding, air-quality context/provenance, household profile, deterministic routine plan, AI Q&A with schema validation and fallback, indoor air guidance, action log, impact counters, source and privacy views, mobile UX, QA.

**P1:** multilingual UI (English + one additional supported language initially), simple neighbourhood challenge, PWA offline access to saved guidance, voice input only if reliable and accessible.

**P2:** multiple household members, real community aggregation, notifications, validated local emissions model, sensor integrations, route-level exposure estimates.
