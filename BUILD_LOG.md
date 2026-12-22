## Day 1 — 2026-12-21
**Hours worked:** 0.3 (approximate elapsed AI-assisted setup session; candidate's own time not yet logged)
**Shipped today:** Read the assignment, initialized a local Git repository, created the typed workload/catalog contract, deterministic optimiser, intake validation, 16 passing automated tests, and initial architecture and delivery plan.
**Learned:** Pricing is not uniform: cache write/read, context bands, storage charges and batch eligibility differ across providers. DeepSeek's direct catalog currently documents only two distinct model families; do not manufacture a third model. Full replacement and partial routing are mutually exclusive plans for a line.
**Stuck on:** npm registry DNS is unavailable in the sandbox, so dependencies/type-check and frontend tooling cannot yet be installed. The initial engine uses synthetic test prices only. Need genuine customer conversations and a verified catalog with per-task quality sources.
**Tomorrow:** Finish source-backed rates and tiers, validate them against the engine, then begin the manual workload editor and results views.

## Day 2 — 2026-12-22
**Hours worked:** Candidate time unreported. Automated work recorded separately, no candidate hours inferred.
**Shipped today:** Built a browser editor with local draft recovery and a first report. Added 20 rate cards across six providers, provisional task tiers, source tables and four tests. Verified the Day 1 archive against its Git hash. This work is in a separate checkout awaiting local integration.
**Learned:** Groq disallows stacking cache and batch. DeepSeek lists two direct models. Actual spend depends on request time and prefix reuse.
**Stuck on:** The Windows working tree was unavailable. Tier accuracy, third DeepSeek option and three genuine interviews remain open.
**Tomorrow:** Review the editor, discuss routing eligibility and scenario assumptions, then build results visualisations and server-only intake with spend protection.
