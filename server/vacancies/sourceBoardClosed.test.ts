import { describe, expect, it, vi } from 'vitest';
import type { LinkProbeOutcome } from './linkLivenessProbe';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';

const HOUR = 3_600_000;
// Relative to now: a fixed date ages out of the intake freshness window (failed on main from 2026-12-03).
const BASE = Date.now() - 24 * HOUR;

const vacancy = (sourceId: string): UnifiedVacancy => ({
  id: 'v-1',
  fingerprint: 'fp-1',
  title: 'Senior Engineer',
  company: 'Acme',
  isRemote: true,
  description: 'Senior Engineer specializing in TypeScript and resilient backend systems.',
  url: 'https://example.com/v-1',
  publishedAt: new Date(BASE).toISOString(),
  status: 'active',
  requiredSkills: ['TypeScript'],
  provenance: {
    sourceId,
    sourceType: 'json_api',
    sourceUrl: 'https://example.com/v-1',
    observedAt: new Date(BASE).toISOString(),
  },
});

const source = (id: string): VacancySourceConfig => ({
  id,
  name: id,
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://example.com/api',
  refreshIntervalMinutes: 30,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

function httpError(status: number): Error {
  return new Error(`vacancy_source_unreachable: ${status}`);
}

describe('ATS board answering 404 (03.11 prod: greenhouse amplitude/postman, recruitee google)', () => {
  async function closedBoard(options: { page?: LinkProbeOutcome; onAsk?: () => void }) {
    const id = 'ats-greenhouse-amplitude';
    let answer: 'ok' | 404 = 'ok';
    const pool = new MemoryVacancyPoolStore();
    const { page, onAsk } = options;
    const engine = new MultiSourceVacancyEngine({
      sources: [source(id)],
      pool,
      fetcher: async () => {
        if (answer === 404) throw httpError(404);
        return [vacancy(id)];
      },
      ...(page
        ? {
            linkProbe: async () => {
              onAsk?.();
              return page;
            },
          }
        : {}),
    });
    await engine.syncSource(id, undefined, BASE);
    answer = 404;
    const active = () => pool.countSourceSlice(id).active;
    const poll = async (hour: number) => {
      await engine.syncSource(id, undefined, BASE + hour * HOUR);
      await engine.emptyBoardChecksIdle();
    };
    await poll(20);
    await poll(40);
    expect(active()).toBe(1);
    await poll(60);
    return { active, poll, stored: () => engine.getSources().find((s) => s.id === id) };
  }

  it('третий 404 на список снимает доску, когда страницы вакансий тоже ответили 404', async () => {
    const { active, poll, stored } = await closedBoard({ page: { status: 404 } });
    expect(active()).toBe(0);
    expect(stored()?.lastErrorMessage).toMatch(/board_closed/);
    expect(stored()?.itemsActiveTotal).toBe(0);

    await poll(80);
    expect(stored()?.lastErrorMessage).toMatch(/board_closed: 4/);
  });

  it.each([
    ['страница открыта', { status: 200 }],
    ['страница не ответила', { status: 503 }],
    ['проверять страницы нечем', undefined],
  ])('%s: вакансии остаются, сколько бы раз список ни ответил 404', async (_, page) => {
    const { active, poll, stored } = await closedBoard({ ...(page ? { page } : {}) });
    await poll(80);
    await poll(100);
    expect(active()).toBe(1);
    expect(stored()?.lastErrorMessage).not.toMatch(/board_closed/);
  });

  it('OPENQAREER_EMPTY_BOARD_PAGES=0 останавливает и этот путь', async () => {
    vi.stubEnv('OPENQAREER_EMPTY_BOARD_PAGES', '0');
    const onAsk = vi.fn();
    const { active } = await closedBoard({ page: { status: 404 }, onAsk });
    vi.unstubAllEnvs();
    expect(active()).toBe(1);
    expect(onAsk).not.toHaveBeenCalled();
  });

  it('does not count a 404 on a non-ATS source and resets the count after a good reading', async () => {
    const id = 'src-plain';
    const pool = new MemoryVacancyPoolStore();
    let answer: 'ok' | 404 = 'ok';
    const engine = new MultiSourceVacancyEngine({
      sources: [source(id)],
      pool,
      fetcher: async () => {
        if (answer === 404) throw httpError(404);
        return [vacancy(id)];
      },
    });
    await engine.syncSource(id, undefined, BASE);
    answer = 404;
    for (let i = 1; i <= 4; i += 1) await engine.syncSource(id, undefined, BASE + i * 20 * HOUR);
    expect(pool.countSourceSlice(id).active).toBe(1);
  });
});

describe('HTTP status carried only in the message', () => {
  it('backs a source off on 429 even when the error has no statusCode field', async () => {
    const id = 'src-429';
    let calls = 0;
    const engine = new MultiSourceVacancyEngine({
      sources: [source(id)],
      fetcher: async () => {
        calls += 1;
        throw httpError(429);
      },
    });
    await engine.syncDue(BASE);
    await engine.syncDue(BASE + 5 * 60_000);
    expect(calls).toBe(1);
  });
});

describe('source whose tool is not installed (Glassdoor/ZipRecruiter without obscura)', () => {
  it('is reported as not configured, not as an error, and never counts as a failed reading', async () => {
    const id = 'src-glassdoor';
    const engine = new MultiSourceVacancyEngine({
      sources: [source(id)],
      fetcher: async () => {
        throw new Error('source_not_configured: obscura binary is not installed');
      },
    });
    const outcome = await engine.syncSource(id, undefined, BASE);
    expect(outcome.status).toBe('disabled');
    expect(outcome.message).toMatch(/source_not_configured/);
    const stored = engine.getSources().find((s) => s.id === id);
    expect(stored?.lastStatus).not.toBe('error');
    expect(stored?.lastErrorMessage).toMatch(/source_not_configured/);
  });
});
