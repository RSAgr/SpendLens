# Retrospective

## 1. Hardest bug and how it was found

The easiest way to overstate cache savings was to make the request count very small. Consider two requests with the same long prefix. One can wait for batch processing. On a provider where cache and batch cannot stack, there is now just one request left on the real-time path. Where would its cache hit come from?

The December 25 review exposed the issue by checking the smallest useful workload. A plausible first explanation was prefix rounding. Mistral bills full blocks, and an exact percentage boundary can drift below a block when represented as a floating-point number. Fixing that boundary still leaves a logically impossible saving if the engine computes hits on all requests and then scales the saving by the real-time fraction.

The fix was to split the traffic first and calculate hits again for the remaining requests. Every independently cached segment needs at least one cold write. The engine then compares that disjoint plan with keeping everything real-time. The regression test checks the cache contribution separately. A lower final total alone would have hidden the attribution error because batching really can reduce the total.

## 2. A decision that changed

The December 24 implementation stored reports and counters in SQLite. A single host with a persistent file was a reasonable way to get a real report URL working quickly. The transaction boundary was easy to see and a local test could start with an empty in-memory database. The weakness became clearer when considering what would happen during a deployment with two processes on different machines.

Both processes could enforce a ten-call daily limit perfectly against their own files and collectively admit twenty calls. The same split would make a shared report appear to disappear if a later request reached another machine. A cap tied to one API key needs a common point of coordination.

I approved PostgreSQL for the hosted app and kept SQLite for local development. That introduced asynchronous queries, a connection pool and a database service in CI. The test that justified the cost opened two independent pools, raced eighty reservations and checked that the eleventh success never appeared, even after reconnecting. A configured database failure now stops processing. Silently starting a new local database would recreate the original risk.

## 3. Intake prompt evolution

One test input was “Classify tickets. 15% can wait and half the input repeats.” The earlier instruction explained the two shares in words but gave no example showing the difference between a percentage as written by a user and a decimal stored in JSON. A simulated response containing 15 in the batch field failed validation. The manual form expects 15 in a percentage control, which makes the error easy to miss during a visual review.

The revised prompt shows 0.15 for delay-tolerant calls and 0.5 for repeated input. It also warns against inferring repeated tokens from similar questions. Two support requests can mean the same thing without sharing a cacheable prefix. The provider schema now has the same ten-line maximum as the editor. The application still rejects an out-of-range value, since silently dividing an ambiguous number could distort the estimate.

The new test inspects the message sent to the simulated provider and verifies both accepted and rejected fixtures. There is no recorded live Gemini failure or measured improvement yet. A useful next experiment is to compare both prompts on unseen mixed workloads and score each inferred field independently.

## 4. AI tools and verification

I made the final architecture decisions after discussing the options with ChatGPT and Codex. I considered moving the backend to FastAPI, then kept Node.js so the browser and server could share one TypeScript cost engine and the same validation rules. I chose Gemini for turning descriptions into editable workloads and PostgreSQL for shared reports and usage limits. I wanted users to be able to trace every saving even when Gemini was unavailable.

ChatGPT helped me compare trade-offs and plan the work. Codex wrote much of the application code and tests, recovered the earlier Git history, ran browser checks and helped deploy the app. I also used AI to draft documentation and automate repetitive checks.

One generated edit left three missing closing parentheses when the rate limiter became asynchronous. TypeScript caught all three before the commit. The more important question was whether two server processes could both spend the same budget. The PostgreSQL test raced 80 attempts across two connection pools and admitted exactly ten. That result gave me a concrete reason to trust the limit beyond a successful build.

## 5. Self-assessment

- **Discipline — 7/10.** I worked across five commit dates and kept the assessment day in the log, but I should have recorded my own hours after each session and arranged customer conversations earlier.
- **Code quality — 8/10.** I like that the browser and server share the calculation rules and tests, though the server request handler still handles too many responsibilities in one place.
- **Design sense — 7/10.** The savings summary and labels for inferred values make the report easier to scan on a phone, but I still need to watch someone use it without guidance.
- **Problem-solving — 8/10.** The two-request cache example and the database contention test exposed assumptions that a typical demo would miss, though the hosted rate limiter still needs testing under realistic traffic.
- **Product thinking — 6/10.** I kept the optional commitment discount separate and gave low-savings users a reason to wait, but I have limited evidence that a team would trust the recommendation enough to commit spend.
