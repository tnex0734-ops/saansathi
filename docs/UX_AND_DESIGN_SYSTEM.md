# UX Direction and Design System

## 1. Experience principle
**Calm clarity in a stressful environment.** The UI should make the next useful action obvious without amplifying fear. Avoid a wall of pollutant numbers, a generic chat-first screen, and a red-alert dashboard aesthetic.

## 2. Visual direction
- Editorial, warm, breathable, modern, and trustworthy.
- Soft neutral canvas with deep evergreen/ink typography.
- Teal/leaf accents for positive actions; amber for caution; muted red only for serious warning states.
- Use real hierarchy, strong whitespace, readable cards, subtle borders, and purposeful micro-interactions.
- Avoid gradients everywhere, glassmorphism overload, neon colours, oversized rounded cards, generic AI sparkle decoration, and stock “lungs in a city” imagery.
- Use simple line illustrations or abstract airflow motifs only where they clarify a concept.

## 3. Starter tokens
These are proposed design tokens; validate contrast in the implementation.

```css
:root {
  --canvas: #F6F7F2;
  --surface: #FFFFFF;
  --surface-soft: #EDF2EC;
  --ink: #172B29;
  --ink-muted: #5D706B;
  --line: #DCE5DD;
  --brand: #1F5B50;
  --brand-soft: #DDECE5;
  --accent: #D99A43;
  --caution: #A96824;
  --danger: #A8403B;
  --success: #34735C;
  --focus: #2A76B7;
}
```

Use CSS variables and ensure text/background contrast. Colour must never be the only indicator of data status.

## 4. Typography and spacing
- Use one high-quality sans-serif family with clear numeral forms; prefer Geist Sans or Inter with system fallbacks.
- Use a restrained scale: display headline, page title, section title, body, metadata, and small labels.
- Body text should be comfortable on a 390px-wide phone. Never use low-contrast tiny text for source/freshness details.
- Base spacing on a 4px/8px rhythm.
- Keep reading width controlled on desktop; keep mobile touch targets comfortably large.

## 5. Navigation
Mobile: compact bottom navigation for Today, Ask, Home Air, Impact, and Community. Place settings/privacy under profile/menu. Desktop: restrained side navigation with the same information architecture.

## 6. Screen inventory
1. **Welcome:** one clear promise, one short explanation, privacy-first location setup.
2. **Location setup:** searchable city/postcode, optional browser location, visible manual override.
3. **Family routine setup:** compact step-by-step choices, not a long form; use skip/unknown where possible.
4. **Today dashboard:** location + source status, clear pollutant snapshot/trend, family priority note, time-based action plan, one visible next action.
5. **Action detail:** why it matters now, steps, effort/cost, what the impact counter measures, evidence reference.
6. **Ask Saansathi:** contextual chat with suggested questions; source chips and caveat when data is incomplete.
7. **Home Air:** cooking, dust, smoke, ventilation, filtration checklist and practical low-cost actions.
8. **Impact:** action log and honest proxies with “How we count this” details.
9. **Community:** one or more small collective challenges, participation privacy, demo labels when seeded.
10. **Settings & Sources:** location, language, privacy, API/source descriptions, data freshness, reset/delete.

## 7. Today dashboard content hierarchy
1. Greeting + selected location + timestamp.
2. Air context card with `Observed`, `Modelled`, `Stale`, or `Demo` state always visible.
3. “What this means for your family” summary.
4. “Your day, adjusted” timeline with 3–5 actions, sorted by urgency/time.
5. Indoor air quick check.
6. Community action, if available.
7. Impact since setup.

## 8. Interaction details
- Every button works; every card that looks clickable has a destination/action.
- Use progressive disclosure for evidence and calculations; do not hide source provenance.
- Use skeletons for loading and distinct empty/error states.
- Reduced-motion preference must be respected.
- Use a toast for save/log feedback, but keep status changes accessible to screen readers.
- Keep the current location visible and easy to change.
- Provide a “Why am I seeing this?” disclosure on recommendations.

## 9. Content tone examples
Good: “Your forecast shows a higher PM2.5 period around the morning commute. Could you combine the short errands and use the metro for the longer trip?”

Avoid: “The air is deadly. Stay inside or your family will get sick.”

Good: “This is a model forecast, not a nearby monitor reading. Check the official local advisory before outdoor sports.”

Avoid: “Your AQI is 287” when the number is actually a US AQI or model-derived proxy.

## 10. Accessibility quality bar
- Target WCAG 2.2 AA colour contrast.
- Keyboard operation, logical focus order, visible focus rings, skip link, labelled inputs, ARIA live status where required.
- Do not rely on colour alone for AQI/data status.
- Minimum comfortable touch size; avoid hover-only actions.
- Respect reduced motion, browser zoom, and text scaling.
