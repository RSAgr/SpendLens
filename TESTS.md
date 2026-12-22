# Automated tests

Run `npm test` with Node 24+. The current 16 tests passed on 2026-12-21. The fixtures use synthetic prices to keep arithmetic independent from changing provider catalogs.

| File | Test coverage |
|---|---|
| tests/engine.test.ts | baseline rate × volume; cheapest eligible replacement; frontier filter; cache hits/writes and prefix eligibility; non-double-counting after replacement; marginal stacked cache/batch savings; alternative routing; context constraints; long-context threshold; nonstacking cache or batch; multiple workload lines and annual savings; invalid numeric input |
| tests/intake.test.ts | valid extraction and inference markers; invalid model/type/nonfinite values; invalid task, percentages, inference fields; response line-count limits |

Next: run the TypeScript compiler and lint once dependencies can be installed; add catalog validation, integration and budget concurrency tests.

## Day 2
Run npm test for all 20 tests. tests/catalog.test.ts covers ID uniqueness and source-table consistency, savings reconciliation across model-task pairs, DeepSeek versus Groq batch policy and the Gemini Carbon prefix boundary. Run npm run typecheck after npm ci. Run npm run build before opening the browser preview.

Chromium smoke checks at 390px and 1280px covered the $300 sample baseline, adding a second workload, provider change, saving and reloading values, rendering literal markup safely, removing a workload, rejecting 101% and checking for horizontal overflow. These are local checks, not Lighthouse scores.
