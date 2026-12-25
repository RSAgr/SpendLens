import assert from 'node:assert/strict';
import { test } from 'node:test';
import { optimizeLine, optimizeWorkload, segmentCost, pricingFor } from '../src/engine.ts';
import { flagship, small, workload } from './fixtures.ts';

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
const catalog = [flagship, small];

test('baseline is volume times per-token input and output rates', () => {
  near(segmentCost(workload, flagship, workload.requests).list, 1400);
});
test('cheapest eligible replacement beats the expensive flagship', () => {
  const report = optimizeLine(workload, catalog);
  assert.equal(report.strategy, 'replace');
  near(report.savings.downgrade, 1260);
  near(report.optimized, 112);
});
test('frontier requirement prevents downgrade and routing', () => {
  const report = optimizeLine({ ...workload, requirement: 'frontier' }, catalog);
  assert.equal(report.strategy, 'keep');
  assert.equal(report.alternatives.length, 1);
});
test('cache write and read prices honor minimum prefix eligibility', () => {
  const full = segmentCost({ ...workload, repeatedPrefixShare: 0.5 }, flagship, workload.requests);
  near(full.cached, 1040);
  const short = segmentCost({ ...workload, repeatedPrefixShare: 0.05 }, flagship, workload.requests);
  near(short.cached, short.list);
});
test('no double counting: cache and batch apply only after replacement/routing', () => {
  const report = optimizeLine({ ...workload, repeatedPrefixShare: 0.5, batchableShare: 0.7 }, catalog);
  assert.equal(report.strategy, 'replace');
  near(report.savings.cache, 0);
  near(report.savings.batch, 0);
  near(Object.values(report.savings).reduce((a, b) => a + b, 0), report.current - report.optimized);
});
test('stacking uses marginal batch saving after cache, not baseline discount', () => {
  const report = optimizeLine({ ...workload, requirement: 'frontier', repeatedPrefixShare: 0.5, batchableShare: 0.5 }, catalog);
  near(report.savings.cache, 360);
  near(report.savings.batch, 260);
  near(report.beforeCommitment, 780);
  near(report.optimized, 624);
  near(Object.values(report.savings).reduce((a, b) => a + b, 0), report.current - report.optimized);
});
test('routing never lowers the required tier and is separate from a replacement', () => {
  const constrained = optimizeLine({ ...workload, task: 'chat' }, catalog);
  assert.equal(constrained.strategy, 'keep');
  assert.equal(constrained.routingPilot, undefined);
  const report = optimizeLine(workload, catalog);
  assert.equal(report.strategy, 'replace');
  near(report.savings.routing, 0);
  near(report.routingPilot!.monthlySavings, 378);
});
test('no affordable frontier option keeps baseline without inventing a discount', () => {
  const r = optimizeLine({...workload, modelId: small.id, requirement:'frontier'},catalog);
  assert.ok(r.qualityUnmet);
  near(r.optimized, r.current);
  near(r.savings.commitment,0);
});
test('context constraints exclude incompatible replacement', () => {
  const report = optimizeLine({ ...workload, inputTokens: 11_000 }, catalog);
  assert.equal(report.strategy, 'keep');
});
test('long context rate band switches only above threshold', () => {
  const long = { input: 30, output: 40 };
  const model = { ...flagship, longContext: { aboveInputTokens: 5_000, pricing: long } };
  assert.equal(pricingFor(model, 5000), model.standard);
  assert.equal(pricingFor(model, 5001), long);
});
test('nonstacking batch never applies a second discount to cached tokens', () => {
  const model = { ...flagship, standard: { ...flagship.standard,
    batch: { input: 5, output: 10, stackWithCache: false } } };
  const segment = segmentCost({ ...workload, repeatedPrefixShare: 0.5, batchableShare: 1 }, model, workload.requests);
  near(segment.batched, 700);
});
test('multiple lines sum correctly; annual savings are twelve months', () => {
  const report = optimizeWorkload([workload, { ...workload, id: '2' }], catalog);
  near(report.current, 2800);
  near(report.optimized, 224);
  near(report.annualSavings, (2800 - 224) * 12);
});
test('bad input is rejected instead of silently generating a bill', () => {
  assert.throws(() => optimizeLine({ ...workload, batchableShare: 1.01 }, catalog));
  assert.throws(() => optimizeLine({ ...workload, requests: -1 }, catalog));
});
test('nonstacking leaves one cold realtime call when half of two requests are batched', () => {
  const model = { ...flagship, standard: { ...flagship.standard,
    batch: { input: 5, output: 10, stackWithCache: false } } };
  const line = { ...workload, repeatedPrefixShare: 0.5, batchableShare: 0.5 };
  const segment = segmentCost(line, model, 2);
  near(segment.cached, 0.028);
  near(segment.batched, 0.021);
});
test('keep all traffic cached when batching would cost more', () => {
  const model = { ...flagship, standard: { ...flagship.standard,
    batch: { input: 5, output: 10, stackWithCache: false } } };
  const segment = segmentCost({ ...workload, outputTokens: 0, repeatedPrefixShare: 1, batchableShare: 1 }, model, 100);
  near(segment.batched, 0.28);
  near(segment.cached, segment.batched);
});
test('skip caching when cold writes and storage exceed read savings', () => {
  const cache = { ...flagship.standard.cache!, storagePerMillionTokenHour: 10, storageHoursPerWrite: 1 };
  const model = { ...flagship, standard: { ...flagship.standard, cache } };
  const segment = segmentCost({ ...workload, repeatedPrefixShare: 1 }, model, 2);
  near(segment.cached, segment.list);
});
test('empty workload cannot produce a zero-dollar report', () => {
  assert.throws(() => optimizeWorkload([], catalog), /at least one workload/);
});
