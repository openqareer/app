import type { VacancyCluster } from '../domain/unifiedVacancy';

/** B996: одна вакансия столько записей почти не держит; дальше карточку смотрит человек. */
export const CARD_GROWTH_SIGNALS: readonly number[] = [50, 200];

/** Сигнал в журнал, когда карточка этой записью перешла рубеж; повторно на том же рубеже молчит. */
export function reportCardGrowth(before: number, cluster: VacancyCluster): void {
  const records = cluster.sources.length;
  const passed = CARD_GROWTH_SIGNALS.filter((mark) => before < mark && records >= mark).at(-1);
  if (passed === undefined) return;
  console.warn(
    JSON.stringify({
      event: 'card_records_grown',
      clusterId: cluster.id,
      mark: passed,
      before,
      records,
      boards: new Set(cluster.sources.map((source) => source.sourceId)).size,
    }),
  );
}
