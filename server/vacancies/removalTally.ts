/**
 * B985: по строке на проверку — сколько карточек новый путь снятия снял и сколько оставил.
 * Пути: пустая доска, доска с ответом 404, надпись «закрыто» на странице, обход карьерного сайта.
 */
export interface RemovalTally {
  readonly path: 'empty_board' | 'closed_board' | 'closed_text' | 'career_site';
  readonly removed: number;
  readonly kept: number;
  /** Кем спрошена страница с надписью. */
  readonly via?: 'link_probe' | 'site_page';
  readonly sourceId?: string;
}

let absentDay = 0;
let absentSeen = new Set<string>();

/**
 * B985: площадка с надписью «закрыто» ответила 200 без неё — отдельной строкой, чтобы смена их
 * разметки была видна по площадкам. Карточка пишется раз в сутки (память процесса).
 */
export function noteClosedTextAbsent(platform: string, url: string, nowMs = Date.now()): void {
  const day = Math.floor(nowMs / 86_400_000);
  if (day !== absentDay) [absentDay, absentSeen] = [day, new Set()];
  if (absentSeen.has(url)) return;
  absentSeen.add(url);
  console.info(JSON.stringify({ event: 'closed_text_absent', platform, url }));
}

export function logRemovalTally(tally: RemovalTally): void {
  if (tally.removed + tally.kept === 0) return;
  console.info(JSON.stringify({ event: 'page_removal_tally', ...tally }));
}
