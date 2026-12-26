# Retrospective

Draft for Rishi’s review. This account draws on the commits, test fixtures and assisted development sessions. Personal judgments and ratings below are proposals for the candidate to confirm before submission.

## 1. Hardest bug and how it was found

The easiest way to overstate cache savings was to make the request count very small. Consider two requests with the same long prefix. One can wait for batch processing. On a provider where cache and batch cannot stack, there is now just one request left on the real-time path. Where would its cache hit come from?

The December 25 review exposed the issue by checking the smallest useful workload. A plausible first explanation was prefix rounding. Mistral bills full blocks, and an exact percentage boundary can drift below a block when represented as a floating-point number. Fixing that boundary still leaves a logically impossible saving if the engine computes hits on all requests and then scales the saving by the real-time fraction.

The fix was to split the traffic first and calculate hits again for the remaining requests. Every independently cached segment needs at least one cold write. The engine then compares that disjoint plan with keeping everything real-time. The regression test checks the cache contribution separately. A lower final total alone would have hidden the attribution error because batching really can reduce the total.

## 2. A decision that changed

The December 24 implementation stored reports and counters in SQLite. A single host with a persistent file was a reasonable way to get a real report URL working quickly. The transaction boundary was easy to see and a local test could start with an empty in-memory database. The weakness became clearer when considering what would happen during a deployment with two processes on different machines.

Both processes could enforce a ten-call daily limit perfectly against their own files and collectively admit twenty calls. The same split would make a shared report appear to disappear if a later request reached another machine. A cap tied to one API key needs a common point of coordination.

After the storage review, the project moved to PostgreSQL while retaining the small offline path for local use. That introduced asynchronous queries, a connection pool and a database service in CI. The test that justified the cost opened two independent pools, raced eighty reservations and checked that the eleventh success never appeared, even after reconnecting. A configured database failure now stops processing. Silently starting a new local database would recreate the original risk.

## 3. Intake prompt evolution

One test input was “Classify tickets. 15% can wait and half the input repeats.” The earlier instruction explained the two shares in words but gave no example showing the difference between a percentage as written by a user and a decimal stored in JSON. A simulated response containing 15 in the batch field failed validation. The manual form expects 15 in a percentage control, which makes the error easy to miss during a visual review.

The revised prompt shows 0.15 for delay-tolerant calls and 0.5 for repeated input. It also warns against inferring repeated tokens from similar questions. Two support requests can mean the same thing without sharing a cacheable prefix. The provider schema now has the same ten-line maximum as the editor. The application still rejects an out-of-range value, since silently dividing an ambiguous number could distort the estimate.

The new test inspects the message sent to the simulated provider and verifies both accepted and rejected fixtures. There is no recorded live Gemini failure or measured improvement yet. A useful next experiment is to compare both prompts on unseen mixed workloads and score each inferred field independently.

## 4. AI tools and verification

ChatGPT and Codex helped recover the previous work, organise implementation choices, write TypeScript and tests, inspect local browser flows and draft these documents. The candidate selected Gemini, approved PostgreSQL and chose to retain Node after discussing a Python alternative. The assistant ran much of the implementation and verification. The daily log distinguishes elapsed assisted sessions from time personally spent by the candidate.

One concrete mistake came from converting the synchronous limit checks to asynchronous calls. A generated edit wrapped the call in an awaited expression and left three conditions missing a closing parenthesis. TypeScript identified all three sites before the migration was committed. After the syntax fix, tests exercised the actual PostgreSQL statements and the fallback. A successful type check could never prove that concurrent requests share one reservation counter.

The same distinction matters for product claims. Model tiers require evidence from providers and eventually workload evaluations. A simulated email acceptance cannot establish inbox delivery. Suggestions about customer pain can inform interview questions, but only a participant can supply genuine quotes. The preliminary semantic caching comment remains outside the financial projection until there is enough evidence to estimate reuse and the cost of wrong answers.

## 5. Proposed self-assessment

- **Discipline — 7/10.** The project preserved the original December 22 history, recorded the assessment day honestly and reached five work dates, although personal hours and completed interviews should have been tracked more consistently from the start.
- **Code quality — 8/10.** Sharing the cost engine between the browser and server makes discrepancies easier to catch, while maintaining two storage paths and a large server request handler creates extra work for future changes.
- **Design sense — 7/10.** The strong contrast between savings and costs, visible estimate labels and mobile layout help a reader find the key decision quickly, though genuine usability feedback is still missing from the design assessment.
- **Problem-solving — 8/10.** Small counterexamples exposed incorrect cache attribution and a cross-pool test verified the spending cap under contention, and one live extraction worked, though testing the hosted proxy under realistic traffic remains open.
- **Product thinking — 6/10.** Separating reversible savings from a capacity commitment and telling efficient teams to wait protects trust, while the three sets of responses highlight quality risks and leave willingness to buy committed capacity unproven.
