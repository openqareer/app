import { readFileSync, renameSync, writeFileSync } from 'node:fs';

/** Когда карточка вакансии первый раз ответила «нет» (B886). */
export interface GoneStore {
  get(id: string): number | undefined;
  set(id: string, atMs: number): void;
  delete(id: string): void;
  /** Записать накопленное: один раз за такт проверок, а не на каждую карточку. */
  flush(): void;
}

export const memoryGoneStore = (): GoneStore => {
  const map = new Map<string, number>();
  return {
    get: (id) => map.get(id),
    set: (id, atMs) => void map.set(id, atMs),
    delete: (id) => void map.delete(id),
    flush: () => {},
  };
};

/** Файл рядом с базой: выкатки перезапускают процесс чаще, чем наступает второй вопрос. */
export function fileGoneStore(path: string): GoneStore {
  const read = (): Map<string, number> => {
    try {
      return new Map(Object.entries(JSON.parse(readFileSync(path, 'utf8')) as object));
    } catch {
      return new Map();
    }
  };
  const map = read();
  let dirty = false;
  const flush = (): void => {
    if (!dirty) return;
    try {
      writeFileSync(`${path}.tmp`, JSON.stringify(Object.fromEntries(map)));
      renameSync(`${path}.tmp`, path);
      dirty = false;
    } catch (error) {
      console.warn(JSON.stringify({ event: 'platform_gone_unsaved', error: String(error) }));
    }
  };
  return {
    get: (id) => map.get(id),
    set: (id, atMs) => {
      map.set(id, atMs);
      dirty = true;
    },
    delete: (id) => {
      if (map.delete(id)) dirty = true;
    },
    flush,
  };
}

let current = memoryGoneStore();
let unanswered = memoryGoneStore();
let emptyBoard = memoryGoneStore();

export function useGoneFile(databasePath: string): void {
  if (databasePath === ':memory:') return;
  current = fileGoneStore(`${databasePath}.platform-gone.json`);
  unanswered = fileGoneStore(`${databasePath}.link-unanswered.json`);
  emptyBoard = fileGoneStore(`${databasePath}.empty-board.json`);
}

/** Общее хранилище процесса: файл подключается позже, чем создаётся обход. */
const shared = (store: () => GoneStore): GoneStore => ({
  get: (id) => store().get(id),
  set: (id, value) => store().set(id, value),
  delete: (id) => store().delete(id),
  flush: () => store().flush(),
});

export const sharedGoneStore = shared(() => current);
/** B985: тот же файл-словарь, но значение — сколько раз страница вакансии не ответила. */
export const sharedUnansweredStore = shared(() => unanswered);
/** B985: счётчики пределов пути пустых досок. */
export const sharedEmptyBoardStore = shared(() => emptyBoard);
