# Research, Evidence, and Data Strategy

**Research snapshot:** 26 November 2026. Re-check provider documentation and government advisories before release; links and API behaviour can change.

## 1. What the evidence supports

### Air pollution and health communication
- WHO’s 4 October 2024 guidance reviews personal interventions such as respirators, portable filters, avoiding polluted places, and reducing outdoor exercise during high-pollution periods. It emphasises that timing, location, and activity type can change exposure, while personal actions do not replace broader emissions-reduction policy.
- WHO notes that staying indoors is only beneficial when indoor pollution is also controlled; cooking, smoking, incense, and outdoor infiltration can contribute to indoor exposure.
- WHO reports that a systematic review of real-world portable air-filter studies found indoor PM2.5 reductions in the range of 40–82% in the included settings. This is not a guaranteed result for every home or device and must not be turned into a personal promise.

### Indoor air quality
Use the hierarchy:
1. **Source control:** reduce/remove smoke and pollutant sources first.
2. **Ventilation:** bring in outdoor air when outdoor conditions are cleaner and it is safe/practical to do so; exhaust cooking pollution appropriately.
3. **Filtration:** use suitable particle filtration as a supplement, not as a substitute for source control and clean-air ventilation.

EPA’s home air-cleaner guide recommends matching portable air-cleaner clean-air delivery rate (CADR) to room size, keeping filters maintained, and avoiding devices that intentionally produce ozone. Ozone generators should not be used in occupied spaces.

### India-specific practical guidance
The National Centre for Disease Control (NCDC), Ministry of Health and Family Welfare materials advise reducing household sources such as solid-fuel smoke, mosquito coils/incense during poor air quality, indoor smoking, and waste burning; using cleaner cooking fuels where possible; protecting children and older adults from cooking smoke; and using damp cleaning rather than dry sweeping. Tailor ventilation to actual outdoor conditions rather than applying a fixed clock-time rule to every location.

## 2. Air-quality data providers

### A. Open-Meteo Air Quality API — forecast/context provider
- Documentation: https://open-meteo.com/en/docs/air-quality-api
- Endpoint: `https://air-quality-api.open-meteo.com/v1/air-quality`
- Geocoding: https://open-meteo.com/en/docs/geocoding-api
- Variables include PM2.5, PM10, CO, NO2, SO2, O3, and AQI variants.
- Forecasts are model-based. The global CAMS product is approximately 45 km resolution and 3-hourly; European CAMS is approximately 11 km and hourly. Current conditions are derived from model data, not a local reference monitor.
- Use this for forecast trends and scheduling comparisons. Label it **Modelled forecast** and include provider/model context. Do not call it a station observation or official CPCB AQI.
- Attribution and terms: https://open-meteo.com/en/terms

### B. India OGD / CPCB real-time air-quality resource — optional station pollutant provider
- Dataset page: https://data.gov.in/resource/real-time-air-quality-index-various-locations
- API resource ID: `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`
- API pattern: `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=YOUR_KEY&format=json&limit=100`
- The resource is attributed to CPCB / Ministry of Environment, Forest and Climate Change and is described as hourly. Fields reported by API catalogues include country, state, city, station, last_update, pollutant_id, pollutant_min, pollutant_max, pollutant_avg, and pollutant_unit.
- A free API key must be obtained from data.gov.in by the developer. Keep it server-side in `DATA_GOV_IN_API_KEY`.
- The government dataset warns that raw field-instrument values are shown without human intervention and may contain abnormal or instrument-error values.
- **Critical interpretation:** records are pollutant-specific. Do not treat `pollutant_avg` as an official composite AQI. Show station name, pollutant, value, unit, update time, and quality/freshness note. Do not calculate CPCB AQI unless the full official methodology, required pollutants, valid averaging windows, and input quality checks are implemented and independently tested.

### C. Optional future source: OpenAQ
- Documentation: https://docs.openaq.org/
- OpenAQ v3 provides location, sensor, measurement, and latest-value resources. Its “latest” value is the latest in a sensor series, but ingestion order can mean it does not necessarily equal the most recently ingested measurement.
- Use only if the access token, coverage, licensing, and station freshness are confirmed for the target deployment. Do not assume it is a complete substitute for CPCB.

## 3. India National AQI bands
CPCB public-information material describes these bands:
- Good: 0–50
- Satisfactory: 51–100
- Moderate: 101–200
- Poor: 201–300
- Very Poor: 301–400
- Severe: 401–500

Only use these category labels when the input is a verified India National AQI value calculated/provided on the official basis. Do not apply these bands to U.S. AQI, European AQI, hourly PM2.5, or an unverified estimate.

## 4. WHO guideline values — not instant alert thresholds
WHO 2021 guideline values include:
- PM2.5: 5 µg/m³ annual mean; 15 µg/m³ 24-hour mean.
- PM10: 15 µg/m³ annual mean; 45 µg/m³ 24-hour mean.

These are guideline averaging periods. Do not compare an individual hourly model value directly with the 24-hour or annual guideline and then claim a CPCB category or instant health threshold.

## 5. Recommendation evidence library
Use recommendation IDs, sources, evidence strength, and conditions. This starter library is guidance, not medical advice.

