import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { judgeLinkOutcome } from './linkLivenessProbe';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { memoryGoneStore } from './platforms/goneStore';
import {
  checkUnseenLinks,
  GONE_AGAIN_AFTER_MS,
  linkCheckSourceIds,
  UNSEEN_MAX_UNANSWERED,
  UNSEEN_PER_SOURCE,
  UNSEEN_REPROBE_MS,
  UnseenLinkWalk,
} from './unseenLinkCheck';

const DAY = 24 * 60 * 60 * 1000;
const SOURCE = 'ats-greenhouse-acme';
const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((done) => done()));

function vacancy(id: string, seenAgoDays: number): UnifiedVacancy {
  return {
    id,
    fingerprint: `fp-${id}`,
    title: `CFO ${id}`,
    company: 'Acme',
    isRemote: true,
    description: 'Executive search.',
    requiredSkills: [],
    url: `https://boards.example.com/acme/jobs/${id}`,
    provenance: {
      sourceType: 'json_api',
      sourceId: SOURCE,
      sourceUrl: `https://boards.example.com/acme/jobs/${id}`,
      observedAt: new Date(Date.now() - seenAgoDays * DAY).toISOString(),
    },
    publishedAt: new Date(Date.now() - 60 * DAY).toISOString(),
    status: 'active',
  };
}

const source: VacancySourceConfig = {
  id: SOURCE,
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://boards.example.com/acme',
  refreshIntervalMinutes: 180,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

describe('переход на список вакансий — снятое объявление (B642)', () => {
  it('редирект на корень или на родительский список — gone, на другую страницу — open', () => {
    const url = 'https://boards.example.com/acme/jobs/123';
    expect(
      judgeLinkOutcome({ status: 302, location: 'https://boards.example.com/acme/jobs' }, url)
        .verdict,
    ).toBe('gone');
    expect(judgeLinkOutcome({ status: 301, location: '/' }, url).verdict).toBe('gone');
    expect(
      judgeLinkOutcome({ status: 301, location: '/acme/jobs/123?gh_src=1' }, url).verdict,
    ).toBe('open');
    expect(judgeLinkOutcome({ status: 302 }, url).verdict).toBe('open');
  });
});

describe('проверка ссылок, невиденных в последнем чтении (B642)', () => {
  it('снятое хоронит, живое отмечает виденным, свежевиденное не трогает', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'unseen-'));
    const path = join(directory, 'pool.db');
    const pool = new SqliteVacancyPoolStore({ databasePath: path });
    const read = new DatabaseSync(path);
    cleanup.push(() => {
      read.close();
      pool.close();
      rmSync(directory, { recursive: true, force: true });
    });
    pool.replaceSourceSlice(SOURCE, [vacancy('dead', 3), vacancy('alive', 3), vacancy('fresh', 0)]);
    const asked: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: [source],
      pool,
      linkProbe: async (url) => {
        asked.push(url);
        return url.endsWith('/dead') ? { status: 404 } : { status: 200 };
      },
    });

    const report = await engine.probeUnseenEmployerLinks();

    expect(report).toEqual({ checked: 2, gone: 1, open: 1, unknown: 0 });
    expect(asked.some((url) => url.endsWith('/fresh'))).toBe(false);
    const rows = read
      .prepare('SELECT id, expired, observed_ms FROM vacancy_pool_index ORDER BY id')
      .all() as Array<{ id: string; expired: number; observed_ms: number }>;
    const byId = new Map(rows.map((row) => [row.id, row]));
    expect(byId.get('dead')?.expired).toBe(1);
    expect(byId.get('alive')?.expired).toBe(0);
    expect(byId.get('alive')!.observed_ms).toBeGreaterThan(Date.now() - 60_000);

    const again = await engine.probeUnseenEmployerLinks();
    expect(again.checked).toBe(0);
  });

  it('площадка без ответа не держит очередь: до снятой вакансии другого работодателя обход доходит', async () => {
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    cleanup.push(() => pool.close());
    const silent = Array.from({ length: 30 }, (_, index) => vacancy(`s${index}`, 5));
    const dead = vacancy('dead', 2);
    const OTHER = 'ats-teamtailor-other';
    pool.replaceSourceSlice(SOURCE, silent);
    pool.replaceSourceSlice(OTHER, [
      { ...dead, provenance: { ...dead.provenance, sourceId: OTHER } },
    ]);
    const walk = new UnseenLinkWalk(0);
    const asked: string[] = [];
    const probe = async (url: string) => {
      asked.push(url);
      return url.endsWith('/dead') ? { status: 404 } : { status: 403 };
    };

    const ids = [SOURCE, OTHER];
    const first = await checkUnseenLinks(pool, probe, ids, walk, Date.now());
    const second = await checkUnseenLinks(pool, probe, ids, walk, Date.now());

    expect(first).toMatchObject({ checked: UNSEEN_PER_SOURCE + 1, gone: 1 });
    expect(first.goneLinks.map((link) => link.id)).toEqual(['dead']);
    expect(second).toMatchObject({ checked: UNSEEN_PER_SOURCE, gone: 0 });
    expect(new Set(asked).size).toBe(asked.length);
  });
});

