import { readFileSync, renameSync, writeFileSync } from 'node:fs';

/** Вакансии, чья карточка один раз ответила «нет»: второй такой ответ снимает (B886). */
export interface GoneStore {
  has(id: string): boolean;
  add(id: string): void;
  delete(id: string): void;
}

export const memoryGoneStore = (): GoneStore => new Set<string>();

/** Файл рядом с базой: выкатки перезапускают процесс чаще, чем наступает второй вопрос. */
export function fileGoneStore(path: string): GoneStore {
  const read = (): Set<string> => {
    try {
      return new Set(JSON.parse(readFileSync(path, 'utf8')) as string[]);
    } catch {
      return new Set();
    }
  };
  const ids = read();
  const save = (): void => {
    try {
      writeFileSync(`${path}.tmp`, JSON.stringify([...ids]));
      renameSync(`${path}.tmp`, path);
    } catch (error) {
      console.warn(JSON.stringify({ event: 'platform_gone_unsaved', error: String(error) }));
    }
  };
  return {
    has: (id) => ids.has(id),
    add: (id) => void (ids.add(id), save()),
    delete: (id) => void (ids.delete(id) && save()),
  };
}

let current = memoryGoneStore();

export function useGoneFile(databasePath: string): void {
  if (databasePath !== ':memory:') current = fileGoneStore(`${databasePath}.platform-gone.json`);
}

/** Общее хранилище процесса: файл подключается позже, чем создаётся обход. */
export const sharedGoneStore: GoneStore = {
  has: (id) => current.has(id),
  add: (id) => current.add(id),
  delete: (id) => current.delete(id),
};
