import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SealedText } from './sealedText';
import { FIT_MAX_ATTEMPTS, SqliteVacancyFitStore } from './sqliteVacancyFitStore';
import type { VacancyFitInput } from '../domain/vacancyFit';

/**
 * B999, прод 26–27.12: показ списка и фоновый обход ставили упавшую пару заново с attempts=0,
 * одна вакансия дала больше 500 платных отказов за двое суток.
 */
const input: VacancyFitInput = {
  candidateId: 'candidate-a',
  vacancyId: 'vacancy',
  description: 'TypeScript required.',
  requirements: [],
  facts: [],
  checkedFactIds: [],
  gates: {} as VacancyFitInput['gates'],
  assessments: [],
};
const start = Date.parse('2026-12-27T00:00:00.000Z');
const at = (minutes: number) => new Date(start + minutes * 60_000).toISOString();

/** Как прод: каждые пять минут вакансию снова ставят, воркер берёт всё, что дают взять. */
function modelCalls(store: SqliteVacancyFitStore, fromMinute: number, toMinute: number): number[] {
  const calls: number[] = [];
  for (let minute = fromMinute; minute <= toMinute; minute += 5) {
    store.retryFailed(input, at(minute));
    const job = store.claim({ now: at(minute) });
    if (!job) continue;
    calls.push(minute);
    store.fail(job, { retry: job.attempts < 3, reason: 'assessment_model_unavailable', now: at(minute) });
  }
  return calls;
}

describe('пара, которую модель не осиливает', () => {
  const store = () => {
    const made = new SqliteVacancyFitStore(new DatabaseSync(':memory:'), new SealedText(Buffer.alloc(32, 7)));
    made.enqueue(input, at(0));
    return made;
  };

  it('берётся не больше заданного числа раз, паузы растут: час, шесть часов, сутки', () => {
    const calls = modelCalls(store(), 0, 5 * 24 * 60);
    expect(calls).toHaveLength(FIT_MAX_ATTEMPTS);
    const [, , third, fourth, fifth, sixth] = calls as [number, number, number, number, number, number];
    expect(fourth - third).toBeGreaterThanOrEqual(60);
    expect(fifth - fourth).toBeGreaterThanOrEqual(6 * 60);
    expect(sixth - fifth).toBeGreaterThanOrEqual(24 * 60);
  });

  it('после предела остаётся без расчёта; изменившийся вход даёт новую пару', () => {
    const made = store();
    modelCalls(made, 0, 5 * 24 * 60);
    expect(made.getJobStatus(input)?.state).toBe('failed');
    const changed = { ...input, description: 'TypeScript and SQL required.' };
    expect(made.enqueue(changed, at(5 * 24 * 60)).status).toBe('pending');
  });

  it('«Повторить» человека даёт один вызов без паузы, и после предела тоже', () => {
    const made = store();
    modelCalls(made, 0, 5 * 24 * 60);
    const minute = 6 * 24 * 60;
    made.retryFailed(input, at(minute), { explicit: true });
    const job = made.claim({ now: at(minute) })!;
    made.fail(job, { retry: job.attempts < 3, reason: 'assessment_model_unavailable', now: at(minute) });
    expect(job.attempts).toBeGreaterThan(FIT_MAX_ATTEMPTS);
    expect(made.claim({ now: at(minute + 60) })).toBeUndefined();
  });
});
