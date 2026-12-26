# Customer conversations

These notes paraphrase the responses. Participants are identified by role only.

## 1. Student developer · Personal study assistant · $5–15/month

The developer uses Gemini Flash for questions and GPT-4o mini for summaries and structured answers. Price, free-tier access and ease of integration drove the choice. An uncapped retry loop once consumed a large share of the project’s credits overnight. The developer checks the provider dashboard occasionally and has tried basic response caching with Redis.

### What stood out

Two ways of reducing input tokens had different consequences. Sending less conversation history helped cut spending. Shortening the system prompt sometimes hurt answer quality. The developer wanted to see how two models answered the same study questions before deciding whether to switch. On a small monthly budget, a change that requires rewriting the backend is difficult to justify.

### What changed in SpendLens

The calculation details now show the average price of a single API request before and after the proposed change, down to fractions of a cent. The chat guidance suggests comparing responses side by side on previous conversations and trimming older turns while preserving key instructions. A user can enter a smaller measured input size to test the effect. SpendLens applies no automatic discount for shorter histories.

## 2. Full-stack developer · Early-stage customer support startup · $250–400/month

The team uses GPT-4o mini for ticket classification, GPT-4o for complex replies and Claude Sonnet for document-heavy tasks. A large customer upload once generated far more ingestion calls than the team expected. The team tracks usage through provider dashboards and an internal token log. Routing has helped, although maintaining the rules takes engineering time.

### What stood out

The same cost-saving strategy had opposite results at two stages of a support ticket. A cheaper classifier worked well. Cheaper replies to complex questions led to more escalations. Even a large reduction in token spend could be a poor trade if more tickets needed human intervention. The team wanted evidence from its own historical queries before switching models.

### What changed in SpendLens

The report now suggests distinct checks for each workflow. Replay labelled tickets to measure missed classifications and malformed fields. For customer replies, compare answers on the same conversations and track escalations. Entering those workflows separately lets the team try a cheaper classifier while keeping its existing model for complex replies. The estimate excludes the cost of human intervention because the calculator has no staffing data.

## 3. Freelance AI engineer · Independent client projects · $80–150/month

The engineer builds automation and retrieval systems for clients. OpenAI handles structured output, Claude handles document analysis and Gemini supports multimodal work. Tracking spend requires a spreadsheet, provider dashboards and logs from individual applications. Semantic caching helped with repetitive queries, and batch processing worked for offline document classification.

### What stood out

One retrieval pipeline put too many document passages into every request. Reducing the retrieved context and limiting output helped, while aggressive compression sometimes removed instructions. The engineer also described how repeated attempts could make the model with the lowest per-call rate more expensive for a completed task. A useful benchmark would compare accuracy, latency and failures alongside price.

### What changed in SpendLens

The report now explains how to compare cost per successful task. Run the same sample through both setups, include spending on failed attempts and retries, and divide each total by the number of correctly completed tasks. For retrieval workloads, the report suggests using fewer passages and checking whether answers still cite the right evidence. The calculator leaves success rates out of projected savings until the developer has measured them.
