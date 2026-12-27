import { readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';

/** Где остановилось чтение крупной ленты: переживает перезапуск посреди многочасового обхода. */
export interface FeedWalk {
  readonly startedMs: number;
  readonly nextPage: number;
  /** Номера всех объявлений, уже названных площадкой в этом обходе. */
  readonly listed: readonly string[];
  readonly savedMs: number;
}

export interface WalkStore {
  load(): FeedWalk | undefined;
  save(walk: FeedWalk): void;
  clear(): void;
}

export function memoryWalkStore(): WalkStore {
  let current: FeedWalk | undefined;
  return {
    load: () => current,
    save: (walk) => void (current = walk),
    clear: () => void (current = undefined),
  };
}

export function fileWalkStore(path: string): WalkStore {
  const warn = (error: unknown): void =>
    console.warn(JSON.stringify({ event: 'feed_walk_unsaved', error: String(error) }));
  return {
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
};
