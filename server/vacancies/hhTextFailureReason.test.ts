import { describe, expect, it, vi } from 'vitest';
import { HhCatalogTextBackfill, type HhCatalogTextEngine } from './hhCatalogText';
import { HhVacancyDescriptionLoader } from './hhVacancyDescription';

/** B929: 155 из 255 неудач такта дочитывания не имели в журнале ни причины, ни карточки. */
describe('B929 — неудача дочитывания называет причину и карточку', () => {
  it('такт перечисляет неудачные карточки с причиной', async () => {
    const engine: HhCatalogTextEngine = {
      hhTextReady: () => true,
      loadHhTextCandidates: () => ({ ids: ['src-hh-search:1', 'src-hh-search:2'] }),
      loadVacancyDescription: async (id) =>
        id.endsWith(':1')
          ? { unavailable: true, status: 'failed', reason: 'http_404' }
          : { unavailable: false, status: 'loaded' },
    };

    const report = await new HhCatalogTextBackfill({ engine, perTick: 2 }).step();

    expect(report.failures).toEqual([{ id: 'src-hh-search:1', reason: 'http_404' }]);
  });

  it.each([
    [{ status: 410, body: '' }, 'http_410'],
    [{ status: 500, body: '' }, 'http_500'],
    [{ status: 200, body: '<html></html>' }, 'page_without_text'],
  ])('загрузчик помнит, чем ответила страница', async (response, reason) => {
    const url = 'https://hh.ru/vacancy/1';
    const loader = new HhVacancyDescriptionLoader({
      transport: vi.fn().mockResolvedValue(response),
      sleep: () => Promise.resolve(),
    });

    const result = await loader.load(url);

    expect(result).toBeUndefined();
    expect(loader.failureOf(url)).toBe(reason);
  });

  it('обрыв сети называется отдельно', async () => {
    const url = 'https://hh.ru/vacancy/1';
    const loader = new HhVacancyDescriptionLoader({
      transport: vi.fn().mockRejectedValue(new Error('timeout')),
      sleep: () => Promise.resolve(),
    });

    await loader.load(url);

    expect(loader.failureOf(url)).toBe('network');
  });
});