| ID | Recommendation | Conditions / rationale | Evidence source |
|---|---|---|---|
| R01 | Check the official local AQI/advisory before planning strenuous outdoor activity | Essential when official AQI or local alerts are available | CPCB AQI; WHO personal interventions |
| R02 | Move or reduce moderate-to-vigorous outdoor exercise during high-pollution episodes; consider an indoor alternative | Use official alert / verified high-risk signal; consider the user's circumstances | WHO personal interventions |
| R03 | Choose a lower-pollution time/location for necessary outdoor activity | Use observed/forecast trend, label uncertainty, do not promise safety | WHO personal interventions |
| R04 | Reduce indoor smoke sources: smoking, incense, mosquito coils, open burning | Prioritise source control during poor outdoor air | NCDC household advisory; EPA indoor air |
| R05 | Use cleaner cooking fuel where feasible and keep household members away from cooking smoke | Do not shame or assume users can switch immediately | NCDC household advisory |
| R06 | Use a kitchen exhaust that vents outdoors / safely ventilate while cooking | Balance indoor source removal with outdoor conditions and appliance safety | NCDC household advisory; EPA indoor air |
| R07 | Damp mop / damp dust instead of dry sweeping | Reduces resuspension of settled dust | NCDC household advisory |
| R08 | Ventilate when outdoor air is cleaner; close or reduce outdoor-air entry during high-pollution periods where safe | Must not suppress required combustion ventilation or create carbon-monoxide risk | WHO; EPA; NCDC |
| R09 | If buying a purifier, select particle filtration with appropriate CADR for room size; maintain filters | No purifier cleans every pollutant or guarantees health protection | EPA Guide to Air Cleaners |
| R10 | Avoid ozone generators; be cautious with ionisers/electronic cleaners that may emit ozone | Do not present as a safe particle-cleaning shortcut | EPA Guide to Air Cleaners |
| R11 | Consider public transit, carpooling, trip consolidation, or no-idling routines | Only when practical; do not recommend outdoor active travel under unsafe pollution conditions | Product sustainability principle; locally verified transport context |
| R12 | Do not burn waste, leaves, plastic, or crop residue; use designated disposal | Offer a local official reporting route only when verified | NCDC household advisory |

## 6. Provenance model required in code
Every air reading should carry:
- `provider`: stable provider key;
- `kind`: `official_aqi` | `station_observation` | `model_forecast` | `demo_fixture`;
- `pollutant` and `unit`;
- `value` and, if applicable, station/location name;
- `observedAt` or `forecastFor` timestamp;
- `retrievedAt` timestamp;
- `timezone`;
- `spatialResolution` or known limitation;
- `quality`: `valid` | `suspect` | `stale` | `unknown`;
- `sourceUrl` and attribution label.

If a provider returns malformed, missing, or implausible values, preserve the failure state. Do not silently substitute demo values.

## 7. Freshness and uncertainty UX
- Always show “Updated …” or “Forecast for …”.
- Treat freshness thresholds as application policy and show them; do not imply the data provider guarantees them.
- If station data are old or suspect, mark them stale/suspect and fall back to labelled model forecast where available.
- If only model forecasts exist, show the forecast curve and a clear model-resolution note.
- If neither source is available, offer general preventive guidance and prompt the user to check the official local advisory.

## 8. Core source links
1. WHO — Personal interventions and risk communication (4 Oct 2024): https://www.who.int/news-room/questions-and-answers/item/air-pollution-personal-interventions-and-risk-communication
2. WHO — Air quality and health / pollutant guideline values: https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants
3. EPA — Guide to Air Cleaners in the Home: https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home
4. EPA — Indoor Air Quality: https://www.epa.gov/air-quality/indoor-air-quality
5. EPA — Air cleaners and ozone guidance: https://www.epa.gov/indoor-air-quality-iaq/air-cleaners-hvac-filters-and-respiratory-viruses
6. NCDC / MoHFW — Public Health Advisory on Air Pollution and Health: https://ncdc.mohfw.gov.in/wp-content/uploads/2024/05/2-Public-Health-Advisory-on-Air-Pollution-and-Health-2021-Revised.pdf
7. NCDC / MoHFW — Household air-pollution advisory (2025 annexure): https://ncdc.mohfw.gov.in/wp-content/uploads/2025/11/Ministrys-DO-dated-01.11.2025.pdf
8. CPCB — About National AQI: https://cpcbccr.com/ccr_docs/About_AQI.pdf
9. Open-Meteo — Air Quality API: https://open-meteo.com/en/docs/air-quality-api
10. Open-Meteo — Geocoding API: https://open-meteo.com/en/docs/geocoding-api
11. OpenAQ — API docs: https://docs.openaq.org/
12. India OGD — Real-time AQI dataset: https://data.gov.in/resource/real-time-air-quality-index-various-locations

## 9. Do not do these things
- Do not invent hyperlocal street-level pollution readings from city coordinates.
- Do not describe a model forecast as a monitor reading.
- Do not merge US AQI, European AQI, CPCB AQI, or raw PM2.5 values into one unnamed number.
- Do not apply annual/24-hour WHO values to hourly samples as direct alert cut-offs.
- Do not promise that a mask, purifier, plant, or indoor routine makes polluted air “safe.”
- Do not claim an action reduces the city’s AQI or guarantees a health result.
