# Development record

[BUILD_LOG.md](BUILD_LOG.md) contains the daily entries and time notes. This index records how to verify the work. The [submission form](https://forms.gle/yXVGWcZbfhiVHyT57) asks for both files.

- 21 December · `a96764a` established typed workload validation and deterministic pricing.
- 22 December · `5eb6c3f` added the catalog, multi-workload editor, draft persistence and comparison view. The original commit identifies its author as SpendLens build assistant.
- 23 December · Online assessments. No project work reported.
- 24 December · Verified the original Git bundle, checked the parent against local history, and fast-forwarded main. The recovered 20 tests, type check and build passed locally. A browser check confirmed $300 per month for the sample and restored a two-line draft after a reload.

- 25 December · Updated the editor and savings report, reviewed the catalog and fixed partial-block and non-stacking cache estimates. See [TESTS.md](TESTS.md) for the simulated intake and Chrome checks.

## Verification

Use `npm ci --ignore-scripts`, then `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Use `node scripts/check-submission.mjs` in a full clone to check tracked paths, daily headings and original author dates. This checks structure only. Verify the public repository, deployed URL, interview evidence, screenshots, demo, live email delivery, green checks and mobile audit separately.
