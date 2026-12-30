import { nextTurn } from '../data/chunkedRows';
import type { VacancyLink, VacancyPoolStore } from './vacancyPoolStore';

/** Столько неувиденных проверяется за один шаг: замер в B994. */
export const LIVE_CHECK_CHUNK = 500;

export type MissedLinksPool = Pick<
  VacancyPoolStore,
  'loadSourceLinks' | 'loadSourceLinksAsync' | 'liveAmong'
>;

/**
 * B994: список источника в 70 тыс. строк читался на главном потоке и держал его 7,5 с (прод 27.12).
 * Теперь он читается одним снимком в потоке чтения. Пока шло чтение, вакансию могли снять, поэтому
 * неувиденные проверяются частями с уступкой потока, а затем одним запросом уже по прогретым
 * страницам — после него до `mark` никто вклиниться не может. Добавленных после снимка в нём нет.
 */
export async function withMissedLinks<T>(
  pool: MissedLinksPool,
  sourceId: string,
  seen: ReadonlySet<string>,
  mark: (missed: VacancyLink[]) => T,
  chunk = LIVE_CHECK_CHUNK,
): Promise<T> {
  if (!pool.loadSourceLinksAsync || !pool.liveAmong) return mark(pool.loadSourceLinks(sourceId));
  const links = await pool.loadSourceLinksAsync(sourceId);
  const missed = links.filter((link) => !seen.has(link.id));
  const ids = missed.map((link) => link.id);
  for (let from = 0; from < ids.length; from += chunk) {
    pool.liveAmong(sourceId, ids.slice(from, from + chunk));
    await nextTurn();
  }
  const live = pool.liveAmong(sourceId, ids);
  return mark(missed.filter((link) => live.has(link.id)));
}
