---
name: end-to-end-qa-release
description: Use when testing a feature end to end, preparing a hackathon submission, checking security, validating a production build, creating a demo, or preparing GitHub release.
---
# End-to-End QA and Release Skill

1. Read `docs/IMPLEMENTATION_AND_QA_PLAN.md` and the official submission intake sheet.
2. Translate acceptance criteria into tests before final polish.
3. Run lint, TypeScript checks, unit/integration tests, and production build; fix failures.
4. Test no-key, API outage, malformed data, stale data, and demo-data states.
5. Verify safety conditions, model-output validation, recommendation allow-list, and impact formulas.
6. Inspect mobile, tablet, and desktop screenshots; check keyboard navigation, accessible labels, contrast, and reduced motion.
7. Check for dead controls, broken routes, console errors, placeholder copy, unlabelled demo data, and false claims.
8. Scan for API keys, `.env` files, personal data, and unsafe client-side secret exposure.
9. Update README, build log, traceability, source attribution, known limitations, and setup instructions.
10. Record the real demo with the organiser's time/format requirements. Never edit away demo labels or present fixtures as live data.
11. Inspect the final Git diff and repository status. Use clean conventional commits; never force-push or publish without explicit approval.
12. Report exact test outcomes and unresolved limitations honestly.
