## Day 1 — 2026-12-21
**Hours worked:** Personal time untracked. The initial assisted setup session lasted about 18 minutes.
**Shipped today:** Read the assignment, initialized a local Git repository, created the typed workload/catalog contract, deterministic optimiser, intake validation, 16 passing automated tests, and initial architecture and delivery plan.
**Learned:** Pricing is not uniform: cache write/read, context bands, storage charges and batch eligibility differ across providers. DeepSeek's direct catalog currently documents only two distinct model families; do not manufacture a third model. Full replacement and partial routing are mutually exclusive plans for a line.
**Stuck on:** npm registry DNS is unavailable in the sandbox, so dependencies/type-check and frontend tooling cannot yet be installed. The initial engine uses synthetic test prices only. Need genuine customer conversations and a verified catalog with per-task quality sources.
**Tomorrow:** Finish source-backed rates and tiers, validate them against the engine, then begin the manual workload editor and results views.

## Day 2 — 2026-12-22
**Hours worked:** Personal time untracked. The recovered commit records the work but gives no session length.
**Shipped today:** Built a browser editor with local draft recovery and a first report. Added 20 rate cards across six providers, provisional task tiers, source tables and four tests. Verified the Day 1 archive against its Git hash. This work is in a separate checkout awaiting local integration.
**Learned:** Groq disallows stacking cache and batch. DeepSeek lists two direct models. Actual spend depends on request time and prefix reuse.
**Stuck on:** The Windows working tree was unavailable. Tier accuracy, third DeepSeek option and three genuine interviews remain open.
**Tomorrow:** Review the editor, discuss routing eligibility and scenario assumptions, then build results visualisations and server-only intake with spend protection.

## Day 3 — 2026-12-23
**Hours worked:** 0
**Shipped today:** Day off for online assessments. Recorded retrospectively on December 24.
**Learned:** No project work.
**Stuck on:** Day 2 still pending local integration.
**Tomorrow:** Verify and integrate the original bundle, then continue the workload flow.

## Day 4 — 2026-12-24
**Hours worked:** Personal time untracked. One recorded assisted session lasted about 18 minutes.
**Shipped today:** Recovered the original December 22 commit by fast-forward. Added editable Gemini intake, a savings chart, quality-aware comparisons, local report links and preview images, private lead storage, a Resend integration and CI configuration. All 28 tests passed locally. Checked manual fallback and mobile sharing in a browser. Prepared interview questions. No formal interviews recorded.
**Learned:** A “good enough” task could route easy calls below its chosen tier. The pilot now respects the same floor, and the report keeps an unselected routing alternative separate. An unaffordable quality target shows the baseline.
**Stuck on:** Provider calls used simulated responses. Live Gemini, email delivery, deployment, remote CI, pricing review and three real interviews remain outstanding.
**Tomorrow:** Audit rates, tiers and calculation edge cases. Review interview evidence and verify integrations when credentials are configured.

## Day 5 — 2026-12-25
**Hours worked:** Personal time untracked. The recorded assisted session ran from 10:09 to 10:23 IST.
**Shipped today:** Applied the Petrol & Apricot palette to the editor and savings report. Added visible model rates, editable estimate labels and a monthly cost comparison. Reviewed provider pricing and provisional quality tiers. Corrected Mistral cache rounding and cache attribution when batch cannot stack. All 33 local tests passed. Checked desktop and phone-width layouts in Chrome.
**Learned:** When one of two requests goes to batch, the remaining request cannot hit its own cold prefix. The previous proportional estimate credited a fraction of a cache hit.
**Stuck on:** Preliminary comments raised the possibility of reusing prior answers. Follow-up is pending on role, company stage, paid API usage, spend and permission to quote. No interviews confirmed complete. Semantic caching remains a proposal outside the savings estimate. DeepSeek lists two distinct direct models. Gemini intake and email remain simulated. Live trials, hosting and remote CI await review.
**Tomorrow:** Polish the app, finish the remaining documentation and prepare the demo and deployment for review. Check interview evidence and the fifth genuine development date.

## Day 6 — 2026-12-26
**Hours worked:** Personal time untracked. The first assisted session ran from 10:05 to 10:22 IST. Follow-up work began at 10:31 IST and continued in separate sessions through the evening.
**Shipped today:** Moved development to dedicated PostgreSQL 18 databases, retaining loopback SQLite. Added cross-pool contention and privacy tests, per-workload calculations and quality checks, a percentage example in the intake prompt and a semantic caching caution without savings credit. Recorded a captioned local demo and five screenshots. Prepared the entrepreneurship files, technical documentation and retrospective draft for review. Verified five genuine commit dates. A clean local install, type check, lint with warnings, build and tests passed. PostgreSQL ran 39 tests, SQLite ran 38 with one PostgreSQL-only skip. A later feedback pass added per-request prices and checks for escalations, retrieval quality and cost per successful task. Updated three role-only summaries and the local walkthrough. The expanded suite passed 41 tests with PostgreSQL and 40 with SQLite, with one PostgreSQL-only skip. After publication approval, added a Render blueprint, HTTPS origin handling and a database health probe. The probe brought the PostgreSQL run to 42 passing tests and SQLite to 41 with one skip. Published main to GitHub, verified the first workflow and deployed SpendLens and PostgreSQL 18 to Render in Singapore. The hosted mobile audit scored 99 / 100 / 100. Confirmed live database health, report creation, label redaction and PNG generation using synthetic data. Tested Gemini extraction and one Resend delivery to the owner's inbox. Updated the walkthrough using the captured extraction and a recipient-free rendering of that email. Added Brevo delivery with a manual switch back to Resend. All 45 PostgreSQL tests passed. SQLite passed 44 and skipped the PostgreSQL contention case.
**Learned:** Eighty simultaneous reservation attempts across two pools consumed exactly ten slots. Reserving space for the browser editor removed the measured layout shift. Local mobile Lighthouse improved from 78/100/96 to 100/100/100. The launch plan assumes a 2% report-to-contract rate, still unvalidated.
**Stuck on:** Three sets of customer responses received. The participants requested privacy. Notes use roles and paraphrases. Duration and exact quotes remain unconfirmed, leaving gaps against the brief. DeepSeek documents two distinct direct text models. Resend delivery beyond the owner requires a verified sending domain. Candidate retrospective and time review remain open. The free database has a limited lifetime. See DEVLOG.md for the six-feature audit.
**Tomorrow:** Audit the final evidence, Git dates, URLs, checks and submission readiness on December 27. Obtain candidate approval before submitting.

**Time estimate recorded December 27.** I estimate that I spent 14–15 hours on SpendLens in total. I took December 23 off for online assessments. I didn’t track personal hours by day. The timed sessions above capture parts of the assisted workflow and may overlap with my own time, so I haven’t added them to the estimate.

**December 27 verification.** Configured a Brevo key restricted to transactional email on Render. Checked the live app, database health, sample report and preview. Sent one sample from the deployed app and verified the exact report link in a separate inbox. No recipient details or credentials are included here.
