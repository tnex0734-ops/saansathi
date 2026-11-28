---
name: air-quality-domain-and-safety
description: Use when integrating air-quality APIs, interpreting AQI or PM measurements, producing family routines, generating health-adjacent advice, and validating claims or impact metrics.
---
# Air-Quality Domain and Safety Skill

1. Read `docs/RESEARCH_AND_DATA.md` and `docs/AI_BEHAVIOUR_AND_GUARDRAILS.md` before changing data or recommendation logic.
2. Determine whether each value is an official AQI, station observation, modelled forecast, or demo fixture. Store this as typed metadata.
3. Keep pollutants and indexes distinct. Never merge CPCB, U.S., and European AQI or compare unlike averaging periods.
4. Attach source URL, timestamp, retrieval time, units, station/model context, freshness, and known spatial limitations.
5. If data is missing or stale, disclose it and use only a safe fallback. Never generate a fake current reading.
6. Select recommendations from a curated evidence-linked library using deterministic rules. Use Gemini for language and personalisation only.
7. Respect severe/high-risk advisories: block strenuous outdoor activity and active travel suggestions where appropriate.
8. For indoor air, prioritise source control, then ventilation when outdoor conditions allow, then suitable filtration. Include combustion/cooking safety.
9. Never recommend ozone generators or unsupported plant-based air-purification claims.
10. Impact numbers must have transparent formulas and units. Use behaviour proxies unless local emissions factors and methodology are independently validated.
11. Do not diagnose or prescribe. Escalate severe/worsening symptoms to appropriate medical care.
12. Add unit tests for every new threshold, data transformation, or safety condition and document its evidence source.
