import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createHttpLinkProbe, judgeLinkOutcome } from '../linkLivenessProbe';
import {
  checkUnseenLinks,
  GONE_AGAIN_AFTER_MS,
  linkCheckSourceIds,
  UNSEEN_PER_PLATFORM,
  UNSEEN_REPROBE_MS,
  UnseenLinkWalk,
} from '../unseenLinkCheck';
import type { VacancyPoolStore } from '../vacancyPoolStore';
import { platformCardUrl } from './cardProbe';
import { fileGoneStore } from './goneStore';
import { jobtechPlan } from './jobtech';

describe('карточка площадки вместо страницы, которая всегда отвечает 200', () => {
  it('подставляет адрес API для EURES и JobTech и не трогает чужие', () => {
    expect(platformCardUrl('https://europa.eu/eures/portal/jv-se/jv-details/MTIz?lang=en')).toBe(
      'https://europa.eu/eures/api/jv-searchengine/public/jv/id/MTIz?requestLang=en',
    );
    expect(platformCardUrl('https://arbetsformedlingen.se/platsbanken/annonser/31899836')).toBe(
      'https://jobsearch.api.jobtechdev.se/ad/31899836',
    );
    expect(platformCardUrl('https://example.com/job/1')).toBeUndefined();
  });

  it('404 карточки — снята, хотя сама страница открывается', async () => {
    const asked: string[] = [];
    const probe = createHttpLinkProbe({
      fetchImpl: (async (input: string | URL | Request) => {
        asked.push(String(input));
        return new Response('{}', { status: 404 });
      }) as typeof fetch,
    });
    const url = 'https://arbetsformedlingen.se/platsbanken/annonser/1';
    expect(judgeLinkOutcome(await probe(url), url).verdict).toBe('gone');
    expect(asked.every((a) => a === 'https://jobsearch.api.jobtechdev.se/ad/1')).toBe(true);
  });
});

describe('EURES снимает только второй «нет» подряд', () => {
  const link = { id: 'v1', url: 'https://europa.eu/eures/portal/jv-se/jv-details/MTIz?lang=en' };
  const pool = () =>
    ({
      loadUnseenLinks: () => [link],
      markSeen: () => {},
      markExpired: () => {},
    }) as unknown as VacancyPoolStore;
  const answers = (...statuses: (number | undefined)[]) => {
    const queue = [...statuses];
    return async () => {
      const status = queue.shift();
      return status === undefined ? { error: 'fetch failed' } : { status };
    };
  };

  async function goneOnEachCheck(sourceId: string, ...statuses: (number | undefined)[]) {
    const walk = new UnseenLinkWalk(0);
    const probe = answers(...statuses);
    const gone: number[] = [];
    for (let check = 0; check < statuses.length; check += 1) {
      const nowMs = Date.parse('2026-12-24T00:00:00Z') + check * UNSEEN_REPROBE_MS;
      gone.push((await checkUnseenLinks(pool(), probe, [sourceId], walk, nowMs)).goneLinks.length);
    }
    return gone;
  }

  it('первый 404 не снимает, второй снимает; открывшаяся карточка обнуляет счёт', async () => {
    expect(await goneOnEachCheck('src-fh-eures', 404, 404)).toEqual([0, 1]);
    expect(await goneOnEachCheck('src-fh-eures', 404, 200, 404)).toEqual([0, 0, 0]);
    expect(await goneOnEachCheck('src-fh-jobtech', 404, 404)).toEqual([0, 1]);
    expect(await goneOnEachCheck('src-fh-eures', 404, 429, 404)).toEqual([0, 0, 1]);
    expect(await goneOnEachCheck('src-fh-greenhouse-acme', 404)).toEqual([1]);
  });

  it('карточки площадки проверяются каждый такт, сколько бы ни было других источников', async () => {
    const others = Array.from({ length: 500 }, (_, i) => `src-fh-greenhouse-${i}`);
    const asked: string[] = [];
    const store = {
      loadUnseenLinks: ([sourceId]: string[], _before: number, limit: number) =>
        Array.from({ length: Math.min(limit, 60) }, (_, i) => ({
          id: `${sourceId}:${i}`,
          url: `https://example.com/${sourceId}/${i}`,
        })),
      markSeen: () => {},
      markExpired: () => {},
    } as unknown as VacancyPoolStore;
    const probe = async (url: string) => (asked.push(url), { status: 200 });
    await checkUnseenLinks(store, probe, [...others, 'src-fh-eures'], new UnseenLinkWalk(0), 1e12);
    expect(asked.filter((url) => url.includes('src-fh-eures'))).toHaveLength(UNSEEN_PER_PLATFORM);
    expect(asked).toHaveLength(UNSEEN_PER_PLATFORM + 100);
  });

  it('после перезапуска второй «нет» через минуту не снимает, через час снимает', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'platform-gone-'));
    const path = join(directory, 'gone.json');
    const start = Date.parse('2026-12-24T00:00:00Z');
    const gone: number[] = [];
    for (const at of [start, start + 60_000, start + GONE_AGAIN_AFTER_MS]) {
      const walk = new UnseenLinkWalk(0, Math.random, fileGoneStore(path));
      const report = await checkUnseenLinks(pool(), answers(404), ['src-fh-eures'], walk, at);
      gone.push(report.goneLinks.length);
    }
    expect(gone).toEqual([0, 0, 1]);
    rmSync(directory, { recursive: true, force: true });
  });

  it.each(['src-fh-jobtech', 'src-fh-eures'])(
    '%s: отказ, 429, 5xx и обрыв сети — не «нет», ни первым ответом, ни вторым',
    async (sourceId) => {
      for (const silent of [403, 429, 500, 503, undefined]) {
        expect(await goneOnEachCheck(sourceId, silent, 404)).toEqual([0, 0]);
        expect(await goneOnEachCheck(sourceId, 404, silent)).toEqual([0, 0]);
        expect(await goneOnEachCheck(sourceId, 404, silent, 404)).toEqual([0, 0, 1]);
      }
      expect(await goneOnEachCheck(sourceId, 404, 200, 404)).toEqual([0, 0, 0]);
    },
  );

  it('карточки выключенной площадки проверяются, выключенной доски — нет', () => {
    expect(
      linkCheckSourceIds([
        { id: 'src-fh-jobtech', enabled: false },
        { id: 'src-fh-greenhouse-acme', enabled: false },
        { id: 'src-fh-greenhouse-open', enabled: true },
      ]),
    ).toEqual(['src-fh-jobtech', 'src-fh-greenhouse-open']);
  });

  it('JobTech: пропал из двух полных обходов, а карточка открывается — остаётся', async () => {
    let marked = 0;
    let expired = 0;
    const store = {
      loadUnseenLinks: () => [
        { id: 'v1', url: 'https://arbetsformedlingen.se/platsbanken/annonser/1' },
      ],
      markSeen: (ids: string[]) => void (marked += ids.length),
      markExpired: (ids: string[]) => void (expired += ids.length),
    } as unknown as VacancyPoolStore;
    expect(jobtechPlan.dropsByWalk).toBe(false);
    await checkUnseenLinks(store, answers(200), ['src-fh-jobtech'], new UnseenLinkWalk(0), 1e12);
    expect([marked, expired]).toEqual([1, 0]);
  });
});
