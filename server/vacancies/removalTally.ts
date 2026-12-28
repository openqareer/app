/**
 * B985: по строке на проверку — сколько карточек новый путь снятия снял и сколько оставил.
 * Пути: пустая доска, надпись «закрыто» на странице, обход карьерного сайта.
 */
export interface RemovalTally {
  readonly path: 'empty_board' | 'closed_text' | 'career_site';
  readonly removed: number;
  readonly kept: number;
  /** Кем спрошена страница с надписью. */
  readonly via?: 'link_probe' | 'site_page';
  readonly sourceId?: string;
}

export function logRemovalTally(tally: RemovalTally): void {
  if (tally.removed + tally.kept === 0) return;
  console.info(JSON.stringify({ event: 'page_removal_tally', ...tally }));
}