describe('пустые доски и карьерные сайты ждут ответа страницы (B985)', () => {
  it('ссылки карьерного сайта проверяются', () => {
    expect(
      linkCheckSourceIds([
        { id: 'src-skelar-consumer', enabled: true },
        { id: 'src-jobicy', enabled: true },
      ]),
    ).toEqual(['src-skelar-consumer']);
  });

  it('страницу без ответа перестают спрашивать, вакансия остаётся открытой', async () => {
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    cleanup.push(() => pool.close());
    pool.replaceSourceSlice(SOURCE, [vacancy('mute', 3)]);
    const unanswered = memoryGoneStore();
    let asked = 0;
    const silent = async () => {
      asked += 1;
      return { status: 503 };
    };
    const start = Date.now();
    const tick = (walk: UnseenLinkWalk, turn: number) =>
      checkUnseenLinks(pool, silent, [SOURCE], walk, start + turn * (UNSEEN_REPROBE_MS + 1));

    for (let turn = 0; turn < UNSEEN_MAX_UNANSWERED + 3; turn += 1) {
      // Новый обход на каждом шаге: счёт не должен жить только в памяти процесса.
      await tick(new UnseenLinkWalk(0, () => 0, memoryGoneStore(), undefined, unanswered), turn);
    }

    expect(asked).toBe(UNSEEN_MAX_UNANSWERED);
    expect(pool.getVacancy('mute')?.status).toBe('active');
  });

  it('после молчания спрашивает раз в семь дней и снимает, когда ответят 404', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    cleanup.push(() => pool.close());
    pool.replaceSourceSlice(SOURCE, [vacancy('mute', 3)]);
    const unanswered = memoryGoneStore();
    let status = 503;
    let asked = 0;
    const probe = async () => {
      asked += 1;
      return { status };
    };
    const start = Date.now();
    const at = (ms: number) =>
      checkUnseenLinks(
        pool,
        probe,
        [SOURCE],
        new UnseenLinkWalk(0, () => 0, memoryGoneStore(), undefined, unanswered),
        ms,
      );
    let last = start;
    for (let turn = 0; turn < UNSEEN_MAX_UNANSWERED; turn += 1) {
      last = start + turn * (UNSEEN_REPROBE_MS + 1);
      await at(last);
    }

    await at(last + 7 * DAY - 1);
    expect(asked).toBe(UNSEEN_MAX_UNANSWERED);
    await at(last + 7 * DAY);
    expect(asked).toBe(UNSEEN_MAX_UNANSWERED + 1);
    await at(last + 8 * DAY);
    expect(asked).toBe(UNSEEN_MAX_UNANSWERED + 1);
    status = 404;
    await at(last + 14 * DAY);
    expect(asked).toBe(UNSEEN_MAX_UNANSWERED + 2);
    expect(pool.getVacancy('mute')).toBeUndefined();
  });
});

