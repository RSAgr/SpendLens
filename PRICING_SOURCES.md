# Pricing sources (research notes; not yet used by the engine)

Checked 2026-12-21, USD per 1M tokens. These initial observations will be verified again and expanded into the versioned production catalog before submission. The current code has no live prices.

## OpenAI
- GPT-6.3 Astra: short-context standard input $8, output $40, cached input $0.40, 30-minute write $10. Long-context pricing above 272,000 input tokens: $16/$60, cached $0.80, write $20.
- GPT-6.2 Sol: short input $2, output $10, cache read $0.10, write $2.50; long input $4, output $15, read $0.20, write $5.
- GPT-6.1 Terra: short input $1, output $5, cache read $0.05, write $1.25; long input $2, output $7.50, read $0.10, write $2.50.
- GPT-6 Luna: short input $0.10, output $0.50, cache read $0.01, write $0.125; long input $0.20, output $0.75, read $0.02, write $0.25.
- Official source: https://developers.openai.com/api/docs/pricing — checked 2026-12-21.
- TODO: confirm exact model limits, availability and batch/cache pricing combinations.

## Anthropic
- Claude Opus 5.5: $4/$20 standard, $5 5-minute cache write, $0.20 cache read; batch $2/$10.
- Claude Sonnet 5.5: $2/$10 standard, $2.50 5-minute write, $0.10 read; batch $1/$5.
- Claude Haiku 5.5: up to 100k input tokens, $0.10/$0.50, $0.125 5-minute write, $0.01 read; batch $0.05/$0.25. Above 100k: $0.50/$2.50, $0.625 write, $0.05 read; batch $0.25/$1.25.
- Official source: https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21.
- TODO: include Fable as a possible highest-tier model, verify minimum cache prefixes and model-specific context limits.

## DeepSeek
- DeepSeek V4.1 Flash 1214: peak miss input $0.30, output $1.20, hit input $0.006; off-peak $0.15/$0.60, hit $0.003.
- DeepSeek V4 Pro 0813: peak miss input $1.32, output $3.96, hit input $0.044; off-peak $0.66/$1.98, hit $0.022.
- Official source: https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21.
- Direct API has two published models, not three; legacy aliases are not distinct models. Document the exception or source a distinct hosted DeepSeek model with correct hosting-provider attribution. Peak rate is a conservative default without traffic timing.

## Remaining catalog research
- Google: https://ai.google.dev/gemini-api/docs/pricing (redirects to https://aistudio.google.com/docs/pricing)
- Mistral: https://docs.mistral.ai/models (model-specific cards)
- Together AI hosted open-weight: https://www.together.ai/pricing and https://docs.together.ai/docs/serverless/models
- Groq alternative: https://console.groq.com/docs/models

All four source families inspected 2026-12-21; exact model entries and cache/batch condition checks pending.
