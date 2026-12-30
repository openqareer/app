import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BulkLlmClient, BulkLlmInput } from '../providers/bulkLlmClient';
import { FIT_MAX_ATTEMPTS } from '../data/sqliteVacancyFitStore';
import type { VacancyFitInput } from './vacancyFit';
import { BACKUP_MODEL } from './vacancyFitAssessor';
import { VacancyMechanicsRuntime } from './vacancyMechanicsRuntime';
import { formatVacancyMechanicsStats } from './vacancyMechanicsStats';

/** B999: пару, которую модель не осиливает, зовут ограниченное число раз, последний — запасную. */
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

const cleanup: Array<() => void> = [];
afterEach(() => {
  vi.useRealTimers();
  cleanup.splice(0).forEach((close) => close());
});

describe('B999: предел повторов в воркере', () => {
  it('запасная модель идёт только последним вызовом, журнал называет предел и причину', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'oq-b999-'));
    const runtime = new VacancyMechanicsRuntime(
      join(directory, 'db.sqlite'),
      Buffer.alloc(32, 8),
      () => true,
    );
    cleanup.push(() => {
      runtime.close();
      rmSync(directory, { recursive: true, force: true });
    });
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const lanes: Array<string | undefined> = [];
    const client = {
      complete: async (request: BulkLlmInput) => {
        if (request.task === 'vacancy-requirements') {
          const lines = request.input.split('\n').map((line) => line.replace(/^-\s*/u, '').trim());
          const read = lines.filter((line) => line && line !== 'Requirements');
          const rows = read.map((line) => ({
            text: line,
            sourceQuote: line,
            origin: 'structural',
            label: line.split(' ').slice(0, 3).join(' '),
            kind: 'skill',
          }));
          return { content: JSON.stringify({ requirements: rows }) };
        }
        lanes.push(request.firstLane);
        return { content: 'not json' };
      },
    } as unknown as BulkLlmClient;
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.parse('2026-12-27T00:00:00.000Z');

    for (let minute = 0; minute <= 5 * 24 * 60; minute += 5) {
      vi.setSystemTime(start + minute * 60_000);
      runtime.enqueue(source);
      await runtime.runNext(client);
    }

    expect(lanes).toHaveLength(FIT_MAX_ATTEMPTS);
    expect(lanes.filter((lane) => lane === BACKUP_MODEL)).toEqual([BACKUP_MODEL]);
    expect(lanes.at(-1)).toBe(BACKUP_MODEL);
    const stats = runtime.takeStats();
    expect(stats.atLimit).toBe(1);
    expect(formatVacancyMechanicsStats(stats, 60_000)).toMatch(/at_limit=1 .*assessment_/u);
  });
});
