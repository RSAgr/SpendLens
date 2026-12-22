# SpendLens · Meterline prototype

SpendLens is a free workload-cost estimator for engineers paying for LLM APIs. It is designed to expose concrete pricing levers without claiming that a cheaper model is a quality-equivalent substitute.

**Day 2 preview.** Enter up to ten tasks, compare estimated costs and restore the draft on reload. See [prices](PRICING_SOURCES.md) and [provisional tiers](MODEL_TIERS.md). Live AI intake, lead storage, email, public reports and deployment are still pending.

## Quick start

With Node 24 and Python 3, run the following from the project root.

```sh
npm ci
npm run typecheck
npm test
npm run build
python -m http.server 8080 --bind 127.0.0.1 --directory out
```

Open http://127.0.0.1:8080. The build and unit tests also work offline without npm ci when Node 24 is already installed. No keys are used in the preview.

## Decisions in progress

1. TypeScript for a common contract between the browser form, server validation, and calculation engine.
2. Keep the engine pure: no LLM, network access, or database calls in the calculation path.
3. Treat full model replacement and partial routing as competing plans rather than additive discounts.
4. Store per-provider cache read/write rates and context price bands, not assumed uniform percentages.
5. Treat model quality as a screening hypothesis; a workload-level evaluation is needed before switching production traffic.

## Next

See [ARCHITECTURE.md](ARCHITECTURE.md) and [BUILD_LOG.md](BUILD_LOG.md). Screenshots, demo video and deployed URL will be added after the application is running.
