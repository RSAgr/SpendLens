# SpendLens · Meterline prototype

SpendLens is a free workload-cost estimator for engineers paying for LLM APIs. It is designed to expose concrete pricing levers without claiming that a cheaper model is a quality-equivalent substitute.

**Local development build · 24 December.** Compare up to ten workloads, review estimates and create a shareable report. The [price snapshot](PRICING_SOURCES.md) and [quality tiers](MODEL_TIERS.md) are provisional. Gemini and Resend have only been tested with simulated responses.

## Quick start

Run from the repository root with Node 24.

```sh
npm ci --ignore-scripts
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

Open http://127.0.0.1:8080. The editor, calculations and report links work without keys. Local links are reachable only on this machine. Copy `.env.example` to `.env` if needed. Keep keys and the SQLite file outside source control and the public output directory. Configure `GEMINI_API_KEY` for intake and `RESEND_API_KEY` plus a verified `EMAIL_FROM` for email. Restart the server after changes. See [architecture](ARCHITECTURE.md) for hosting constraints. No deployment yet.

## Decisions

1. TypeScript for a common contract between the browser form, server validation, and calculation engine.
2. Keep the engine pure: no LLM, network access, or database calls in the calculation path.
3. Treat full model replacement and partial routing as competing plans rather than additive discounts.
4. Store per-provider cache read/write rates and context price bands, not assumed uniform percentages.
5. Treat model quality as a screening hypothesis; a workload-level evaluation is needed before switching production traffic.

See [BUILD_LOG.md](BUILD_LOG.md) for progress and [TESTS.md](TESTS.md) for verification.
