import { describe, expect, it } from 'vitest';
import { createPageTextProbe } from './catalogTextProbe';
import type { CatalogEntryRow } from './vacancyCatalogProjection';

const entry = (id: string) => ({ clusterId: `cluster-${id}` }) as unknown as CatalogEntryRow;

describe('B891: проба «нет текста» первых страниц', () => {
  it('берёт готовую отметку по id кластеров и больше ничего не просит', () => {
    const asked: string[][] = [];
    const probe = createPageTextProbe({
      catalogClustersWithoutText: (ids) => {
        asked.push([...ids]);
        return new Set(ids.filter((id) => id.endsWith('b')));
      },
    });
    expect([...probe([entry('a'), entry('b')])]).toEqual(['cluster-b']);
    expect(asked).toEqual([['cluster-a', 'cluster-b']]);
  });
});
