import type { LineReport, Model, Option, Requirement, Savings, Tier, TokenPricing, WorkloadLine } from './domain.ts';

const MILLION = 1_000_000;
export const ASSUMPTIONS = Object.freeze({
  cacheHitRate: 0.8,
  easyRequestShare: 0.3,
  commitmentDiscount: 0.2,
});
const MINIMUM_TIER: Record<Requirement, Tier> = { frontier: 3, 'good-enough': 2, cheapest: 1 };

export function pricingFor(model: Model, inputTokens: number): TokenPricing {
  const long = model.longContext;
  return long && inputTokens > long.aboveInputTokens ? long.pricing : model.standard;
}

function fits(model: Model, line: WorkloadLine): boolean {
  return model.maxInputTokens >= line.inputTokens &&
    model.maxOutputTokens >= line.outputTokens &&
    model.maxContextTokens >= line.inputTokens + line.outputTokens;
}

function assertValid(line: WorkloadLine) {
  const counts = [line.requests, line.inputTokens, line.outputTokens];
  if (counts.some(value => !Number.isSafeInteger(value) || value < 0) || line.requests === 0 ||
      line.inputTokens + line.outputTokens === 0) throw new Error('Invalid request or token count');
  if ([line.repeatedPrefixShare, line.batchableShare].some(value => !Number.isFinite(value) || value < 0 || value > 1))
    throw new Error('Shares must be fractions between 0 and 1');
}

function monthlyPrice(line: WorkloadLine, price: Pick<TokenPricing, 'input' | 'output'>, requests: number) {
  return requests * (line.inputTokens * price.input + line.outputTokens * price.output) / MILLION;
}

/** Compute the cost of one allocated traffic segment. No rounding before display. */
export function segmentCost(line: WorkloadLine, model: Model, requests: number) {
  const price = pricingFor(model, line.inputTokens);
  const list = monthlyPrice(line, price, requests);
  const cache = price.cache;
  const block = cache?.blockTokens ?? 1;
  const blocks = line.inputTokens * line.repeatedPrefixShare / block;
  // Allow for binary representation of exact percentage boundaries (e.g. 29%).
  const prefix = Math.floor(blocks + Number.EPSILON * blocks) * block;
  function cacheSaving(count: number) {
    if (!cache || prefix < cache.minPrefixTokens || count <= 1) return 0;
    const hits = Math.min(count * ASSUMPTIONS.cacheHitRate, count - 1);
    const writes = count - hits;
    const storage = (cache.storagePerMillionTokenHour ?? 0) * (cache.storageHoursPerWrite ?? 0);
    const saving = hits * (price.input - cache.read) + writes * (price.input - cache.write - storage);
    return Math.max(0, prefix * saving / MILLION);
  }
  const cached = list - cacheSaving(requests);
  const batch = price.batch;
  const share = line.batchableShare;
  if (!batch || share === 0) return { list, cached, batched: cached };
  const batchList = monthlyPrice(line, batch, requests);
  if (batch.stackWithCache) {
    // Stacking requires proportional rates for reads, writes, input and output.
    const discount = list > 0 ? Math.max(0, 1 - batchList / list) : 0;
    return { list, cached, batched: cached * (1 - share * discount) };
  }
  // Cache only the remaining realtime traffic, including its first cold write.
  // Compare the disjoint plan to keeping the entire segment in realtime.
  const realtimeOnly = list - cacheSaving(requests * (1 - share));
  const batched = realtimeOnly - share * (list - batchList);
  return batched < cached ? { list, cached: realtimeOnly, batched } : { list, cached, batched: cached };
}

type Allocation = { model: Model; share: number };
type Strategy = LineReport['strategy'];
function evaluate(line: WorkloadLine, strategy: Strategy, allocations: Allocation[]) {
  const costs = allocations.map(({ model, share }) => segmentCost(line, model, line.requests * share));
  const sum = (key: 'list' | 'cached' | 'batched') => costs.reduce((total, cost) => total + cost[key], 0);
  return { strategy, allocations, list: sum('list'), cached: sum('cached'), batched: sum('batched') };
}

