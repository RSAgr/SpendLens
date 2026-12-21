import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateIntake } from '../src/intake.ts';
import { flagship, workload } from './fixtures.ts';

const models = [flagship.id];
const line = { ...workload, inferred: ['inputTokens', 'batchableShare'] };
test('valid intake preserves fields and inference labels', () => {
  const [result] = validateIntake({ lines: [line] }, models);
  assert.ok(result);
  assert.equal(result.workload.requests, workload.requests);
  assert.deepEqual(result.inferred, ['inputTokens', 'batchableShare']);
});
test('invalid model, token types, and non-finite numbers are rejected', () => {
  for (const malformed of [{ ...line, modelId: 'invented' }, { ...line, requests: '1000' }, { ...line, inputTokens: Infinity }])
    assert.throws(() => validateIntake({ lines: [malformed] }, models));
});
test('invalid percentages, tasks and inferred keys are rejected', () => {
  for (const malformed of [{ ...line, repeatedPrefixShare: 50 }, { ...line, task: 'unknown' }, { ...line, inferred: ['price'] }])
    assert.throws(() => validateIntake({ lines: [malformed] }, models));
});
test('empty or oversized response is rejected', () => {
  assert.throws(() => validateIntake({ lines: [] }, models));
  assert.throws(() => validateIntake({ lines: Array(11).fill(line) }, models));
});
