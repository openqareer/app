import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import type { FreshState } from './freshWindow';

/** Часть из `total` записей разрезана, когда в стеке было `depth` частей и прочитано `seen`. */
export interface SplitCheck {
  readonly part: unknown;
  readonly depth: number;
  readonly total: number;
  readonly seen: number;
}

/** Где остановился обход площадки. Переживает выкатку: полный обход длится дольше, чем процесс. */
export interface PlatformCursor<P = unknown> {
  readonly stack: readonly P[];
  readonly page: number;
  readonly cycleStartedAt: string;
  /** Разрезанные части, чей счётчик ещё не сверен с суммой половин (вложенные — в конце). */
  readonly splits?: readonly SplitCheck[];
  /** Почему обход неполный (первая причина): по неполному ничего не снимается. */
  readonly reason?: string;
  /** Начало прошлого полного и чистого обхода: записи, не виденные с него, сняты. */
  readonly previousCycleStartedAt?: string;
  readonly dirty: boolean;
  /** Строк получено за обход и за прошлый чистый обход. */
  readonly seen?: number;
  readonly baseline?: number;
  /** Строк получено в текущей части и сколько их там по счёту площадки. */
  readonly read?: number;
  readonly total?: number;
  readonly failures: number;
  /** Свежее: прочитанное время изменения и недочитанные окна. */
  readonly fresh?: FreshState;
  /** Когда место записано: брошенный надолго обход начинается заново. */
  readonly savedAt?: number;
}

export interface CursorStore {
  load(sourceId: string): PlatformCursor | undefined;
  save(sourceId: string, cursor: PlatformCursor): void;
}

export function memoryCursorStore(): CursorStore {
  const map = new Map<string, PlatformCursor>();
  return {
    load: (id) => map.get(id),
    save: (id, cursor) => void map.set(id, cursor),
  };
}

/** Один JSON-файл рядом с базой. Битый или отсутствующий файл значит «начать обход заново». */
export function fileCursorStore(path: string): CursorStore {
  const readAll = (): Record<string, PlatformCursor> => {
    try {
      return JSON.parse(readFileSync(path, 'utf8')) as Record<string, PlatformCursor>;
    } catch {
      return {};
    }
  };
  return {
    load: (id) => readAll()[id],
    save(id, cursor) {
      try {
        const next = `${path}.tmp`;
        writeFileSync(next, JSON.stringify({ ...readAll(), [id]: cursor }));
        renameSync(next, path);
      } catch (error) {
        // Без записи обход пойдёт с начала: хуже по времени, данные не теряются.
        console.warn(
          JSON.stringify({ event: 'platform_cursor_unsaved', id, error: String(error) }),
        );
      }
    },
  };
}
