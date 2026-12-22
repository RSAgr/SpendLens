# Architecture (Day 1 design)

## Proposed system

```mermaid
flowchart TD
  A[Browser: workload intake] --> B[Manual editor / localStorage]
  A --> C[Server intake endpoint]
  C --> D[Rate limit plus atomic budget reservation]
  D --> E[LLM structured extraction]
  E --> F[Schema validation]
  F --> B
  C -->|failure or cap| B
  B --> G[Deterministic optimiser plus versioned pricing]
  G --> H[Results and comparisons]
  H --> I[Server report endpoint]
  I --> J[(PostgreSQL public report)]
  J --> K[Public report URL + Open Graph image]
  H --> L[Optional lead form]
  L --> M[(Private lead table)]
  M --> N[Transactional email]
```

Plan: Next.js App Router and TypeScript for server rendering, dynamic report routes, share-card generation and an accessible form. Postgres (Neon or Supabase) for durable report and lead records; Resend for transactional email. These are provisional choices pending deployment access, not integrations that have been completed.

## Data flow

1. Visitor enters workload lines manually, or sends up to 4,000 characters to a server-only AI intake endpoint.
2. The endpoint receives an untrusted extraction object. Strict type/enum/range validation accepts at most ten lines. Unknown model IDs or invalid data trigger an editable manual form rather than silently substituting values. Inferred values are flagged for review.
3. The confirmed workload plus immutable catalog goes into `optimizeWorkload`. The optimiser evaluates baseline, compatible replacements, and a 30% small-model routing pilot. It compares alternatives before selecting a plan, and calculates marginal cache/batch savings on the *chosen* allocations.
4. Public reports contain usage and results, plus a price snapshot version; contact details are stored in a separate private table only after explicit save. Public IDs will be cryptographically random.

## Calculation assumptions

- Baseline: unoptimised published list rates, USD, average tokens and monthly traffic. This is an estimate, not an audit of an actual invoice.
- Standard versus long-context rates are selected per model and average input size. Context limits and output limits are checked before recommending a model.
- Routing is a competing plan: 30% of traffic assumed easy enough for a small model; the rest retains the current model. No routing exception for strict frontier requirements. Show this as a pilot hypothesis.
- Of prefix tokens that repeat, estimate 80% hits and at least one cold write per traffic allocation. Apply real read/write prices, threshold and (if relevant) storage charges. If caching raises costs, leave it off.
- Batch savings apply only to delay-tolerant traffic, after caching. For a provider without verified stacking, batch or cache is selected for that traffic (not both). A proportional stacking rate may be enabled only when provider documentation supports it and no separate storage fee is discounted.
- The fictional Meterline 20% committed-use discount is a separate *hypothetical* final stage applied to the remaining spend. Operational savings should be displayed independently of the commitment offer.
- Quality tiers are explicitly task-dependent and will be documented with provider sources. No real tier is assumed based only on price.

## Planned abuse protection and $5/day limit

The API will require a shared durable rate limit per hashed IP, capped input bytes, capped output tokens, timeout, and an atomic reservation of maximum per-request cost against a UTC-day global budget. The reservation must be made before calling the provider; concurrent workers cannot exceed the limit. Reserve a conservative worst-case upper bound rather than relying on retrospective billing. Fail closed if the budget store is unavailable or exhausted. Manual intake remains available. No keys in browser code or the repository.

## Scale plan

At 10,000 reports/day: keep calculations local/pure, cache price snapshots, use indexed report lookups, avoid unnecessary AI calls, move email to a queue with idempotency, and keep budget/rate-limit state atomic across instances. Track intake failure, report completion and latency without collecting raw descriptions in analytics.

## Day 2 implementation

The static editor uses native form controls, TypeScript modules and browser localStorage. Node 24 strips types for the prototype build. No framework or hosting choice has been finalised. Serving only out/ keeps the browser preview separate from future server credentials. Drafts may contain sensitive labels, so clear them on shared machines. No email is collected yet.

The editor limits inputs to 64,000 and outputs to 8,192 tokens to stay in the short-text pricing bands. These are app limits. An unmet quality floor with no affordable alternative currently produces a validation message. The next report iteration should still show the baseline. Review the exploratory 30% route before treating it as an equivalent-quality recommendation.
