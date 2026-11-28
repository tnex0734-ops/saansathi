---
trigger: always_on
---
# Data and Safety Rules
- Preserve provider, reading kind, pollutant, unit, timestamp, freshness, source URL, and quality metadata end-to-end.
- Never label modelled forecast data as an observation or as official CPCB AQI.
- Never call raw pollutant-level readings a composite AQI.
- Do not invent thresholds, health outcomes, emission factors, or exposure-reduction percentages.
- The deterministic safety layer controls allowed actions; the LLM cannot override it.
- Keep API keys on the server and do not log personal data.