export function optimizeLine(line: WorkloadLine, catalog: readonly Model[]): LineReport {
  assertValid(line);
  const current = catalog.find(model => model.id === line.modelId);
  if (!current) throw new Error('Unknown current model');
  if (!fits(current, line)) throw new Error('Workload exceeds current model context or output limit');
  const required = MINIMUM_TIER[line.requirement];
  const compatible = catalog.filter(model => fits(model, line) && model.tiers[line.task] >= required);
  const keep = evaluate(line, 'keep', [{ model: current, share: 1 }]);
  const candidates = compatible.map(model => evaluate(line, model.id === current.id ? 'keep' : 'replace', [{ model, share: 1 }]));
  // A pilot is a competing plan. Never silently relax the task's quality floor.
  if (line.requirement !== 'frontier' && current.tiers[line.task] >= required) {
    const share = ASSUMPTIONS.easyRequestShare;
    for (const model of catalog.filter(model => model.size === 'small' && model.id !== current.id &&
        fits(model, line) && model.tiers[line.task] >= required)) {
      candidates.push(evaluate(line, 'route', [{ model: current, share: 1 - share }, { model, share }]));
    }
  }
  // A cheaper after-levers scenario is not permitted to make the model-change step more expensive.
  const eligible = candidates.filter(candidate => candidate.list <= keep.list);
  if (current.tiers[line.task] >= required) eligible.unshift(keep);
  const qualityUnmet = eligible.length === 0;
  if (qualityUnmet) eligible.push({...keep, cached: keep.list, batched: keep.list});
  const pilot = eligible.filter(c => c.strategy === 'route' && c.list < keep.list)
    .sort((a,b) => a.list - b.list)[0];
  const best = eligible.reduce((winner, candidate) => candidate.batched < winner.batched ? candidate : winner);
  const savings: Savings = {
    downgrade: best.strategy === 'replace' ? keep.list - best.list : 0,
    routing: best.strategy === 'route' ? keep.list - best.list : 0,
    cache: best.list - best.cached,
    batch: best.cached - best.batched,
    commitment: qualityUnmet ? 0 : best.batched * ASSUMPTIONS.commitmentDiscount,
  };
  const options: Option[] = compatible.map(model => {
    const cost = segmentCost(line, model, line.requests);
    return { modelId: model.id, tier: model.tiers[line.task], monthlyListCost: cost.list,
      estimatedMonthlyCost: cost.batched };
  }).sort((a, b) => a.estimatedMonthlyCost - b.estimatedMonthlyCost || a.modelId.localeCompare(b.modelId)).slice(0, 3);
  return {
    lineId: line.id, currentModelId: current.id, strategy: best.strategy,
    allocations: best.allocations.map(({ model, share }) => ({ modelId: model.id, share })),
    current: keep.list, beforeCommitment: best.batched, optimized: best.batched - savings.commitment,
    savings, alternatives: options,
    qualityUnmet,
    routingPilot: pilot && {modelId:pilot.allocations[1]!.model.id, monthlySavings:keep.list-pilot.list},
    reason: qualityUnmet ? 'No affordable option clears this quality floor. Showing the baseline only. Revisit the budget or quality requirement.'
      : best.strategy === 'route'
      ? 'Pilot 30% easy traffic on a small model; retain the current model for harder requests.'
      : best.strategy === 'replace'
        ? 'Estimated lowest eligible cost after caching and batch, subject to workload-specific evaluation.'
        : 'No model change improves the estimated cost while meeting the selected constraints.',
  };
}

export function optimizeWorkload(lines: readonly WorkloadLine[], catalog: readonly Model[]) {
  if (!lines.length) throw new Error('Add at least one workload');
  const reports = lines.map(line => optimizeLine(line, catalog));
  const total = (key: 'current' | 'optimized' | 'beforeCommitment') => reports.reduce((sum, report) => sum + report[key], 0);
  const current = total('current');
  const optimized = total('optimized');
  return { reports, current, optimized, beforeCommitment: total('beforeCommitment'),
    monthlySavings: current - optimized, annualSavings: (current - optimized) * 12 };
}
