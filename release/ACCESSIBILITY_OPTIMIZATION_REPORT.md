# Accessibility Optimization Report — Saansathi

**Branch:** `score-optimization-96-41`  
**Date:** 28 November 2026  
**Target Standard:** WCAG 2.2 AA  
**Verification:** React Testing Library keyboard/semantic assertions (`ui-components.test.tsx`) + headless Chromium Playwright run (`http://localhost:3100`, `consoleErrors: []`)

---

## 1. Accessibility Improvements Implemented

| Component / Route | Accessibility Gap Found | Fix Implemented | Proof |
|---|---|---|---|
| [app-shell.tsx](../src/components/app-shell/app-shell.tsx) | `LocationPicker` dialog (`role="dialog"`, `aria-modal="true"`) lacked a keyboard **focus trap** (`Tab`/`Shift+Tab` could leave the dialog behind the backdrop) and body scroll lock. | Added `dialogRef` focus-trap keydown handling wrapping `Tab` (last -> first) and `Shift+Tab` (first -> last) across enabled visible controls, plus `document.body.style.overflow` lock/restore while preserving `Escape` & trigger focus restoration. | Verified in `ui-components.test.tsx` (`Tab`/`Shift+Tab`) and Playwright `mobileLocationTrapEscapeAndFocusRestore`. |
| [hourly-trend-chart.tsx](../src/components/air-quality/hourly-trend-chart.tsx) | `#hour-slider` announced numeric array index `0..23` without meaningful pollutant context; forecast `<table>` omitted `<caption>`, `scope="col"`, and `scope="row"`. | Added `aria-valuetext` (`"13:00: 42 micrograms per cubic metre PM2.5"`) on `#hour-slider`, `<caption className="sr-only">`, `<th scope="col">`, and `<th scope="row">` cells. | Verified in `ui-components.test.tsx` & Playwright `chartTableToggleAndCaptions`. |
| [setup-wizard.tsx](../src/components/onboarding/setup-wizard.tsx) | Step tabs (`1. Location`, `2. Travel & day`, `3. Home & caution`) lacked `aria-current="step"`; clicking Next on Step 1 without a location only showed a transient toast. | Added `aria-current={step === item.id ? "step" : undefined}` on step tabs and an inline `role="alert"` validation message cleared on location choice. | Verified in `ui-components.test.tsx`. |
| [saansathi-provider.tsx](../src/components/providers/saansathi-provider.tsx) | `<html lang>` stayed `"en"` even when household selected Hindi (`hi`). | Added `document.documentElement.lang = profile.language` synchronization effect on hydration/change. | Verified in `ui-components.test.tsx` (`lang === "hi"`). |
| [ask/page.tsx](../src/app/ask/page.tsx) | Assistant loading state rendered spinner only inside submit button with no status announcement; `"Log action"` button used `min-h-[34px]`. | Added `role="status"` / `aria-live="polite"` status message during `loading`; increased `"Log action"` and `"Follow up"` controls to `min-h-[40px]`. | Verified by visual/build check & Playwright `/ask` walkthrough. |
| [action-card.tsx](../src/components/action-plan/action-card.tsx), [air-sources-grid.tsx](../src/components/dashboard/air-sources-grid.tsx), [impact/page.tsx](../src/app/impact/page.tsx), [settings/page.tsx](../src/app/settings/page.tsx) | Accordion/drawer toggles lacked `aria-controls` IDs linking toggles to their panels; secondary inline buttons used `min-h-[34px]`–`min-h-[38px]`. | Added matching `aria-controls` + `id` attributes across disclosures (`ActionCard`, provenance panel, Impact methodology panel), `role="region"` on inline km drawer, and raised interactive control heights to `min-h-[40px]` cleanly. | Verified across build, RTL, and Playwright E2E checks. |

---

## 2. Preserved Colour Contrast Verification (WCAG 2.2 AA)

Computed programmatically from [globals.css](../src/app/globals.css) tokens (all 17 pairs `>= 4.94:1`):
- `--ink` on `--surface` / `--canvas`: `14.85:1` / `13.79:1`
- `--ink-muted` on `--surface` / `--canvas` / `--surface-soft`: `6.81:1` / `6.33:1` / `6.00:1`
- `--brand` on `--surface` / `--brand-soft` / `--canvas`: `7.86:1` / `6.44:1` / `7.30:1`
- `#ffffff` on `--brand` / `--danger`: `7.86:1` / `6.07:1`
- `--danger` on `--danger-soft`: `5.17:1`
- `--caution` on `--caution-soft` / `--surface` / `--canvas`: `4.94:1` / `5.67:1` / `5.27:1`
- `--success` on `--success-soft`: `5.64:1`
- `--demo-ink` on `--demo-bg`: `9.53:1`
- Modelled `#1e4d73` on `#eaf2f8`: `7.85:1`

## 3. Manual Screen-Reader Note
Full automated JSDOM semantic queries and headless Chromium keyboard focus checks passed after all edits; native OS screen reader audio output (NVDA / VoiceOver) remains a recommended manual final check on physical devices.
