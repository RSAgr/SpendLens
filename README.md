# SpendLens · Meterline prototype

SpendLens is a free workload-cost estimator for engineers paying for LLM APIs. It is designed to expose concrete pricing levers without claiming that a cheaper model is a quality-equivalent substitute.

**Status: Day 1 prototype.** The tested domain engine and validation boundary are implemented; the UI, live provider catalog, actual LLM integration, database, email and deployment are not yet implemented. Test fixtures use deliberately synthetic rates and are never intended for the live calculator.

## Quick start

Node.js 24 or later:

```sh
npm test
```

This runs the engine and intake schema test suite using Node's built-in TypeScript stripping, without network access or dependencies. Once connected to the package registry, run `npm install` and `npm run typecheck` as well.

## Decisions in progress

1. TypeScript for a common contract between the browser form, server validation, and calculation engine.
2. Keep the engine pure: no LLM, network access, or database calls in the calculation path.
3. Treat full model replacement and partial routing as competing plans rather than additive discounts.
4. Store per-provider cache read/write rates and context price bands, not assumed uniform percentages.
5. Treat model quality as a screening hypothesis; a workload-level evaluation is needed before switching production traffic.

## Next

See [ARCHITECTURE.md](ARCHITECTURE.md) and [BUILD_LOG.md](BUILD_LOG.md). Screenshots, demo video and deployed URL will be added after the application is running.
