# Test inventory

Node 24, after `npm ci --ignore-scripts`. From the repository root run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. The default suite uses isolated in-memory SQLite and skips one PostgreSQL-only test. No Gemini, Brevo or Resend keys are used. The rate cards in tests/fixtures.ts are synthetic.

## PostgreSQL integration

Create a dedicated empty database ending in `_test` and set `TEST_DATABASE_URL` in the shell. The test role needs permission to create and drop its own schemas. Run `npm test` again. Each case creates a random schema inside the test database and removes only that schema on teardown. Never supply a production database. The application reads `DATABASE_URL` separately. The CI workflow exercises both backends.

December 26 local result — 45 passed with PostgreSQL 18, including concurrent reservations through two pools, redaction of stored and rendered reports, and lead persistence. SQLite passed 44 with the PostgreSQL contention case skipped. The [first public workflow](https://github.com/RSAgr/SpendLens/actions/runs/51903509179) passed, including the separate PostgreSQL job step.

## tests/catalog.test.ts

The catalog check matches each model to one entry under its provider in [the price list](PRICING_SOURCES.md). It checks the numeric rates, prefix threshold, HTTPS link format and check date offline. Checking the live provider pages is a separate review.

Run `node --test tests/catalog.test.ts`.

- catalog covers six providers with unique IDs, documented pricing and task ratings
- catalog scenarios reconcile every marginal saving on supported tasks
- peak DeepSeek and Groq batch rates use different discount policies
- Gemini Carbon uses its 4096 token prefix threshold
- Mistral counts only full 64-token blocks including exact percentage boundaries

## tests/engine.test.ts

Run `node --test tests/engine.test.ts`.

- baseline is volume times per-token input and output rates
- cheapest eligible replacement beats the expensive flagship
- frontier requirement prevents downgrade and routing
- cache write and read prices honor minimum prefix eligibility
- no double counting: cache and batch apply only after replacement/routing
- stacking uses marginal batch saving after cache, not baseline discount
- routing never lowers the required tier and is separate from a replacement
- no affordable frontier option keeps baseline without inventing a discount
- context constraints exclude incompatible replacement
- long context rate band switches only above threshold
- nonstacking batch never applies a second discount to cached tokens
- multiple lines sum correctly; annual savings are twelve months
- bad input is rejected instead of silently generating a bill
- nonstacking leaves one cold realtime call when half of two requests are batched
- keep all traffic cached when batching would cost more
- skip caching when cold writes and storage exceed read savings
- empty workload cannot produce a zero-dollar report

## tests/explanation.test.ts

Run `node --test tests/explanation.test.ts`.

- auditable baseline and full switch omit the unselected routing pilot and private labels
- each displayed step starts with the previous subtotal and commitment stays separate
- unattainable tier suppresses recommendations and hypothetical credits
- sub-cent request prices stay visible and task success requires a separate replay
- quality checks distinguish support escalations from retrieval quality

## tests/intake.test.ts

Run `node --test tests/intake.test.ts`.

- valid intake preserves fields and inference labels
- invalid model, token types, and non-finite numbers are rejected
- invalid percentages, tasks and inferred keys are rejected
- empty or oversized response is rejected

## tests/server.test.ts

Run `node --test tests/server.test.ts`.

- Gemini accepts structured rows and rejects malformed, oversized and interrupted output
- AI off, invalid length and provider failure return actionable errors
- concurrent intake requests respect the global daily cap across clients
- reservations expire on the next UTC day
- spoofed forwarded addresses cannot bypass direct per-IP limits on intake and leads
- report is recomputed, redacted, shareable and linked from a simulated transactional email
- email rejection is surfaced without claiming delivery and invalid reports cannot be emailed
- two PostgreSQL pools share the client salt and reserve exactly ten slots under contention
- percentage example separates delay-tolerant requests and repeated tokens before comparison
- report endpoint enforces editor limits even when bypassing the browser
- health probe checks storage without exposing settings or spending a reservation
- Brevo receives only the sender, recipient and public report message
- Brevo errors and missing receipts leave the lead unconfirmed without retrying through Resend
- incomplete Brevo settings disable delivery even with Resend configured

## Browser checks · December 26

Using a temporary isolated Chrome test harness and simulated providers, checked 1440, 390 and 320 CSS pixels. Confirmed inferred labels before comparison, corrected and restored a draft, compared the $300 example, expanded the calculations, requested a call at high savings, followed the shared link and checked that a private label and email were absent. Checked low savings, two workloads after reload and horizontal overflow at each captured step. [Walkthrough](docs/media/walkthrough.mp4).

Lighthouse 13.9.1 mobile on the local home page first scored 78 / 100 / 96 for performance, accessibility and best practices. Reserving editor space and adding the missing favicon brought that run to 100 / 100 / 100. The [deployed home page](https://spendlens-05ia.onrender.com/) scored **99 / 100 / 100** in the December 26 mobile audit at 11:29 IST, above the required 85 / 90 / 90. The score describes a single run. A cold start may take longer.

A subsequent live check verified database health, created a [synthetic report](https://spendlens-05ia.onrender.com/r/884d5bc494191197d3f15f5547be2395) and loaded its PNG. The HTML showed $279.60 in monthly savings and omitted the private label. The public URL, Open Graph preview address and large-image card metadata matched. This check used no external AI or email providers.

## Hosted integration check · December 26

One synthetic workload was sent through the deployed intake endpoint. Gemini returned HTTP 200 through SpendLens, preserved the model, monthly requests, input and output counts, and converted the two percentages to 0.5 and 0.15. Only the quality requirement was marked inferred. The [resulting public report](https://spendlens-05ia.onrender.com/r/f39f5fd743790787d23510401215499c) shows $281.13 monthly savings before commitment and omits the private label.

The deployed lead endpoint returned 201 for one owner-authorised email. The matching report link appeared in the recipient's Gmail inbox. The test used onboarding@resend.dev. Resend requires a verified domain to reach other recipients. The automated test suite still uses fixtures and sends no email.

## Hosted email check · December 27

With Brevo enabled on Render, one request to `POST /api/leads` returned HTTP 201 and `{"sent":true}`. A separate Google Workspace inbox received one message titled “Your SpendLens report” in Updates. The message contained the exact public report URL from December 26. The report and its PNG preview both returned HTTP 200. This verifies one delivery. The automated suite continues to use fixtures.
