export const TASKS = [
  'chat',
  'classification',
  'summarisation',
  'code',
  'rag',
  'agentic',
] as const;

export const REQUIREMENTS = ['frontier', 'good-enough', 'cheapest'] as const;
export type Task = (typeof TASKS)[number];
export type Requirement = (typeof REQUIREMENTS)[number];
export type Tier = 0 | 1 | 2 | 3; // unsupported, basic, capable, frontier
export type Provider = 'openai' | 'anthropic' | 'google' | 'mistral' | 'deepseek' | 'hosted';

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  task: Task;
  requirement: Requirement;
  repeatedPrefixShare: number; // fraction 0..1
  batchableShare: number; // fraction 0..1
}

/** All prices are in USD per million tokens. Missing levers are unsupported. */
export interface CachePricing {
  read: number;
  write: number;
  minPrefixTokens: number;
  blockTokens?: number;
  storagePerMillionTokenHour?: number;
  storageHoursPerWrite?: number;
}

export interface TokenPricing {
  input: number;
  output: number;
  cache?: CachePricing;
  batch?: { input: number; output: number; stackWithCache: boolean };
}

export interface Model {
  id: string;
  name: string;
  provider: Provider;
  size: 'small' | 'mid' | 'flagship';
  tiers: Record<Task, Tier>;
  maxInputTokens: number;
  maxOutputTokens: number;
  maxContextTokens: number;
  standard: TokenPricing;
  longContext?: { aboveInputTokens: number; pricing: TokenPricing };
}

export type Lever = 'downgrade' | 'routing' | 'cache' | 'batch' | 'commitment';
export type Savings = Record<Lever, number>;
export interface Option {
  modelId: string;
  tier: Tier;
  monthlyListCost: number;
  estimatedMonthlyCost: number;
}

export interface LineReport {
  lineId: string;
  currentModelId: string;
  strategy: 'keep' | 'replace' | 'route';
  allocations: { modelId: string; share: number }[];
  current: number;
  optimized: number;
  beforeCommitment: number;
  savings: Savings;
  alternatives: Option[];
  reason: string;
  routingPilot?: { modelId: string; monthlySavings: number };
  qualityUnmet: boolean;
}
