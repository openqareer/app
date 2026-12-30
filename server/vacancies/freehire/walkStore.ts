import { readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';

/** Где остановилось чтение крупной ленты: переживает перезапуск посреди многочасового обхода. */
export interface FeedWalk {
  readonly startedMs: number;
  readonly nextPage: number;
  /** Номера всех объявлений, уже названных площадкой в этом обходе. */
  readonly listed: readonly string[];
  readonly savedMs: number;
  /** Список пройден, дочитываются первые страницы: с этой. */
  readonly headPage?: number;
}

/** Последний доверенный полный обход; `walked: false` — ни одного, срок идёт с первого чтения. */
export interface TrustMark {
  readonly atMs: number;
  readonly walked: boolean;
}

export interface WalkStore {
  trustMark(): TrustMark | undefined;
  noteTrust(mark: TrustMark): void;
  load(): FeedWalk | undefined;
  save(walk: FeedWalk): void;
  clear(): void;
  /** До этого времени обход не начинается: отдых после полного или отказ площадки. */
  restUntil(atMs: number): void;
  restingUntil(): number | undefined;
}

export function memoryWalkStore(): WalkStore {
  let current: FeedWalk | undefined;
  let rest: number | undefined;
  let trust: TrustMark | undefined;
  return {
    load: () => current,
    save: (walk) => void (current = walk),
    clear: () => void (current = undefined),
    restUntil: (atMs) => void (rest = atMs),
    restingUntil: () => rest,
    trustMark: () => trust,
    noteTrust: (mark) => void (trust = mark),
  };
}

function fileTrustMarks(
  path: string,
  warn: (error: unknown) => void,
): Pick<WalkStore, 'trustMark' | 'noteTrust'> {
  return {
    noteTrust(mark) {
      try {
        writeFileSync(path, JSON.stringify(mark));
      } catch (error) {
        warn(error);
      }
    },
    trustMark() {
      try {
        return JSON.parse(readFileSync(path, 'utf8')) as TrustMark;
      } catch {
        // Нет файла или он испорчен — срок начинается заново.
        return undefined;
      }
    },
  };
}

export function fileWalkStore(path: string): WalkStore {
  const warn = (error: unknown): void =>
    console.warn(JSON.stringify({ event: 'feed_walk_unsaved', error: String(error) }));
  return {
    ...fileTrustMarks(`${path}.trusted`, warn),
    restUntil(atMs) {
      try {
        writeFileSync(`${path}.rest`, String(atMs));
      } catch (error) {
        warn(error);
      }
    },
    restingUntil() {
      try {
        return Number(readFileSync(`${path}.rest`, 'utf8')) || undefined;
      } catch {
        return undefined;
      }
    },
    load() {
      try {
        return JSON.parse(readFileSync(path, 'utf8')) as FeedWalk;
      } catch {
        // Нет файла или он испорчен — обход начинается заново.
        return undefined;
      }
    },
    save(walk) {
      try {
        writeFileSync(`${path}.tmp`, JSON.stringify(walk));
        renameSync(`${path}.tmp`, path);
      } catch (error) {
        warn(error);
      }
    },
    clear() {
      try {
        unlinkSync(path);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') warn(error);
      }
    },
  };
}

let current = memoryWalkStore();

export function useWalkFile(databasePath: string): void {
  if (databasePath !== ':memory:') current = fileWalkStore(`${databasePath}.feed-walk.json`);
}

/** Общее хранилище процесса: файл подключается позже, чем создаётся обход. */
export const sharedWalkStore: WalkStore = {
  load: () => current.load(),
  save: (walk) => current.save(walk),
  clear: () => current.clear(),
  restUntil: (atMs) => current.restUntil(atMs),
  restingUntil: () => current.restingUntil(),
  trustMark: () => current.trustMark(),
  noteTrust: (mark) => current.noteTrust(mark),
};
