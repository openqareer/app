import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createLinkedinGuestBudget } from './linkedinGuestBudget';
import { createLinkedinLivenessProbe } from './linkedinGuestLiveness';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const SOURCE = 'src-company-li-acme';
const URL_ = 'https://www.linkedin.com/jobs/view/4488623300';
const CARD = '<section class="top-card-layout"><h2>Head of IT</h2></section>';
const CLOSED = `${CARD}<figcaption class="closed-job__flavor--closed">closed</figcaption>`;

const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((done) => done()));

const posting: UnifiedVacancy = {
  id: 'li-1',
  fingerprint: 'fp-li-1',
  title: 'Head of IT',
  company: 'Acme',
  description: 'Executive search.',
  requiredSkills: [],
  url: URL_,
  provenance: {
    sourceType: 'json_api',
    sourceId: SOURCE,
    sourceUrl: URL_,
    observedAt: new Date().toISOString(),
  },
  publishedAt: new Date().toISOString(),
  status: 'active',
};

/** Открывают карточку в верхе подборки: ответ гостевой страницы — `status` и `body`. */
async function checkedPosting(status: number, body: string) {
  const directory = mkdtempSync(join(tmpdir(), 'li-closure-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanup.push(() => {
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const fetcher = vi.fn(async () => new Response(body, { status }));
  const engine = new MultiSourceVacancyEngine({
    sources: [
      {
        id: SOURCE,
        name: 'Acme',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://www.linkedin.com/company/acme',
        refreshIntervalMinutes: 60,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    pool,
    fetcher: async () => [posting],
    linkedinProbe: createLinkedinLivenessProbe(
      createLinkedinGuestBudget({ baseGapMs: 0 }),
      fetcher as unknown as typeof fetch,
    ),
  });
  await engine.syncSource(SOURCE);
  engine.requestSelectionLiveness([posting.id]);
  await engine.runSelectionLivenessStep(() => false);
  return { asked: fetcher.mock.calls.length, closed: engine.closedSelection().has(posting.id) };
}

describe('B911: вакансию компании из LinkedIn снимает только явное закрытие', () => {
  it('знак «закрыта» на гостевой странице снимает', async () => {
    expect(await checkedPosting(200, CLOSED)).toEqual({ asked: 1, closed: true });
  });

  it.each([
    ['429', 429, ''],
    ['вход вместо страницы', 200, '<html>Sign in</html>'],
    ['пустой ответ', 200, ''],
  ])('%s не снимает', async (_name, status, body) => {
    expect(await checkedPosting(status, body)).toEqual({ asked: 1, closed: false });
  });
});
