# Product Brief — Saansathi

## 1. Product definition
**Saansathi** is a GenAI-powered family and community air-action planner. It combines location-aware air-quality context, household routines, and evidence-backed rules to create understandable daily actions for periods of winter smog and urban air pollution.

It answers the question most AQI dashboards leave unanswered:

> “Given the air outside and the way my family lives today, what should we do differently—and why?”

## 2. The problem
People receive AQI numbers, warning colours, and generic advice, but still have to translate those signals into decisions: when to take a child to school, whether to exercise outdoors, when to ventilate the home, how to reduce cooking smoke, and what lower-emission commute choices remain practical.

Generic advice often fails because it ignores family composition, travel patterns, housing, cooking fuel, budget, and the time of day. Poorly sourced AI advice can also create false reassurance or unsafe recommendations.

## 3. Product promise
Turn air-quality information into **small, specific, explainable actions** that fit a household’s real day.

## 4. Primary users
- Urban families planning school, work, errands, exercise, and home routines.
- Households with children, older adults, or members who may be more vulnerable to polluted air.
- Community organisers, resident welfare associations, and neighbourhood groups coordinating practical low-emission actions.

## 5. Core differentiator: an evidence-backed action engine
The product has three layers:
1. **Context layer:** air-quality readings/forecasts, source, timestamp, location precision, weather context when useful, and household routine.
2. **Safety and recommendation layer:** deterministic rules select permitted actions from a curated evidence-linked library.
3. **GenAI layer:** Gemini adapts the selected actions to the family’s context, explains the reason and trade-off in plain language, answers follow-up questions, and produces structured content. It cannot invent sources, thresholds, or impact numbers.

## 6. Main product pillars
### A. Know the air
Show PM2.5 / PM10 and other available pollutants, time-of-day trend, data source, whether it is observed or modelled, timestamp, and freshness. If a verified official CPCB AQI is unavailable, say “AQI unavailable” rather than silently substituting a different index.

### B. Know your family
A short setup captures location, schedule, commute mode, home cooking/ventilation habits, purifier availability, budget band, language, and an optional broad “extra-caution household member” flag. Avoid collecting names, exact diagnoses, or unnecessary personal details.

### C. Plan the day
Create a time-based plan: morning commute, school/work window, midday ventilation check, cooking, evening errands, and exercise. The plan should include a realistic alternative, not simply say “stay inside.”

### D. Improve indoor air
Provide practical source-control, clean-air ventilation, and filtration guidance. Prioritise affordable steps before suggesting purchases. Explain trade-offs (for example, close windows during a high-pollution episode but ventilate when outdoor air improves, and safely exhaust cooking smoke).

### E. Choose cleaner routines
When air quality permits, encourage walking, cycling, transit, carpooling, trip consolidation, and avoiding engine idling. Never encourage outdoor active travel simply because it is lower-emission when pollution conditions make it unsafe.

### F. See the impact
Track actions and transparent proxies:
- high-pollution outdoor activity blocks moved or rescheduled;
- solo-vehicle kilometres replaced or avoided (only when the user supplies the distance);
- indoor pollution sources avoided or controlled;
- clean-air routines completed;
- community participation counts.

Do not convert these into health-benefit percentages, PM mass avoided, or CO2 savings without a validated local method and cited emission factors.

### G. Act as a community
Offer small, repeatable neighbourhood challenges: no engine idling at school gates, no open waste burning, shared commute days, and practical awareness nudges. The MVP may use a clearly marked demo neighbourhood, but must not imply real community participation or measured local pollution reductions.

## 7. Product personality
Calm, useful, respectful, practical, and science-aware. Never alarmist, shaming, preachy, or falsely reassuring. Use plain language and explain acronyms on first use.

## 8. Working success measures
- A new user can configure a household and see a relevant plan quickly.
- Every recommended action includes a reason, timing, and evidence reference.
- A user can tell whether data is observed, modelled, stale, or demo data.
- A user can complete/log actions and understand exactly what the impact counter measures.
- The assistant refuses unsafe or unsupported requests and provides a safer alternative.
- The full experience is usable on a phone, including keyboard navigation and screen readers.

## 9. Out of scope for the first build
- Medical diagnosis, risk scoring, treatment, or medication recommendations.
- Personal exposure-dose measurement or prediction without validated sensors and methodology.
- Guaranteed health benefits, pollution reductions, or official compliance claims.
- Unverified hyperlocal AQI or traffic/route data presented as live.
- Publicly exposing family profiles, health flags, or precise location.
- A large social network, paid purifier marketplace, or complex account system.
