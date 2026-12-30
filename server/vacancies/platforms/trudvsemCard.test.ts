import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { checkUnseenLinks, GONE_AGAIN_AFTER_MS, UnseenLinkWalk } from '../unseenLinkCheck';
import { createTrudvsemCardProbe, isTrudvsemPage } from './trudvsemCard';

const PAGE = 'https://trudvsem.ru/vacancy/card/1027700404797/a01f7ea4';
const json = (body: unknown, status = 200) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
const EMPTY = { status: '200', meta: { total: 0, limit: 100 }, results: {} };
const OPEN = { status: '200', meta: { total: 1 }, results: { vacancies: [{ vacancy: {} }] } };

const answering = (response: () => Response, asked: string[] = []) =>
  createTrudvsemCardProbe({
    fetchImpl: async (url) => {
      asked.push(String(url));
      return response();
    },
  });

describe('карточка «Работы России» в открытом API', () => {
  it('спрашивает вакансию по номеру; пустой ответ — снята, запись — открыта', async () => {
    const asked: string[] = [];
    expect(await answering(() => json(EMPTY), asked)(PAGE)).toEqual({
      status: 200,
      pageSignal: 'closed',
    });
    expect(asked).toEqual([
      'https://opendata.trudvsem.ru/api/v1/vacancies/vacancy/1027700404797/a01f7ea4',
    ]);
    expect(await answering(() => json(OPEN))(PAGE)).toEqual({ status: 200 });
  });

  it.each([
    ['502', () => json('<html>Bad Gateway</html>', 502)],
    ['404', () => json('', 404)],
    ['страница работ вместо JSON', () => json('<html></html>')],
    ['другой статус в теле', () => json({ ...EMPTY, status: '500' })],
    ['пусто без счётчика', () => json({ status: '200', results: {} })],
  ])('сбой API (%s) не ответ о вакансии', async (_name, response) => {
    const outcome = await answering(response)(PAGE);
    expect(outcome.status).toBeUndefined();
    expect(outcome.error).toBeTruthy();
  });

  it('узнаёт только адрес карточки', () => {
    expect(isTrudvsemPage(PAGE)).toBe(true);
    expect(isTrudvsemPage('https://trudvsem.ru/vacancy/search')).toBe(false);
    expect(isTrudvsemPage('https://example.com/vacancy/card/1/2')).toBe(false);
  });
});

const vacancy = (id: string): UnifiedVacancy => ({
  id: `src-trudvsem:${id}`,
  fingerprint: id,
  title: `Инженер ${id}`,
  company: 'ООО Ромашка',
  isRemote: false,
  description: 'Работа.',
  requiredSkills: [],
  url: `https://trudvsem.ru/vacancy/card/1/${id}`,
  provenance: {
    sourceType: 'json_api',
    sourceId: 'src-trudvsem',
    sourceUrl: `https://trudvsem.ru/vacancy/card/1/${id}`,
    observedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
  },
  publishedAt: new Date().toISOString(),
  status: 'active',
});

async function twoChecks(ids: readonly string[], closed: (url: string) => boolean) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  pool.replaceSourceSlice('src-trudvsem', ids.map(vacancy));
  const walk = new UnseenLinkWalk(0);
  const card = createTrudvsemCardProbe({
    fetchImpl: async (url) => json(closed(String(url)) ? EMPTY : OPEN),
  });
  const run = (nowMs: number) =>
    checkUnseenLinks(
      pool,
      async () => ({ status: 460 }),
      ['src-trudvsem'],
      walk,
      nowMs,
      undefined,
      undefined,
      undefined,
      card,
    );
  const first = await run(Date.now());
  // Открывшаяся отмечена виденной, «нет» спрашивается снова после паузы повтора.
  const second = await run(Date.now() + 6 * GONE_AGAIN_AFTER_MS);
  pool.close();
  return { first, second };
}

describe('снятие «Работы России» по карточке API', () => {
  it('снимает со второго ответа «нет»', async () => {
    const { first, second } = await twoChecks(['dead', 'live'], (url) => url.endsWith('/dead'));
    expect(first).toMatchObject({ gone: 0, open: 1 });
    expect(second.goneLinks.map((link) => link.id)).toEqual(['src-trudvsem:dead']);
  });

  it('все ответы пустые и ни одной открытой в такте — похоже на сбой, не снимает', async () => {
    const { first, second } = await twoChecks(['a', 'b'], () => true);
    expect(first.gone + second.gone).toBe(0);
  });
});
