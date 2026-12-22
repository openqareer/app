import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { WorkdayDetailResponse } from './detailFetch';
import type { HostChallengePauses } from './hostChallengePause';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { HostPace } from './textLanes';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const HOUR = 60 * 60_000;
const NOW = Date.parse('2026-12-22T18:00:00.000Z');
/** Две доски одного узла Workday, одна доска другого узла и площадка без общего темпа. */
const SITES: Readonly<Record<string, string>> = {
  'ats-workday-acme': 'https://acme.wd1.myworkdayjobs.com/Careers/job/1',
  'ats-workday-globex': 'https://globex.wd1.myworkdayjobs.com/Careers/job/1',
  'ats-workday-initech': 'https://initech.wd12.myworkdayjobs.com/Careers/job/1',
  'src-linkedin-guest': 'https://www.linkedin.com/jobs/view/1',
};

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  vi.restoreAllMocks();
});

function openStore() {
  const directory = mkdtempSync(join(tmpdir(), 'host-challenge-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return store;
}

/** Новый запуск обслуживания: память пуста, база прежняя. Возвращает, кого он спросил. */
async function restart(
  hostPauses: HostChallengePauses,
  nowMs: number,
  answer: (host: string) => WorkdayDetailResponse,
): Promise<string[]> {
  const asked: string[] = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId) => [
        {
          id: `${sourceId}:1`,
          title: 'Clerk',
          company: 'Acme',
          description: '',
          requiredSkills: [],
          url: SITES[sourceId]!,
        } as unknown as UnifiedVacancy,
      ],
      mergeSourceSlice: () => undefined,
      markExpired: () => 0,
    },
    sourceIds: () => Object.keys(SITES),
    boardUrl: (sourceId) => SITES[sourceId],
    hostPauses,
    now: () => nowMs,
    random: () => 0,
    sleep: async () => undefined,
    maxInFlight: 8,
    fetchDetail: async (url) => {
      const host = new URL(url).hostname.split('.').slice(0, 2).join('.');
      asked.push(host);
      return answer(host);
    },
  });
  await backfill.step();
  return asked.sort();
}

const challenge = (): WorkdayDetailResponse => ({ status: 403, challenged: true });
const refuse = (): WorkdayDetailResponse => ({ status: 429 });

describe('B886: пауза после проверки Cloudflare переживает перезапуск', () => {
  it('отказавший узел и площадка ждут свои шесть часов, остальные работают', async () => {
    const store = openStore();
    const first = await restart(store.hostChallengePauses(), NOW, (host) =>
      host === 'initech.wd12' ? { status: 500 } : challenge(),
    );
    expect(first).toEqual(['acme.wd1', 'initech.wd12', 'www.linkedin']);
    // Соседняя доска того же узла после перезапуска тоже ждёт.
    expect(await restart(store.hostChallengePauses(), NOW + 5 * HOUR, refuse)).toEqual([
      'initech.wd12',
    ]);
    expect(await restart(store.hostChallengePauses(), NOW + 6 * HOUR, refuse)).toEqual(first);
  });

  it('новая пауза прежние не стирает, отжившие уходят из записи', () => {
    const pauses = openStore().hostChallengePauses();
    new HostPace(pauses).refused('old', NOW, 1, true);
    new HostPace(pauses).refused('a', NOW + 3 * HOUR, 1, true);
    expect(pauses.load()).toEqual({ old: NOW + 6 * HOUR, a: NOW + 9 * HOUR });
    new HostPace(pauses).refused('b', NOW + 7 * HOUR, 1, true);
    expect(pauses.load()).toEqual({ a: NOW + 9 * HOUR, b: NOW + 13 * HOUR });
  });

  it('обычный отказ по темпу в базу не пишется', async () => {
    const store = openStore();
    await restart(store.hostChallengePauses(), NOW, refuse);
    expect(store.hostChallengePauses().load()).toEqual({});
  });

  it('занятая база чтение не роняет: пауза остаётся в памяти', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const store = openStore();
    const pauses = store.hostChallengePauses();
    store.close();
    cleanups.length = 0;
    expect(await restart(pauses, NOW, challenge)).toHaveLength(3);
    expect(warn).toHaveBeenCalled();
  });
});
