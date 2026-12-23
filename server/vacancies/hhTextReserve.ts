/**
 * B901: запас hh-строк без текста. Раньше такт спрашивал у обхода ровно свою порцию в момент
 * загрузки, а если путь ролей давал хоть одну строку, общий обход не добирал: на проде 43 такта
 * из 54 просили по одной вакансии при темпе три. Теперь обход наполняет запас заранее.
 *
 * Позиция на диске не обгоняет невыданные строки: после перезапуска их страницу прочтут снова
 * (отметки делают это дёшево).
 */

/** Столько строк запас старается держать наготове. */
export const HH_TEXT_RESERVE = 60;

export interface HhTextReserveSource {
  loadHhTextCandidates(
    cursor: string | undefined,
    limit: number,
  ): { ids: string[]; cursor?: string };
  loadSavedCursor?(): string | undefined;
  saveCursor?(cursor: string | undefined): void;
}

export interface ReservedRow {
  readonly id: string;
  /** Позиция обхода перед страницей, из которой взята строка. */
  readonly before: string | undefined;
}

export class HhTextReserve {
  private rows: readonly ReservedRow[] = [];
  private cursor: string | undefined;
  private cursorRead = false;
  private saved: string | undefined;

  constructor(
    private readonly source: HhTextReserveSource,
    private readonly refillAllowed: () => boolean = () => true,
  ) {}

  get size(): number {
    return this.rows.length;
  }

  take(count: number, skip: (id: string) => boolean): ReservedRow[] {
    const ready = this.rows.filter((row) => !skip(row.id));
    this.rows = ready.slice(count);
    return ready.slice(0, count);
  }

  /** Строки, которых не успели запросить (пауза или отказ площадки). */
  putBack(rows: readonly ReservedRow[]): void {
    this.rows = [...rows, ...this.rows];
  }

  /** Один вызов обхода; `false` — запас полон или цикл занят. */
  refill(): boolean {
    if (this.rows.length >= HH_TEXT_RESERVE || !this.refillAllowed()) return false;
    this.readCursor();
    const before = this.cursor;
    const page = this.source.loadHhTextCandidates(before, HH_TEXT_RESERVE - this.rows.length);
    const known = new Set(this.rows.map((row) => row.id));
    const fresh = page.ids.filter((id) => !known.has(id)).map((id) => ({ id, before }));
    this.rows = [...this.rows, ...fresh];
    this.cursor = page.cursor;
    return true;
  }

  persist(): void {
    if (!this.cursorRead) return;
    const head = this.rows[0];
    const position = head ? head.before : this.cursor;
    if (position === this.saved) return;
    this.saved = position;
    this.source.saveCursor?.(position);
  }

  private readCursor(): void {
    // 02.11: the worker restarts ~22 times a day; each start walked from the newest row again.
    if (this.cursorRead) return;
    this.cursor = this.source.loadSavedCursor?.();
    this.saved = this.cursor;
    this.cursorRead = true;
  }
}
