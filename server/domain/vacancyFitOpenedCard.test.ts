import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { BulkLlmClient, BulkLlmInput } from '../providers/bulkLlmClient';
import { recordBalance } from '../providers/openRouterReserve';
import type { VacancyFitInput } from './vacancyFit';
import { VacancyMechanicsRuntime } from './vacancyMechanicsRuntime';

const source: VacancyFitInput = {
  candidateId: 'candidate-a',
  vacancyId: 'vacancy',
  description: 'Requirements\n- TypeScript experience required\n- Node services\n- SQL queries',
  requirements: [],
  facts: [
    {
      id: 'fact',
      candidateId: 'candidate-a',
      kind: 'fact',
      status: 'confirmed',
      sensitive: false,
      sourceMessageIds: ['message'],
      statement: 'TypeScript services',
    },
  ],
  checkedFactIds: ['fact'],
  gates: {
    role: { status: 'matched', reason: 'confirmed' },
    level: { status: 'matched', reason: 'confirmed' },
    region: { status: 'matched', reason: 'confirmed' },
    workFormat: { status: 'matched', reason: 'confirmed' },
    workAuthorization: { status: 'matched', reason: 'confirmed' },
  },
};

const other: VacancyFitInput = {
  ...source,
  vacancyId: 'other',
  description: 'Requirements\n- Java experience required\n- Kafka services\n- Oracle queries',
};

const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((close) => close()));

function setup(balance: number) {
  const directory = mkdtempSync(join(tmpdir(), 'oq-opened-'));
  const runtime = new VacancyMechanicsRuntime(
    join(directory, 'db.sqlite'),
    Buffer.alloc(32, 8),
    () => true,
  );
  cleanup.push(() => {
    runtime.close();
    rmSync(directory, { recursive: true, force: true });
  });
  recordBalance(runtime.database, balance, '2026-12-31T10:00:00.000Z');
  const asked: BulkLlmInput[] = [];
  const client = {
    complete: async (request: BulkLlmInput) => {
      asked.push(request);
      if (request.task !== 'vacancy-requirements') return { content: '{"assessments":[]}' };
      const lines = request.input.split('\n').map((line) => line.replace(/^-\s*/u, '').trim());
      const rows = lines
        .filter((line) => line && line !== 'Requirements')
        .map((line) => ({
          text: line,
          sourceQuote: line,
          origin: 'structural',
          label: line.split(' ').slice(0, 3).join(' '),
          kind: 'skill',
        }));
      return { content: JSON.stringify({ requirements: rows }) };
    },
  } as unknown as BulkLlmClient;
  const drain = async () => {
    for (let step = 0; step < 6; step += 1) await runtime.runNext(client);
  };
  return { runtime, asked, drain };
}

const state = (runtime: VacancyMechanicsRuntime, input: VacancyFitInput) =>
  runtime.fit.getJobState(input);

describe('31.12: остаток ниже запаса для кандидатов', () => {
  it('считается только карточка, которую кандидат открыл сам', async () => {
    const { runtime, asked, drain } = setup(3);
    runtime.enqueue(other);
    runtime.enqueue(source, { opened: true });
    await drain();
    expect(state(runtime, source)).toBe('completed');
    expect(state(runtime, other)).toBe('pending');
    expect(asked.map(({ task }) => task)).toContain('vacancy-fit');
    expect(asked.every(({ forCandidate }) => forCandidate === true)).toBe(true);
    expect(asked.some(({ input }) => input.includes('Kafka'))).toBe(false);
  });

  it('карточку поставил фон, кандидат открыл её позже: расчёт идёт', async () => {
    const { runtime, drain } = setup(3);
    runtime.enqueue(source, { backgroundRank: 5 });
    await drain();
    expect(state(runtime, source)).toBe('pending');
    runtime.cardOpened(source);
    await drain();
    expect(state(runtime, source)).toBe('completed');
  });

  it('выше запаса фон считает всё и платит как фон', async () => {
    const { runtime, asked, drain } = setup(20);
    runtime.enqueue(other);
    await drain();
    expect(state(runtime, other)).toBe('completed');
    expect(asked.some(({ forCandidate }) => forCandidate)).toBe(false);
  });
});
