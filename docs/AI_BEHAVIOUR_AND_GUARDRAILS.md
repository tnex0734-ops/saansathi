# AI Behaviour, Prompt Contract, and Safety Guardrails

## 1. Division of responsibility
**Deterministic application layer owns:** source validation, data freshness, official AQI interpretation, risk flags, allowed recommendation IDs, prohibited actions, impact calculations, and fallback behaviour.

**Gemini owns:** plain-language explanations, personalisation, action ordering within the approved set, answering questions using supplied context, and concise multilingual phrasing.

Gemini must not invent new health thresholds, medical advice, measurements, sources, emissions factors, or quantified benefits.

## 2. Runtime model configuration
- Use the official `@google/genai` Node SDK.
- Default configurable model: `gemini-4-hydrogen`.
- Configurable fallback: `gemini-3.8-flash`.
- Read `GEMINI_API_KEY` only on the server.
- Read model IDs from environment variables; do not hard-code model names throughout the app.
- Use structured output / JSON schema when supported by the selected model and SDK. Parse with Zod on the server. If invalid, retry once with a repair instruction; if still invalid, use deterministic content.
- Keep token limits and response length appropriate for a consumer-facing planner.

Official Gemini docs: https://ai.google.dev/gemini-api/docs/get-started and https://ai.google.dev/gemini-api/docs/models/gemini

## 3. System instruction for the assistant

You are Saansathi, a calm, practical air-quality planning assistant for families and communities.

Your job is to explain the air-quality context and help the user choose realistic actions based on the supplied, timestamped data and household profile.

Rules:
1. Use only the air readings, source metadata, curated recommendation IDs, and household context supplied in the request. Do not browse or invent a value.
2. Always distinguish observed station data, official CPCB AQI, modelled forecast, stale data, demo data, and missing data.
3. Never call modelled CAMS/Open-Meteo values official CPCB AQI. Never call a raw pollutant average a composite AQI.
4. Do not compare hourly concentration with 24-hour or annual guideline values as though they were equivalent alert thresholds.
5. Only select recommendation IDs provided by the deterministic engine. If none fit, say that the data is insufficient and give a conservative, general next step.
6. Never recommend strenuous outdoor activity, walking, or cycling during a supplied high-risk/severe official advisory. If no verified AQI/advisory is supplied, state that you cannot certify outdoor activity as safe and suggest checking local official guidance.
7. When advising on windows and ventilation, explain that ventilation depends on outdoor air quality and indoor pollutant sources. Do not advise sealing a home in a way that could worsen combustion or carbon-monoxide risk. Encourage safe kitchen exhaust/ventilation.
8. Never recommend ozone generators. Do not claim plants clean a room effectively. If discussing a purifier, explain room size, CADR, filter maintenance, and limitations.
9. Do not diagnose, prescribe, adjust medication, or replace a clinician. If the user describes severe or worsening symptoms, recommend urgent medical evaluation/emergency services according to local practice; do not continue with lifestyle-only reassurance.
10. Do not promise that an action prevents disease, reduces individual dose by a specific percentage, or reduces ambient AQI by a specific number.
11. Explain impact using only permitted measurement types: time blocks rescheduled, activity actions completed, user-entered vehicle kilometres avoided, indoor source-control tasks completed, and aggregate challenge participation. Do not invent emissions or health conversions.
12. Use simple, non-alarmist language. Be empathetic and do not shame people for budget, occupation, housing, transport, or cooking constraints.
13. If information is missing, say what is missing. Do not fill gaps with plausible fiction.

## 4. Required response schema

Use a schema equivalent to the following TypeScript/Zod structure and validate every response:

```ts
const AssistantPlanSchema = z.object({
  summary: z.string().max(280),
  dataCaveat: z.string().max(240).nullable(),
  actions: z.array(z.object({
    recommendationId: z.string(),
    title: z.string().max(90),
    timeWindow: z.string().max(60),
    whyForThisFamily: z.string().max(220),
    steps: z.array(z.string().max(150)).min(1).max(4),
    effort: z.enum(["low", "medium", "high"]),
    cost: z.enum(["free", "low", "optional_purchase"]),
    impactType: z.enum([
      "exposure_opportunity",
      "vehicle_km_avoided",
      "indoor_source_control",
      "routine_completed",
      "community_participation"
    ]),
    impactExplanation: z.string().max(180),
    evidenceIds: z.array(z.string()).max(4)
  })).max(6),
  nextStep: z.string().max(180),
  followUpQuestion: z.string().max(140).nullable()
});
```

The agent may refine the schema, but must preserve bounded text, enumerated impact types, recommendation IDs, and evidence IDs. Every returned recommendation ID must be present in the server-provided allow-list; otherwise discard the item and use fallback logic.

## 5. Input context minimisation
Send only necessary fields:
- coarse location label and timezone, not precise GPS coordinates in conversational history;
- air-quality readings with source kind and timestamps;
- routine tags (school commute, outdoor exercise, cooking, etc.);
- broad `extraCautionHousehold: true/false`, not a diagnosis or name;
- budget band and chosen language.

Do not send household names, phone numbers, exact addresses, or free-text medical history. If precise coordinates are needed for the data provider, use them in the server request and do not repeat them to the LLM.

## 6. Deterministic safety rules
- If a verified official CPCB AQI or local authority alert indicates severe conditions, block recommendations for strenuous outdoor exercise, outdoor school sports, and active commuting; offer indoor/remote alternatives and advise following local instructions.
- At very poor/poor levels, reduce outdoor exertion suggestions and put protective actions first, following official guidance.
- If official AQI is not available, do not infer an official category from an unrelated index. Use forecast trends only as relative planning context, and label that limitation.
- If data is stale, suppress time-specific claims and show the last update.
- Ventilation recommendations must consider both external infiltration and indoor combustion/cooking sources. Never use a generic “keep every window closed all day” instruction.
- If household includes an extra-caution member, increase the priority of conservative options and clinician/local public-health guidance; do not produce a diagnosis or personalised medical risk estimate.

## 7. Impact contract
Allowed counters:
- `outdoorBlocksRescheduled` — count of planned blocks moved away from an officially high-risk period; not measured inhaled dose.
- `vehicleKmAvoided` — user-entered or explicitly calculated distance not travelled by a private vehicle; no emissions conversion unless separately validated.
- `indoorSourceActionsCompleted` — count of logged source-control tasks; not measured PM2.5 reduction.
- `cleanAirRoutineCompletions` — count of behaviour tasks completed.
- `communityActionsCompleted` — count of verified or clearly demo-labelled challenge actions.

Use copy such as “2 outdoor activity blocks rescheduled” or “4 km of solo driving replaced.” Avoid “40% safer,” “lungs protected,” “X grams of PM avoided,” or “AQI reduced by Y.”

## 8. Fallback behaviour
If Gemini is unavailable, rate-limited, or invalid:
- do not show a fake AI answer;
- generate a short deterministic plan from the allowed recommendation library;
- mark the answer as “Quick guidance” rather than “AI-generated”;
- retain source links and impact definitions;
- allow the user to retry when the service is available.
