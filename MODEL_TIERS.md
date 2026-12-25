# Model tiers · 2026-12-25

These are provisional judgement calls based on linked provider use cases and feature support. The six columns in each row share its source. They are not measured accuracy scores. 0 excludes a task, 1 allows a basic pilot, 2 is a plausible general workload fit, 3 is a frontier candidate for that task. Validate on labelled user examples before migrating. Classification assumes bounded labels. RAG needs evidence of grounded answers. Agentic use requires reliable tool selection and recovery.

The December 25 review checked model positioning and availability against the linked sources. No customer evaluation set was available. The scores remain hypotheses. Before switching, replay a representative sample against the current model and check errors on the hardest cases as well as average quality.

## OpenAI

| Model | Chat | Classification | Summary | Code | RAG | Agents | Rationale |
|---|---|---|---|---|---|---|---|
| GPT-6.3 Astra | 3 | 3 | 3 | 3 | 3 | 3 | Flagship reasoning and coding. Broader frontier coverage inferred. [Source](https://developers.openai.com/api/docs/models) |
| GPT-6.2 Sol | 2 | 3 | 2 | 2 | 2 | 2 | General coding and agents. High extraction rating assumes bounded labels. [Source](https://developers.openai.com/api/docs/models) |
| GPT-6.1 Terra | 2 | 2 | 2 | 1 | 2 | 1 | Writing emphasis supports summaries. Limited evidence for complex code. [Source](https://developers.openai.com/api/docs/models) |
| GPT-6 Luna | 1 | 2 | 1 | 1 | 1 | 0 | Focused high-volume work. Exclude autonomous workflows pending evaluation. [Source](https://developers.openai.com/api/docs/models) |

## Anthropic

| Model | Chat | Classification | Summary | Code | RAG | Agents | Rationale |
|---|---|---|---|---|---|---|---|
| Claude Fable 5.2 | 3 | 3 | 3 | 3 | 3 | 3 | Long-horizon reasoning supports complex tasks. Simpler task ratings inferred. [Source](https://platform.claude.com/docs/en/about-claude/models/overview) |
| Claude Opus 5.6 | 3 | 3 | 3 | 3 | 3 | 3 | Advanced coding and knowledge work. Test factual grounding separately. [Source](https://platform.claude.com/docs/en/about-claude/models/overview) |
| Claude Sonnet 5.6 | 2 | 3 | 2 | 2 | 2 | 2 | General purpose. Extraction rating assumes a fixed schema. [Source](https://platform.claude.com/docs/en/about-claude/models/overview) |
| Claude Haiku 5.5 | 1 | 2 | 1 | 1 | 1 | 1 | Explicitly positioned for classification and routing. Limit other uses to pilots. [Source](https://platform.claude.com/docs/en/about-claude/models/overview) |

## Google

| Model | Chat | Classification | Summary | Code | RAG | Agents | Rationale |
|---|---|---|---|---|---|---|---|
| Gemini Carbon | 3 | 3 | 3 | 3 | 3 | 3 | Complex reasoning, factual accuracy and autonomous jobs support broad coverage. [Source](https://ai.google.dev/gemini-api/docs/models) |
| Gemini Neon | 2 | 3 | 2 | 3 | 2 | 2 | Software engineering emphasis. Other workflows need local evidence. [Source](https://ai.google.dev/gemini-api/docs/models) |
| Gemini Hydrogen | 2 | 2 | 2 | 2 | 1 | 2 | Everyday coding and agents. Conservative on grounded long-form answers. [Source](https://ai.google.dev/gemini-api/docs/models) |
| Gemini 3.5 Flash-Lite | 1 | 2 | 1 | 1 | 1 | 1 | High-volume processing and translation. Treat reasoning as unvalidated. [Source](https://ai.google.dev/gemini-api/docs/models) |

## Mistral

| Model | Chat | Classification | Summary | Code | RAG | Agents | Rationale |
|---|---|---|---|---|---|---|---|
| Mistral Large 4 | 2 | 2 | 2 | 2 | 2 | 2 | Hybrid reasoning and agentic support. No cross-provider frontier claim. [Source](https://docs.mistral.ai/models/mistral-large-4-0) |
| Mistral Small 4 | 2 | 2 | 2 | 1 | 1 | 1 | General instruction model. Conservative on tool-heavy work. [Source](https://docs.mistral.ai/models/mistral-small-4-0-26-03) |
| Ministral 3 · 3B | 1 | 1 | 1 | 0 | 0 | 0 | Compact model. Restrict to low-risk basic text tasks. [Source](https://docs.mistral.ai/models/ministral-3-3b-25-12) |

## DeepSeek · peak

| Model | Chat | Classification | Summary | Code | RAG | Agents | Rationale |
|---|---|---|---|---|---|---|---|
| DeepSeek V4 Pro | 2 | 2 | 2 | 2 | 2 | 2 | Reasoning, JSON and tools. Cap at capable until independently evaluated. [Source](https://api-docs.deepseek.com/quick_start/pricing/) |
| DeepSeek V4.1 Flash | 2 | 2 | 1 | 1 | 1 | 1 | JSON and tool support. Limit complex reasoning to pilots. [Source](https://api-docs.deepseek.com/quick_start/pricing/) |

## Groq

| Model | Chat | Classification | Summary | Code | RAG | Agents | Rationale |
|---|---|---|---|---|---|---|---|
| GPT OSS 120B | 2 | 2 | 2 | 2 | 2 | 2 | Open reasoning model with tools. No evidence of frontier parity. [Source](https://openai.com/index/introducing-gpt-oss/) |
| Qwen3.8 27B · preview | 1 | 1 | 1 | 1 | 1 | 1 | Preview availability. Basic pilots only until task-specific evaluation. [Source](https://console.groq.com/docs/models) |
| GPT OSS 20B | 1 | 2 | 1 | 1 | 1 | 1 | Smaller reasoning model. Prioritise bounded classification. [Source](https://openai.com/index/introducing-gpt-oss/) |
