/** B921: ошибка одной страны редкого расчёта не мешает остальным. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { countryCatalogFrom } from '../salaryMarket/countryCatalog';
import { readWebRefresh, type WebRefreshPart } from './refreshParts';

vi.mock('../salaryMarket/countryCatalog', async (original) => ({
  ...(await original<typeof import('../salaryMarket/countryCatalog')>()),
  countryCatalogFrom: vi.fn(),
}));

describe('редкий расчёт стран', () => {
  it('после ошибки в ES считает FR и называет упавшую страну', async () => {
    vi.mocked(countryCatalogFrom).mockImplementation((_database, code) => {
      if (code === 'ES') throw new Error('busy');
      return { readAt: '2026-12-25T10:00:00.000Z', cities: [] };
    });
    const root = mkdtempSync(join(tmpdir(), 'oq-foreign-'));
    const path = join(root, 'db.sqlite');
    new DatabaseSync(path).close();
    const parts: WebRefreshPart[] = [];
    const input = { path, job: 'foreign-countries', sitemapSeen: null, pauseMs: 0 } as const;
    for await (const part of readWebRefresh(input)) parts.push(part);
    rmSync(root, { recursive: true, force: true });
    expect(parts).toMatchObject([
      { kind: 'country-catalog', code: 'GB' },
      { kind: 'country-failed', code: 'ES', message: 'busy' },
      { kind: 'country-catalog', code: 'FR' },
    ]);
  });
});
