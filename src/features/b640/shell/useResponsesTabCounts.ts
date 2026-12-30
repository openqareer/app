import { useEffect, useState } from 'react';
import { listApplicationsPage } from '../../applications/applicationsApi';
import { isDeadDrop } from '../../../../shared/autoApplyDrop';
import { getResponseSummary } from '../responses/data/responseSummaryApi';
import { getB640Offers } from '../offers/data/offersApi';

/** Числа у вкладок по коду узла: «Отклики» и «Офферы». */
export type TabCounts = Readonly<Partial<Record<string, number>>>;

const NONE: TabCounts = {};

/**
 * 390 (макеты B821): «Отклики 14 · Интервью · Офферы 1» над «Интервью» и «Офферами».
 * Число — дополнение к подписи: сбой чтения оставляет вкладку без него.
 */
export function useResponsesTabCounts(enabled: boolean): TabCounts {
  const [counts, setCounts] = useState<TabCounts>(NONE);
  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    const add = (code: string, count: number) => {
      if (!controller.signal.aborted) setCounts((current) => ({ ...current, [code]: count }));
    };
    // Снятые автоотклики стоят только в «Архиве» (B997), в числе раздела их нет.
    const shelved = getResponseSummary(controller.signal).then(
      ({ autoApplyDrops = [] }) => autoApplyDrops.filter(({ reason }) => isDeadDrop(reason)).length,
      () => 0,
    );
    Promise.all([listApplicationsPage({ limit: 1, offset: 0 }, controller.signal), shelved]).then(
      ([page, hidden]) => add('o01', page.meta.total - hidden),
      () => undefined,
    );
    getB640Offers(controller.signal).then(
      (views) => add('o06', views.length),
      () => undefined,
    );
    return () => controller.abort();
  }, [enabled]);
  return enabled ? counts : NONE;
}

export function withTabCounts<T extends { readonly code: string }>(
  tabs: readonly T[],
  counts: TabCounts,
): (T & { readonly count?: number })[] {
  return tabs.map((tab) => (counts[tab.code] ? { ...tab, count: counts[tab.code] } : tab));
}
