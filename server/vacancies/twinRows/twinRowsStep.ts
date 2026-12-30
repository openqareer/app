import type { DatabaseSync } from 'node:sqlite';
import { storedCard, applyRewrite, returnCard, rewriteWithout } from './twinRowsCard';
import type { CardRefusal, CardRewrite } from './twinRowsCard';
import { vacancyRestore, vacancyRows, type VacancyCopy, type VacancyRows } from './twinRowsData';
import type { TwinPackCard, TwinRowsFile } from './twinRowsFile';
import { groupedBy, judgeTwins, type TwinBoard, type TwinGroup } from './twinRowsPlan';

/** Дольше запись базу держать не должна. Замер с запасом: в него входит и сброс WAL после фиксации. */
export const LOCK_LIMIT_MS = 100;
/** Позже новая карточка не начинается, а начатая дописывается: репетиция 30.12 — до 43 мс всего. */
export const WRITE_BUDGET_MS = 15;

interface CardWork {
  readonly cardId: string;
  readonly groups: readonly TwinGroup[];
  readonly rewrite: CardRewrite;
  readonly rows: readonly VacancyCopy[];
}

export interface RemovalResult {
  readonly removed: number;
  readonly cards: number;
  /** Карточки, которые уборка изменила бы не только в источниках. */
  readonly refused: Readonly<Record<CardRefusal, number>>;
  /** Изменились между чтением и записью: остаются до следующего прохода. */
  readonly changed: number;
  /** Не успели за `WRITE_BUDGET_MS`. */
  readonly left: readonly TwinGroup[];
  readonly lockMs: number;
}

export class TwinRowsMismatch extends Error {
  constructor(cardId: string, what: string) {
    super(`twin rows: ${what} of ${cardId} is not what was planned`);
    this.name = 'TwinRowsMismatch';
  }
}

const extrasOf = (groups: readonly TwinGroup[]): string[] => groups.flatMap(({ extras }) => extras);

function copyRows(rows: VacancyRows, groups: readonly TwinGroup[]): VacancyCopy[] {
  return groups.flatMap(({ keeper, extras }) => extras.map((id) => rows.copy(id, keeper.id)));
}

const sameGroups = (a: readonly TwinGroup[], b: readonly TwinGroup[]): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** После записи карточка та, что задумана, и держит оставшиеся строки. */
function verify(db: DatabaseSync, { cardId, rewrite, groups }: CardWork): void {
  if (storedCard(db, cardId)?.json !== rewrite.json) throw new TwinRowsMismatch(cardId, 'card');
  const held = db.prepare(
    `SELECT 1 FROM vacancy_cluster_keys k JOIN vacancy_pool p ON p.id = k.key
      WHERE k.kind = 'member' AND k.key = ? AND k.cluster_id = ? AND p.expired_at IS NULL`,
  );
  for (const { keeper } of groups)
    if (!held.get(keeper.id, cardId)) throw new TwinRowsMismatch(cardId, 'keeper');
}

export interface RemovalInput {
  readonly db: DatabaseSync;
  readonly file: TwinRowsFile;
  readonly node: string;
  readonly boards: readonly TwinBoard[];
  readonly groups: readonly TwinGroup[];
  readonly now: number;
  readonly budgetMs?: number;
}

function workOf(rows: VacancyRows, { db, groups }: RemovalInput) {
  const refused = { sources: 0, address: 0, rebuild: 0 };
  const work: CardWork[] = [];
  for (const [cardId, own] of groupedBy(groups, (group) => group.cardId)) {
    const rewrite = rewriteWithout(db, cardId, new Set(extrasOf(own)));
    if (typeof rewrite === 'string') refused[rewrite] += 1;
    else work.push({ cardId, groups: own, rewrite, rows: copyRows(rows, own) });
  }
  return { refused, work };
}

/** Всё, что прочитано до блокировки, должно остаться таким же: строки, карточка и приговор. */
function unchanged(input: RemovalInput, rows: VacancyRows, card: CardWork): boolean {
  const { db, boards, now } = input;
  const numbers = card.groups.map((group) => group.number);
  if (!sameGroups(judgeTwins(db, boards, numbers, now).groups, card.groups)) return false;
  const again = rewriteWithout(db, card.cardId, new Set(extrasOf(card.groups)));
  return (
    typeof again !== 'string' &&
    JSON.stringify(again.change) === JSON.stringify(card.rewrite.change) &&
    JSON.stringify(copyRows(rows, card.groups)) === JSON.stringify(card.rows)
  );
}

const packCard = ({ rewrite, rows }: CardWork): TwinPackCard => ({ change: rewrite.change, rows });

/** Одна порция: копия на диск, затем короткая запись с повторной проверкой каждой карточки. */
export function removeTwinRows(input: RemovalInput): RemovalResult {
  const { db, file, node, now, budgetMs = WRITE_BUDGET_MS } = input;
  const rows = vacancyRows(db);
  const { refused, work } = workOf(rows, input);
  const tally = { removed: 0, changed: 0 };
  if (work.length === 0) return { ...tally, cards: 0, refused, left: [], lockMs: 0 };
  const pack = file.add(node, work.map(packCard), now);
  try {
    db.exec('BEGIN IMMEDIATE');
  } catch (error) {
    file.drop(pack);
    throw error;
  }
  const lockedAt = performance.now();
  let done = 0;
  const written: CardWork[] = [];
  try {
    for (const card of work) {
      if (performance.now() - lockedAt >= budgetMs) break;
      done += 1;
      if (!unchanged(input, rows, card)) {
        tally.changed += 1;
        continue;
      }
      for (const { id } of card.rows) rows.remove(id);
      applyRewrite(db, card.rewrite);
      verify(db, card);
      written.push(card);
      tally.removed += card.rows.length;
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    file.drop(pack);
    throw error;
  }
  const lockMs = performance.now() - lockedAt;
  if (written.length === 0) file.drop(pack);
  else if (written.length < work.length) file.replace(pack, written.map(packCard));
  const left = work.slice(done).flatMap((card) => card.groups);
  return { ...tally, cards: written.length, refused, left, lockMs };
}

export interface ReturnResult {
  readonly returned: number;
  /** Вакансия за это время вернулась сама. */
  readonly already: number;
  /** Вакансия с тех пор закрылась: её копия не возвращается. */
  readonly closed: number;
  readonly cards: { readonly exact: number; readonly added: number; readonly noCard: number };
  readonly packsLeft: number;
}

/** Последняя пачка целиком: от последней к первой карточка проходит те же состояния обратно. */
export function returnTwinRows(db: DatabaseSync, file: TwinRowsFile): ReturnResult {
  const tally = { returned: 0, already: 0, closed: 0 };
  const cards = { exact: 0, added: 0, noCard: 0 };
  const pack = file.last();
  if (!pack) return { ...tally, cards, packsLeft: 0 };
  const restore = vacancyRestore(db);
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const card of [...pack.cards].reverse()) {
      const back = card.rows.flatMap((copy) => {
        const result = restore(copy);
        tally[result] += 1;
        return result === 'returned' ? [copy.id] : [];
      });
      if (back.length > 0) cards[returnCard(db, card.change, new Set(back))] += 1;
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  file.drop(pack.id);
  return { ...tally, cards, packsLeft: file.left() };
}