describe('карьерный сайт снимают два «нет» с паузой (B985)', () => {
  const CAREER = 'src-skelar-consumer';
  const LIST = { status: 302, location: 'https://boards.example.com/acme/jobs' };

  /** Ответы страницы по очереди; каждый раз срок повторного вопроса уже прошёл. */
  async function askInTurn(answers: readonly { status: number; location?: string }[]) {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    cleanup.push(() => {
      pool.close();
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
    });
    const one = vacancy('dead', 3);
    pool.replaceSourceSlice(CAREER, [
      { ...one, provenance: { ...one.provenance, sourceId: CAREER } },
    ]);
    const walk = new UnseenLinkWalk(0);
    const start = Date.now();
    for (const [turn, answer] of answers.entries()) {
      // Открытая страница — «видели»: следующий вопрос через сутки с лишним.
      const at = start + turn * (DAY + UNSEEN_REPROBE_MS);
      await checkUnseenLinks(pool, async () => answer, [CAREER], walk, at);
    }
    return pool.getVacancy('dead') !== undefined;
  }

  it('один 404 оставляет, два с паузой снимают', async () => {
    expect(UNSEEN_REPROBE_MS).toBeGreaterThan(GONE_AGAIN_AFTER_MS);
    expect(await askInTurn([{ status: 404 }])).toBe(true);
    expect(await askInTurn([{ status: 404 }, { status: 404 }])).toBe(false);
  });

  it('переход на список оставляет, сколько ни спрашивай', async () => {
    expect(await askInTurn([LIST, LIST, LIST])).toBe(true);
  });

  it('открытая страница между двумя «нет» сбрасывает счёт', async () => {
    const [gone, open] = [{ status: 404 }, { status: 200 }];
    expect(await askInTurn([gone, open, gone])).toBe(true);
    expect(await askInTurn([gone, open, gone, gone])).toBe(false);
  });

  it('OPENQAREER_SITE_PAGE_REMOVAL=off останавливает снятие', async () => {
    vi.stubEnv('OPENQAREER_SITE_PAGE_REMOVAL', 'off');
    expect(await askInTurn([{ status: 404 }, { status: 404 }])).toBe(true);
  });
});

describe('B985: журнал называет, сколько обход карьерных сайтов снял и оставил', () => {
  it('считает только ссылки карьерных сайтов', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    cleanup.push(() => pool.close());
    const CAREER = 'src-skelar-consumer';
    const onSite = (id: string): UnifiedVacancy => {
      const one = vacancy(id, 3);
      return { ...one, provenance: { ...one.provenance, sourceId: CAREER } };
    };
    pool.replaceSourceSlice(CAREER, [onSite('dead'), onSite('alive')]);
    pool.replaceSourceSlice(SOURCE, [vacancy('board', 3)]);
    const probe = async (url: string) => ({ status: url.endsWith('/dead') ? 404 : 200 });

    const walk = new UnseenLinkWalk(0);
    await checkUnseenLinks(pool, probe, [CAREER, SOURCE], walk, Date.now());
    const later = Date.now() + UNSEEN_REPROBE_MS + 1;
    await checkUnseenLinks(pool, probe, [CAREER], walk, later);

    const lines = info.mock.calls.map(([line]) => JSON.parse(String(line)));
    expect(lines.filter((line) => line.event === 'page_removal_tally')).toEqual([
      { event: 'page_removal_tally', path: 'career_site', removed: 0, kept: 2 },
      // Открытую в те же сутки снова не спрашивают.
      { event: 'page_removal_tally', path: 'career_site', removed: 1, kept: 0 },
    ]);
    info.mockRestore();
  });
});
