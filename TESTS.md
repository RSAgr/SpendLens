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

## December 24

Run `npm test` on Node 24 after `npm ci --ignore-scripts`. All 28 tests run without external services. The engine suite now checks the routing quality floor and an unmet frontier target. The seven cases in `tests/server.test.ts` cover structured extraction, disabled and failed intake, concurrent global reservations, UTC rollover, per-IP limits, public report privacy with PNG generation and simulated email acceptance, and rejected email. Provider tests use injected responses. Local browser checks covered the restored draft, disabled intake, the $300 baseline, chart, link creation and a 390px shared page. Hosted CI, live provider calls and mobile Lighthouse remain unverified.

## December 25

All 33 offline tests passed on Node 24. Type checking and build passed. Biome reported 37 non-null assertion warnings and 43 template string suggestions, with no errors. The catalog test now checks every documented rate, prefix minimum and batch price. New cases cover Mistral's full 64-token blocks, non-stacking batch with one cold real-time request, a cheaper cache-only plan, skipping uneconomic cache writes and storage, and rejecting empty workloads.

In Chrome Guest, the default sample went from $300.00 to $20.40 per month, saving $279.60 before commitment. Adding a workload hid the previous report. A simulated Gemini response produced six visible estimated labels including the derived provider. Editing the inferred input from 1,000 to 2,000 removed its label while preserving the others. At 400% browser zoom (about 380 CSS pixels of usable width), the controls stacked and the edited example showed $600.00 current spend, $30.00 optimised and $570.00 savings. This checks reflow on desktop Chrome. Physical-device testing and mobile Lighthouse are pending.
