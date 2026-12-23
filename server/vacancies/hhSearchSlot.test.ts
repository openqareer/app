import { describe, expect, it } from 'vitest';
import { MultiSourceVacancyEngine, SYNC_BATCH_LIMIT } from './multiSourceVacancyEngine';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

/**
 * B929: выдача hh.ru стояла в общей очереди по давности вместе с тысячами площадок того же
 * яруса. На проде 23.12 перед ней было 1 836 (из них 1 755 каналов компаний LinkedIn), и она
 * читалась раз в полсуток вместо раза в двадцать минут: приток hh упал с 10 000 до 1 600.
 */
function source(id: string, type: VacancySourceConfig['type']): VacancySourceConfig {
  return {
    id,
    name: id,
    type,
    enabled: true,
    targetUrl: `https://${id}.example/jobs`,
    refreshIntervalMinutes: 20,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  };
}

describe('B929 — выдача hh не ждёт общей очереди', () => {
  it('идёт в первом же такте, когда перед ней больше площадок, чем мест', async () => {
    const waiting = Array.from({ length: 40 }, (_, i) => source(`li-${i}`, 'career_site'));
    const synced: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: [...waiting, source('src-hh-search', 'hh_search')],
      fetcher: async (s) => {
        synced.push(s.id);
        return [];
      },
    });

    await engine.syncDue();

    expect(synced).toContain('src-hh-search');
    expect(synced).toHaveLength(SYNC_BATCH_LIMIT);
  });
});
