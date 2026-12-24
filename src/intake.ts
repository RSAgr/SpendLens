import { REQUIREMENTS, TASKS } from './domain.ts';
import type { Requirement, Task, WorkloadLine } from './domain.ts';

export const MAX_INTAKE_CHARACTERS = 4000;
export const MAX_LINES = 10;
export const FIELDS = ['label', 'modelId', 'requests', 'inputTokens', 'outputTokens', 'task',
  'requirement', 'repeatedPrefixShare', 'batchableShare'] as const;
export type IntakeField = (typeof FIELDS)[number];
export interface ExtractedLine {
  workload: WorkloadLine;
  inferred: IntakeField[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
const fraction = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
const stringIn = <T extends string>(value: unknown, allowed: readonly T[]): value is T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value);

/** Treat LLM output as untrusted. A malformed or unsupported response must trigger manual entry. */
export function validateIntake(value: unknown, knownModels: readonly string[]): ExtractedLine[] {
  if (!isRecord(value) || !Array.isArray(value.lines) || value.lines.length < 1 || value.lines.length > MAX_LINES)
    throw new Error('Expected 1–10 workload lines');
  return value.lines.map((raw: unknown, i: number) => {
    if (!isRecord(raw)) throw new Error('Invalid workload line');
    const { label, modelId, requests, inputTokens, outputTokens, task, requirement,
      repeatedPrefixShare, batchableShare, inferred } = raw;
    if (typeof label !== 'string' || label.trim().length < 1 || label.length > 100 ||
      !stringIn(modelId, knownModels) || !integer(requests, 1, 1_000_000_000) ||
      !integer(inputTokens, 0, 10_000_000) || !integer(outputTokens, 0, 10_000_000) ||
      inputTokens + outputTokens === 0 || !stringIn<Task>(task, TASKS) ||
      !stringIn<Requirement>(requirement, REQUIREMENTS) || !fraction(repeatedPrefixShare) ||
      !fraction(batchableShare) || !Array.isArray(inferred) ||
      !inferred.every(field => stringIn(field, FIELDS)))
      throw new Error('Invalid workload fields');
    return {
      workload: { id: `intake-${i + 1}`, label: label.trim(), modelId, requests,
        inputTokens, outputTokens, task, requirement, repeatedPrefixShare, batchableShare },
      inferred: [...new Set(inferred)] as IntakeField[],
    };
  });
}
