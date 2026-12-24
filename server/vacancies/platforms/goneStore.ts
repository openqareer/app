import { readFileSync, renameSync, writeFileSync } from 'node:fs';

/** Когда карточка вакансии первый раз ответила «нет» (B886). */
export interface GoneStore {
  get(id: string): number | undefined;
  set(id: string, atMs: number): void;
  delete(id: string): void;
}

export const memoryGoneStore = (): GoneStore => {
  const map = new Map<string, number>();
  return {
    get: (id) => map.get(id),
    set: (id, atMs) => void map.set(id, atMs),
    delete: (id) => void map.delete(id),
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
  const save = (): void => {
    try {
      writeFileSync(`${path}.tmp`, JSON.stringify(Object.fromEntries(map)));
      renameSync(`${path}.tmp`, path);
    } catch (error) {
      console.warn(JSON.stringify({ event: 'platform_gone_unsaved', error: String(error) }));
    }
  };
  return {
    get: (id) => map.get(id),
    set: (id, atMs) => void (map.set(id, atMs), save()),
    delete: (id) => void (map.delete(id) && save()),
  };
}

let current = memoryGoneStore();

export function useGoneFile(databasePath: string): void {
  if (databasePath !== ':memory:') current = fileGoneStore(`${databasePath}.platform-gone.json`);
}

/** Общее хранилище процесса: файл подключается позже, чем создаётся обход. */
export const sharedGoneStore: GoneStore = {
  get: (id) => current.get(id),
  set: (id, atMs) => current.set(id, atMs),
  delete: (id) => current.delete(id),
};
