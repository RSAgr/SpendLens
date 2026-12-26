import { test } from 'node:test';
import assert from 'node:assert/strict';
import { explainCosts, optimizeLine } from '../src/engine.ts';
import { flagship, small, workload } from './fixtures.ts';

test('auditable baseline and full switch omit the unselected routing pilot and private labels', () => {
  const models = [flagship, small];
  const r = optimizeLine(workload, models);
  const steps = explainCosts(workload, r, models).join('\n');
  assert.match(r.reason, /Fixture small meets the capable tier for classification/);
  assert.match(steps, /100,000 × \(1000 × \$10 \+ 200 × \$20\).*\$1,400.00/);
  assert.match(steps, /Model choice · save \$1,260.00 → \$140.00/);
  assert.match(steps, /Optional commitment .*\$28.00 → \$112.00/);
  assert.doesNotMatch(steps, /Ticket classifier/);
  assert.equal(r.savings.routing, 0);
});

test('each displayed step starts with the previous subtotal and commitment stays separate', () => {
  const line = { ...workload, repeatedPrefixShare: 0.5, batchableShare: 0.5 };
  const r = optimizeLine(line, [flagship]);
  const steps = explainCosts(line, r, [flagship]);
  assert.match(steps[2]!, /Cache · save \$360.00 → \$1,040.00/);
  assert.match(steps[3]!, /Batch · save \$260.00 → \$780.00/);
  assert.equal(r.beforeCommitment, 780);
  assert.equal(r.optimized, 624);
});

test('unattainable tier suppresses recommendations and hypothetical credits', () => {
  const line = { ...workload, modelId: small.id, requirement: 'frontier' as const };
  const r = optimizeLine(line, [small, flagship]);
  assert.match(r.reason, /frontier tier/);
  assert.equal(explainCosts(line, r, [small, flagship]).length, 1);
  assert.equal(r.optimized, r.current);
});

test('sub-cent request prices stay visible and task success requires a separate replay', () => {
  const models = [flagship, small];
  const report = optimizeLine(workload, models);
  const steps = explainCosts(workload, report, models).join('\n');
  assert.match(steps, /Average cost per API request · \$0.014 → \$0.0014 before commitment/);
  assert.match(steps, /including retries and failed attempts/);
  assert.match(steps, /If none succeed, reject/);
  assert.deepEqual(report, optimizeLine(workload, models));
});

test('quality checks distinguish support escalations from retrieval quality', () => {
  for (const [task, expected] of [
    ['chat', /track escalations/],
    ['rag', /fewer retrieved passages/],
  ] as const) {
    const line = { ...workload, task };
    const report = optimizeLine(line, [flagship]);
    assert.match(explainCosts(line, report, [flagship]).join('\n'), expected);
  }
});
