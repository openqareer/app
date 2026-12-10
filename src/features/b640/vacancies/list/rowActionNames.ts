import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';

/** Макет v2: у кнопок строки в имени вакансия, чтобы читалка различала одинаковые кнопки. */
export function rowTitle(cluster: MatchedVacancyItem['cluster']): string {
  const company = cluster.canonicalCompany?.trim();
  return company ? `${cluster.canonicalTitle}, ${company}` : cluster.canonicalTitle;
}

export function saveLabel(saved: boolean, cluster: MatchedVacancyItem['cluster']): string {
  return `${saved ? 'Сохранено' : 'Сохранить'}: ${rowTitle(cluster)}`;
}

export function moreLabel(cluster: MatchedVacancyItem['cluster']): string {
  return `Ещё: не подходит, скрыть, поделиться. ${rowTitle(cluster)}`;
}
