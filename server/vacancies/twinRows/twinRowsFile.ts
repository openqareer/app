/**
 * B973: копия убранных строк лежит отдельным файлом рядом с базой, а не в ней: место внутри базы
 * освобождается сразу, а файл потом удаляется целиком. Пачка записана на диск раньше, чем строки
 * уйдут из базы; лишняя пачка после обрыва безвредна, возврат пропускает строки, которые на месте.
 */
import { existsSync, statSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { constants, zstdCompressSync, zstdDecompressSync } from 'node:zlib';
import type { CardChange } from './twinRowsCard';
import type { VacancyCopy } from './twinRowsData';

/** Сколько место возврата занимает целиком: 526 тыс. строк по 0,92 КБ (замер 25.12). */
export const RETURN_FILE_MB = 512;
const KEEP_MS = 14 * 24 * 60 * 60_000;
const LEVEL = 9;
const BYTES_PER_MB = 1024 * 1024;

export interface TwinPackCard {
  readonly change: CardChange;
  readonly rows: readonly VacancyCopy[];
}

export interface TwinPack {
  readonly id: number;
  readonly cards: readonly TwinPackCard[];
}

export interface TwinRowsFile {
  add(node: string, cards: readonly TwinPackCard[], now: number): number;
  /** В пачке остаются только карточки, которые и правда изменены. */
  replace(id: number, cards: readonly TwinPackCard[]): void;
  last(): TwinPack | undefined;
  drop(id: number): void;
  left(): number;
  /** Пачки старше двух недель; возвращает, сколько удалено. */
  forgetOld(now: number): number;
  close(): void;
}

export const twinRowsPath = (databasePath: string): string => `${databasePath}.twin-rows`;

const packed = (cards: readonly TwinPackCard[]): Uint8Array =>
  zstdCompressSync(JSON.stringify(cards), {
    params: { [constants.ZSTD_c_compressionLevel]: LEVEL },
  });

export function openTwinRowsFile(path: string): TwinRowsFile {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA auto_vacuum = FULL; PRAGMA journal_mode = DELETE; PRAGMA synchronous = EXTRA;
    CREATE TABLE IF NOT EXISTS pack (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      node TEXT NOT NULL,
      created_ms INTEGER NOT NULL,
      cards BLOB NOT NULL
    ) STRICT;`);
  return {
    add(node, cards, now) {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO pack (node, created_ms, cards) VALUES (?, ?, ?)')
        .run(node, now, packed(cards));
      return Number(lastInsertRowid);
    },
    replace: (id, cards) =>
      void db.prepare('UPDATE pack SET cards = ? WHERE id = ?').run(packed(cards), id),
    last() {
      const row = db.prepare('SELECT id, cards FROM pack ORDER BY id DESC LIMIT 1').get() as
        { id: number; cards: Uint8Array } | undefined;
      return (
        row && {
          id: row.id,
          cards: JSON.parse(zstdDecompressSync(row.cards).toString()) as TwinPackCard[],
        }
      );
    },
    drop: (id) => void db.prepare('DELETE FROM pack WHERE id = ?').run(id),
    left: () => (db.prepare('SELECT count(*) AS n FROM pack').get() as { n: number }).n,
    forgetOld: (now) =>
      Number(db.prepare('DELETE FROM pack WHERE created_ms < ?').run(now - KEEP_MS).changes),
    close: () => db.close(),
  };
}

/** Сколько места файл ещё займёт: до старта вычитается всё, дальше остаток. */
export function returnFileStillNeedsMb(path: string): number {
  const usedMb = existsSync(path) ? statSync(path).size / BYTES_PER_MB : 0;
  return Math.max(0, RETURN_FILE_MB - usedMb);
}
