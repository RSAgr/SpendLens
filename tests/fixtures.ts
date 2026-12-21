import type { Model, WorkloadLine } from '../src/domain.ts';

/** Synthetic rate cards deliberately unrelated to real providers. */
export const flagship: Model = {
  id: 'fixture-frontier', name: 'Fixture flagship', provider: 'openai', size: 'flagship',
  tiers: { chat: 3, classification: 3, summarisation: 3, code: 3, rag: 3, agentic: 3 },
  maxInputTokens: 100_000, maxOutputTokens: 20_000, maxContextTokens: 110_000,
  standard: { input: 10, output: 20,
    cache: { read: 1, write: 10, minPrefixTokens: 100 },
    batch: { input: 5, output: 10, stackWithCache: true } },
};
export const small: Model = {
  id: 'fixture-small', name: 'Fixture small', provider: 'hosted', size: 'small',
  tiers: { chat: 1, classification: 2, summarisation: 2, code: 0, rag: 1, agentic: 0 },
  maxInputTokens: 10_000, maxOutputTokens: 1_000, maxContextTokens: 11_000,
  standard: { input: 1, output: 2 },
};
export const workload: WorkloadLine = {
  id: '1', label: 'Ticket classifier', modelId: flagship.id,
  requests: 100_000, inputTokens: 1_000, outputTokens: 200,
  task: 'classification', requirement: 'good-enough',
  repeatedPrefixShare: 0, batchableShare: 0,
};
