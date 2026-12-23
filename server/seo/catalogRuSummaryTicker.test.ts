import { describe, expect, it, vi } from 'vitest';
import { catalogRuSummaryTicker } from './catalogRuSummarySchedule';

describe('такт сводок каталога (B901)', () => {
  it('пауза пишется в журнал без подсчёта готовых сводок: count(*) занимал цикл до 11 с', async () => {
    const countReady = vi.fn(() => 1);
    const info = vi.fn();
    const tick = catalogRuSummaryTicker(
      { step: async () => ({ skipped: 'paused' }) } as never,
      { countReady } as never,
      { info, error: vi.fn() } as never,
    );

    await tick();

    expect(countReady).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalledWith({ skipped: 'paused' }, 'catalog-ru-summary-paused');
  });
});
