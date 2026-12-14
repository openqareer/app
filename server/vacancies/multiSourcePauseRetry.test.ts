import { describe, expect, it } from 'vitest';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { CEILING_BACKOFF_MS } from './politeScheduler';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

/**
 * B805 — директива владельца: источник при сбоях ставится на паузу с повтором,
 * а не отключается.
 */
const START_MS = Date.parse('2026-12-15T00:00:00Z');

function source(id: string): VacancySourceConfig {
  return {
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: 'https://example.com/api',
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  };
}

describe('сбой источника: пауза и повтор по расписанию', () => {
  it.each([
    'vacancy_source_unreachable: 404',
    'vacancy_source_unreachable: 403',
    'getaddrinfo ENOTFOUND example.com',
  ])('после серии «%s» источник остаётся включён и опрашивается после паузы', async (message) => {
    let calls = 0;
    let failing = true;
    let nowMs = START_MS;
    const id = 'src-flaky';
    const engine = new MultiSourceVacancyEngine({
      sources: [source(id)],
      fetcher: async () => {
        calls += 1;
        if (failing) throw new Error(message);
        return [];
      },
    });

    for (let attempt = 0; attempt < 6; attempt += 1) {
      await engine.syncSource(id, undefined, nowMs);
      nowMs += CEILING_BACKOFF_MS;
    }
    nowMs -= CEILING_BACKOFF_MS;

    expect(engine.getSource(id)).toMatchObject({ enabled: true, lastStatus: 'error' });
    const paused = await engine.syncDue(nowMs + 60_000);
    expect(paused).toHaveLength(0);
    expect(calls).toBe(6);

    failing = false;
    const retried = await engine.syncDue(nowMs + CEILING_BACKOFF_MS);

    expect(retried.map((outcome) => outcome.status)).toEqual(['healthy']);
    expect(engine.getScheduler().getScheduleInfo(id).consecutiveFailures).toBe(0);
  });
});
