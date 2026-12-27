# Development record

[BUILD_LOG.md](BUILD_LOG.md) contains the daily entries and time notes. This index records how to verify the work. The [submission form](https://forms.gle/yXVGWcZbfhiVHyT57) asks for both files.

- 21 December · `a96764a` established typed workload validation and deterministic pricing.
- 22 December · `5eb6c3f` added the catalog, multi-workload editor, draft persistence and comparison view. The original commit identifies its author as SpendLens build assistant.
- 23 December · Online assessments. No project work reported.
- 24 December · Verified the original Git bundle, checked the parent against local history, and fast-forwarded main. The recovered 20 tests, type check and build passed locally. A browser check confirmed $300 per month for the sample and restored a two-line draft after a reload.

- 25 December · Updated the editor and savings report, reviewed the catalog and fixed partial-block and non-stacking cache estimates. See [TESTS.md](TESTS.md) for the simulated intake and Chrome checks.

- 26 December · `54fba12` added PostgreSQL and contention tests. `ba5a7a0` exposed calculation order and fixed the initial layout shift. `fd69f08` tied launch channels to acquisition costs. Added five screenshots, a captioned local demo and a review draft of the retrospective.

- 27 December · Checked the five development dates, public links, demo and CI. The deployed app initially returned HTTP 502, then served the health check, both sample reports and preview image successfully. Matched the pricing format to the brief, checked each model’s documented rates against the engine and linked the two filenames used for customer evidence. Recorded the overall time estimate and reviewed the AI disclosure and ratings.

## Six-feature audit · December 26

| Brief item | Verified | Still open |
|---|---|---|
| Workload input | Six providers, 20 models, multi-line editing, per-task quality and reload recovery | [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) listed two distinct direct models on recheck. No third entry fabricated. |
| Plain-English intake | Structured schema, labelled estimates, correction, rejection and manual fallback using simulated responses | Hosted extraction passed on a synthetic example. Failure cases tested with fixtures. |
| Cost engine | Current price, replacements, cache, batch, routing and optional commitment with isolated fixtures | Recheck rates at submission and test uncertain tiers against real workloads |
| Results | Desktop, 390px and 320px layouts, ordered arithmetic, contributions and both offer thresholds | Live mobile Lighthouse passed at 99 / 100 / 100. Repeat after material UI changes. |
| Lead capture | PostgreSQL record and acceptance flag, unsuccessful email, quota, concurrency and client throttling | Verified the report link in the Resend owner's inbox and a separate Gmail inbox through Brevo. Confirm proxy behaviour under real traffic. |
| Sharing | Unique report URLs, server-side recalculation, public HTML, separate lead data and dynamic social image | Live report and PNG verified. Social platform rendering remains untested. |

## Before submission

The [official brief](https://drive.google.com/file/d/17nMbCg5CH6WkvhUgVG8o-EIyGIiaJ2YZ/view) calls for three genuine 10–15 minute conversations with people paying for LLM APIs, names or initials, and at least three direct quotes per interview. [Customer notes](CUSTOMER_CONVERSATIONS.md) contain three role-only summaries at the participants’ request. The source wording is approximate, so the notes use paraphrases. Duration and exact quotes remain unconfirmed. Respect the request for privacy even if this leaves a gap against the brief.

SpendLens is [live on Render](https://spendlens-05ia.onrender.com/) using Node.js and PostgreSQL 18 in Singapore. The [retrospective](RETRO.md) covers architecture decisions, AI assistance and self-assessment. The [daily log](BUILD_LOG.md) distinguishes the overall personal estimate from individual assisted sessions.

## Verification

Use `npm ci --ignore-scripts`, then `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Use `node scripts/check-submission.mjs` in a full clone to check tracked paths, daily headings and original author dates. This checks structure only. Verify the public repository, deployed URL, interview evidence, screenshots, demo, live email delivery, green checks and mobile audit separately.
