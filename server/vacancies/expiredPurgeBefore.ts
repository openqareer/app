/**
 * B878: постоянная граница набора. Порог в 7 дней двигается вместе с часами, и, пока идёт проход
 * и ждёт ответа владельца, под него попадают новые снятые. Дата этого не даёт: согласие относится
 * к снятым до неё. Она только сужает набор, порог остаётся.
 */
const DATE = /^\d{4}-\d{2}-\d{2}$/u;

/** Удалять нельзя: не видно ссылок людей или не названа граница. */
export class ExpiredPurgeRefused extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'ExpiredPurgeRefused';
  }
}

/** Начало суток UTC; пустой ключ — `undefined`, неразборчивый — отказ, а не «без границы». */
function startOfDay(value: string | undefined): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  const at = DATE.test(text) ? new Date(`${text}T00:00:00.000Z`) : undefined;
  // 30 февраля Date переносит на март, поэтому дата сверяется с исходной.
  if (!at || Number.isNaN(at.getTime()) || !at.toISOString().startsWith(text))
    throw new ExpiredPurgeRefused('cut-off date is not valid');
  return at.toISOString();
}

/** Граница прохода; удаление без неё не начинается. */
export function purgeBefore(mode: 'dry' | 'on', value: string | undefined): string | undefined {
  const before = startOfDay(value);
  if (mode === 'on' && !before) throw new ExpiredPurgeRefused('cut-off date is not set');
  return before;
}
