# SpendLens

SpendLens helps engineers who pay for LLM APIs see which workloads drive their bill and which changes are worth testing. Enter monthly usage or review an AI-assisted draft, then compare qualifying models, trace every saving and share a report without a login.

[Watch the 48-second captioned demo](docs/media/walkthrough.mp4) · [Calculation rules](ARCHITECTURE.md) · [Rates](PRICING_SOURCES.md) · [Tier rationale](MODEL_TIERS.md)

**[Open SpendLens](https://spendlens-05ia.onrender.com/)** · [Sample report](https://spendlens-05ia.onrender.com/r/884d5bc494191197d3f15f5547be2395) · [CI checks](https://github.com/RSAgr/SpendLens/actions/workflows/ci.yml)

Manual comparison, public links, Gemini intake and report emails are live. The free server may take about a minute to wake up. We verified delivery through Brevo to a separate Gmail inbox. You can also choose **Create public link** and copy the URL without entering an email address.

The walkthrough replays a captured Gemini response and shows a reformatted copy of the delivered test email with the recipient omitted. [View the example from that run](https://spendlens-05ia.onrender.com/r/f39f5fd743790787d23510401215499c).

## Walkthrough

![Editor showing a support workload and the current per-million rates](docs/media/start.png)

![Review of the captured Gemini extraction, with the inferred quality level marked before comparison](docs/media/review.png)

![Monthly and annual savings with a separate Meterline offer](docs/media/report.png)

![Cost calculation steps and three qualifying alternatives](docs/media/math.png)

<img src="docs/media/mobile.png" width="320" alt="Mobile report with baseline, optimised amount and savings by lever">

## Quick start

Use Node.js 24 with npm. From the repository root run

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Open [the local app](http://127.0.0.1:8080). The default example costs $300 per month. The suggested model costs $20.40 before commitment. Change token counts or the quality requirement and compare again. Rebuild after changing browser code. Manual editing and comparisons work without keys. A local share link works only while the server and its database are accessible.

### Environment

Copy `.env.example` to `.env` only if no local configuration exists. Restart after changes. Never commit secrets, database files or live contact data.

| Variable | Use |
|---|---|
| DATABASE_URL | PostgreSQL connection string for an empty, dedicated development database. The role must be able to create tables. Required outside local development. |
| TEST_DATABASE_URL | Separate database name ending in `_test`. Export in the test process only. See [test commands](TESTS.md). |
| DB_PATH | Without a database URL, local loopback uses SQLite at this path, default `spendlens.sqlite`. There is no automatic fallback from a failed PostgreSQL connection. |
| HOST, PORT, PUBLIC_URL | Default `127.0.0.1`, `8080` and local origin. Use the exact public HTTPS origin for sharing and email. |
| TRUST_PROXY | Default 0. Set to 1 only behind a trusted proxy which supplies the real client IP as the last forwarded address and blocks direct access. |
| GEMINI_API_KEY | Dedicated, server-only key for structured intake. Absent keys leave manual entry available. |
| BREVO_API_KEY, BREVO_FROM | Server-only [Brevo API key](https://developers.brevo.com/reference/send-transac-email) and verified sender email address without a display name. Set both together. |
| RESEND_API_KEY, EMAIL_FROM | Optional alternative when both Brevo settings are empty. The [Resend test sender](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) sends only to the account owner. |

To use PostgreSQL locally, create separate empty databases, for example `createdb spendlens` and `createdb spendlens_test`, using an authorised PostgreSQL role. Point the two URLs at those databases. Existing SQLite files stay in place. The local preview had zero reports, leads and counters when checked, so no row transfer was needed.

### Deploy

[Deploy on Render](https://render.com/deploy?repo=https://github.com/RSAgr/SpendLens) with [render.yaml](render.yaml). Confirm that both resources are free before applying. The blueprint connects the web service to a private PostgreSQL database in Singapore. The server uses Render's HTTPS address unless `PUBLIC_URL` is provided. The `/healthz` probe checks database access. Add optional Gemini and email secrets only in the service environment. [Free instance limits](https://render.com/docs/free) include a cold start after 15 idle minutes and a 30-day database lifetime. Plan migration before expiry to preserve links and data.

Use a Node 24 web service with managed PostgreSQL. Run `npm ci --ignore-scripts && npm run build`, start with `npm start`, set `NODE_ENV=production`, bind `HOST=0.0.0.0` and use the assigned port. Store secrets in the host's environment. Require a verified TLS database connection. Set the final HTTPS origin and confirm proxy behaviour before enabling forwarded addresses. Initialise one process first. Keep one persistent database across all instances and deployments. The static output alone cannot serve reports or protect the API key.

Check a fresh report link in a separate session, its PNG preview, a consented test email, AI failure and success, and mobile Lighthouse on the actual host. Confirm the latest main commit passes CI before submission.

## Decisions

1. **Share the TypeScript engine.** Node lets the browser and server run the same calculations. This avoids maintaining two independent implementations, at the cost of requiring a recent runtime.
2. **Use a small DOM editor.** The existing multi-line form needs few dependencies and works without a framework. We own validation, focus and state restoration.
3. **Compare complete plans.** A full replacement competes with a partial route. This prevents reporting two savings on the same calls but leaves some mixed traffic patterns unexplored.
4. **Separate technical savings from commitment.** Buyers can compare a reversible experiment with an annual purchasing decision. The headline is smaller and carries fewer assumptions.
5. **Recompute immutable public snapshots.** A shared page retains the original rates and omits contact data. Old pages can become stale and anyone who receives the link can read the usage figures.

## Verification and limits

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. See [test inventory](TESTS.md), [prompt contract](PROMPTS.md) and [daily log](BUILD_LOG.md). The [DeepSeek price list](https://api-docs.deepseek.com/quick_start/pricing/) lists two distinct direct text models, leaving one slot short of the requested three. No aliases are counted as separate models. Tiers are estimates requiring task-specific evaluation. Call and alert requests record interest. Automated scheduling and price monitoring are outside this build.
