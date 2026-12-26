# SpendLens architecture

```mermaid
flowchart TD
  A[Optional plain English] --> B[Node intake endpoint]
  B --> C[(PostgreSQL atomic reservations)]
  C -->|Allowed| D[Gemini structured JSON]
  D --> E[Validate fields and mark guesses]
  E --> F[Editable browser draft]
  A -->|Manual or intake failed| F
  F <-->|Save and restore| G[Local storage]
  F -->|User confirms| H[Shared TypeScript cost engine]
  H --> I[Private comparison and trade-offs]
  I -->|Share or email| J[Server validates and recomputes]
  J --> K[(Redacted snapshot)]
  K --> L[Public HTML and PNG]
  I -->|Optional email| M[(Separate lead linked by report ID)]
  M --> N[Brevo or Resend sends report link]
```

## From text to a decision

The server passes only the submitted description and a fixed extraction contract to Gemini. Unknown model IDs, invalid fractions, zero total tokens, truncated output and timeouts leave the draft untouched. The user confirms replacement and can correct each marked guess. Comparison starts only on submit. The manual path has no model dependency. Editing invalidates the previous comparison.

The vanilla TypeScript form already supported multiple workloads and local recovery. Keeping it avoids a client framework download and preserves the December 22 work. Node 24 runs the same typed catalog, validation and engine as the browser. The build removes type syntax and rewrites module extensions. CI type-checks separately. Sharp makes preview PNGs on the server, which needs native binary support.

## Calculation order

1. Current spend is monthly requests times the sum of input tokens times input rate and output tokens times output rate, divided by one million. The editor accepts up to 64,000 input and 8,192 output tokens per request. Include billed reasoning in output.
2. Filter by context and task floor, then compare staying, switching entirely and routing 30% to a smaller qualifying model. The pilot leaves a majority of traffic on the incumbent until an evaluation measures the easy share. It is a hypothesis. Frontier work skips routing. Reject plans whose list subtotal exceeds baseline. If none qualify, display baseline without credits.
3. Reprice the selected allocation. For each segment, round repeated tokens down to supported blocks and check minimum length. Expected hits are the lesser of 80% of requests and requests minus one, floored at zero. Hits save input minus read price. Misses cost the write premium and any configured storage. Ignore negative net savings. No credit is given for approximate semantic matches.
4. For proportional stacking, apply the batch reduction to the cache-adjusted subtotal on eligible traffic. Otherwise compare all-real-time caching with a split where only the remaining real-time traffic earns hits. Select the cheapest whole plan after these adjustments.
5. Subtract adjacent subtotals for attribution. Monthly savings equal baseline minus the final technical cost. Multiply by twelve for a steady-volume year. The hypothetical Meterline agreement takes 20% off remaining eligible spend at published rates, including applicable cache and batch prices. It excludes lines with unmet quality floors and appears separately. Display rounding can differ by a cent.

For 40,000 calls with 2,000 input and 350 output tokens, GPT-6.2 Sol costs 40,000 × (2,000 × 2 + 350 × 10) ÷ 1,000,000 = $300. With no prefix or batch, Mistral Small 4 costs $20.40. The difference is $279.60 monthly or $3,355.20 annually. The illustrative contract would save another $4.08. A routing pilot cannot be added to that replacement.

## Storage and trust

PostgreSQL stores reports, leads, a persistent random salt and expiring counters. Every process must share the same database. The conditional upsert increments a bucket only while below its limit. PostgreSQL serialises concurrent changes to the same row. Two independent pools making 80 reservations accepted ten in the integration test. Database failure prevents provider calls. SQLite is retained for offline loopback development without a URL. Changing stores starts independent counters, so never rotate stores to reset a live quota.

A random 128-bit identifier grants access to a frozen estimate. The server revalidates inputs and recomputes all totals. It excludes free text, customer labels and lead data from the snapshot. The public reason includes task type, rates and workload assumptions. Anyone with the URL can recover those details. Search robots are discouraged and responses disable caching and referrers. There is no access revocation UI or automatic report expiry. Establish a retention and deletion policy before collecting real leads.

Contact submission requires a known report and validated bounded fields. The private lead is saved before the ten-second delivery attempt. The server uses Brevo when configured. Clearing both Brevo settings enables the Resend configuration. An incomplete pair disables sending. A successful response with a message ID records provider acceptance only. SpendLens never retries with another provider because a timeout can happen after acceptance. On failure the user can copy their link. A retry can create another lead. The server never accepts an arbitrary email body or destination URL for the report.

## Bounded cost and latency

A request body is capped at 24,000 bytes. Each hashed IP gets three intake attempts, three lead attempts and twenty report submissions per fixed hour. Never trust a client-supplied forwarding header on a directly reachable host. The global email limit is 75 attempts per UTC day. Gemini input is limited to 4,000 characters and output to 4,096 tokens. The provider timeout is twelve seconds, the browser timeout sixteen seconds and PostgreSQL connection and statement limits five seconds each. Slow paths can outlive the browser. Manual comparison stays local.

At the [Gemini 3.5 Flash-Lite text prices and limits](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) checked December 26, even a full context and maximum output give (1,048,576 × $0.30 + 65,536 × $2.50) ÷ 1,000,000 = $0.4784128. Reserve $0.50 before every attempt, retaining failed and timed-out reservations. Ten per UTC day cap the dedicated key at $5 under these rates. Use no other callers, tools or automatic retries. Recheck prices before enabling a key. At exhaustion return 429 and keep the editor available.

## At 10,000 reports per day

Calculations still run locally. Start by measuring peak concurrency, report size and p95 image latency. Put static assets on a CDN, cache immutable preview images by report ID and cap rendering concurrency. Keep contact data off the CDN. Index counter expiry and clean in batches. Use pooled database connections, migrations before rolling deploys and a durable email queue with per-request idempotency. Retain the shared budget across replicas. At this cap only ten daily intakes can use AI. Scale manual entry and offer local structured import before considering any budget change.
