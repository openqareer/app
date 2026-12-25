/**
 * B959: обычное сведение убирает карточку с тем же текстом, и её адрес отвечал «вакансия снята».
 * Здесь адрес поглощённой и переходы на неё переводятся на оставшуюся, в транзакции самого слияния.
 * Сведение сливает и по одному тексту, поэтому переход пишется, только если обе показывают одно
 * объявление: переход на другую вакансию хуже ответа «снята».
 */
import type { DatabaseSync } from 'node:sqlite';
import { vacancyKey } from '../../../shared/vacancyCatalogRoutes';
import { publicCatalogEntrySql } from '../catalogTextHidden';
import { isSameAd } from './sameAd';

export type AbsorbRedirectMode = 'off' | 'count' | 'on' | 'back';

/** `OPENQAREER_ABSORB_REDIRECTS`: `count` только считает, `on` пишет переходы, `back` возвращает по журналу. */
export function absorbRedirectMode(value: string | undefined): AbsorbRedirectMode {
  return value === 'count' || value === 'on' || value === 'back' ? value : 'off';
}

export interface AbsorbTally {
  readonly absorbed: number;
  /** Прежние переходы, что вели на поглощённую. */
  readonly moved: number;
  readonly written: number;
  /** Общий только текст: и адрес, и прежние переходы оставлены как были. */
  readonly otherAd: number;
  /** Страница оставшейся закрыта: вести некуда. */
  readonly keptClosed: number;
  /** Под ключом адреса уже стоит другой переход. */
  readonly addressTaken: number;
}

export interface AbsorbRedirectOptions {
  readonly mode: AbsorbRedirectMode;
  readonly onAbsorb?: (tally: AbsorbTally) => void;
}

/** По этой отметке карточка, вернувшаяся после поглощения, узнаёт и снимает свой переход. */
export const absorbStepOf = (goneId: string): string => `absorb-${goneId}`;

/** Откат возвращает страницу карточки мимо `writeCatalogEntry`: её переход снимается здесь. */
export function dropAbsorbRedirect(db: DatabaseSync, clusterId: string): void {
  db.prepare('DELETE FROM vacancy_catalog_redirects WHERE old_key = ? AND step_id = ?').run(
    vacancyKey(clusterId),
    absorbStepOf(clusterId),
  );
}

export const JOURNAL_TABLE = `
CREATE TABLE IF NOT EXISTS absorb_redirect_journal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reason TEXT NOT NULL CHECK (reason IN ('moved', 'written', 'repaired')),
  old_key TEXT NOT NULL,
  before_json TEXT,
  new_cluster_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS absorb_redirect_journal_old_key ON absorb_redirect_journal(old_key);
`;

export type RedirectRow = Readonly<Record<string, string | number>> & {
  readonly old_key: string;
  readonly new_cluster_id: string;
  readonly step_id: string;
};
type Page = { readonly entry_key: string; readonly path: string };

export function prepareRedirectMoves(db: DatabaseSync, now: number) {
  db.exec(JOURNAL_TABLE);
  const move = db.prepare(
    'UPDATE vacancy_catalog_redirects SET new_cluster_id = ?, new_key = ? WHERE old_key = ?',
  );
  const note = db.prepare(
    `INSERT INTO absorb_redirect_journal (reason, old_key, before_json, new_cluster_id, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const insert = db.prepare(
    `INSERT INTO vacancy_catalog_redirects
       (old_key, old_path, new_cluster_id, new_key, step_id, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
  );
  return {
    move(reason: 'moved' | 'repaired', row: RedirectRow, targetId: string): void {
      move.run(targetId, vacancyKey(targetId), row.old_key);
      note.run(reason, row.old_key, JSON.stringify(row), targetId, now);
    },
    write(page: Page, goneId: string, targetId: string): void {
      const step = absorbStepOf(goneId);
      insert.run(page.entry_key, page.path, targetId, vacancyKey(targetId), step, now);
      note.run('written', page.entry_key, null, targetId, now);
    },
  };
}

/** Ссылка вакансии-основателя: карточка зовётся `cluster-<id вакансии>`. */
function founderUrlReader(db: DatabaseSync): (clusterId: string) => string | undefined {
  const read = db.prepare('SELECT url FROM vacancy_pool_index WHERE id = ?');
  return (clusterId) =>
    (read.get(clusterId.replace(/^cluster-/u, '')) as { url: string } | undefined)?.url;
}

export const openPageStatement = (db: DatabaseSync) =>
  db.prepare(
    `SELECT entry_key, path FROM catalog_entries WHERE cluster_id = ? AND ${publicCatalogEntrySql()}`,
  );

export interface AbsorbRedirectWriter {
  /**
   * Пишет оставшуюся через `writeKept` и переводит на неё адреса поглощённых, чьи строки ещё целы.
   * Переставленные переходы идут до записи: иначе свой прежний адрес оставшаяся сочла бы отданным.
   */
  follow(
    goneIds: readonly string[],
    kept: { readonly id: string; readonly primaryUrl: string },
    writeKept: () => void,
  ): void;
  tally(): AbsorbTally;
}

export function prepareAbsorbRedirects(
  db: DatabaseSync,
  mode: 'count' | 'on',
  now = Date.now(),
): AbsorbRedirectWriter {
  const moves = mode === 'on' ? prepareRedirectMoves(db, now) : undefined;
  const pointing = db.prepare('SELECT * FROM vacancy_catalog_redirects WHERE new_cluster_id = ?');
  const taken = db.prepare('SELECT 1 FROM vacancy_catalog_redirects WHERE old_key = ?');
  const openPage = openPageStatement(db);
  const shownUrl = db.prepare('SELECT source_url AS url FROM catalog_entries WHERE cluster_id = ?');
  const founderUrl = founderUrlReader(db);
  const tally = { absorbed: 0, moved: 0, written: 0, otherAd: 0, keptClosed: 0, addressTaken: 0 };
  return {
    follow(goneIds, { id: keptId, primaryUrl }, writeKept) {
      const same = goneIds.filter((goneId) => {
        const shown = (shownUrl.get(goneId) as { url: string } | undefined)?.url;
        return isSameAd(shown, primaryUrl);
      });
      tally.absorbed += goneIds.length;
      tally.otherAd += goneIds.length - same.length;
      for (const goneId of same) {
        // Прежний переход вёл на вакансию-основателя; показанное объявление могло быть другим.
        if (!isSameAd(founderUrl(goneId), primaryUrl)) continue;
        const rows = pointing.all(goneId) as unknown as RedirectRow[];
        for (const row of rows) moves?.move('moved', row, keptId);
        tally.moved += rows.length;
      }
      writeKept();
      const keptOpen = openPage.get(keptId) !== undefined;
      for (const goneId of same) {
        const page = openPage.get(goneId) as Page | undefined;
        if (!page) continue;
        if (!keptOpen) tally.keptClosed += 1;
        else if (taken.get(page.entry_key)) tally.addressTaken += 1;
        else {
          moves?.write(page, goneId, keptId);
          tally.written += 1;
        }
      }
    },
    tally: () => ({ ...tally }),
  };
}
