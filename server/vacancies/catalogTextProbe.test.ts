import { describe, expect, it, vi } from 'vitest';
import { createCatalogTextProbe, FIRST_PAGE_TEXT_RANK } from './catalogTextProbe';
import type { CatalogEntryRow } from './vacancyCatalogProjection';

const entry = (id: string) => ({ clusterId: `cluster-${id}` }) as unknown as CatalogEntryRow;

describe('B891: проба «нет текста» первых страниц', () => {
  it('отдаёт карточки без текста и просит их текст вне общей очереди, не чаще раза в десять минут', () => {
    let clock = 0;
    const requested: string[][] = [];
    const probe = createCatalogTextProbe(
      {
        catalogClustersWithoutText: (ids) => new Set(ids.filter((id) => id.endsWith('b'))),
        requestHhTextPriority: (ids, rank) => {
          requested.push([...ids, String(rank)]);
        },
      },
      () => clock,
    );
    const rows = [entry('a'), entry('b')];
    expect([...probe(rows)]).toEqual(['cluster-b']);
    expect(requested).toEqual([['b', String(FIRST_PAGE_TEXT_RANK)]]);
    probe(rows);
    expect(requested).toHaveLength(1);
    clock = 11 * 60_000;
    probe(rows);
    expect(requested).toHaveLength(2);
  });

  it('сбой записи очереди страницу не ломает', () => {
    const onError = vi.fn();
    const probe = createCatalogTextProbe(
      {
        catalogClustersWithoutText: () => new Set(['cluster-x']),
        requestHhTextPriority: () => {
          throw new Error('database is locked');
        },
      },
      () => 0,
      onError,
    );
    expect([...probe([entry('x')])]).toEqual(['cluster-x']);
    expect(onError).toHaveBeenCalledOnce();
  });
});
