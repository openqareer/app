import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { SourceObservations } from './sourceHealthVerdict';

/** Ответ уровня: `undefined` — уровень не знает, спрашиваем следующий. */
export type LevelAnswer = 'open' | 'gone' | undefined;
export type ExistenceLevel = (vacancy: UnifiedVacancy) => LevelAnswer | Promise<LevelAnswer>;
/** `unanswered` — не состояние вакансии: ни один уровень не ответил, это пробел в проверке. */
export type Existence = 'open' | 'gone' | 'unanswered';

/** B909: уровни по порядку до первого «есть» или «нет». Новые уровни добавляются в список. */
export async function askByLevels(
  vacancy: UnifiedVacancy,
  levels: readonly ExistenceLevel[],
): Promise<Existence> {
  for (const level of levels) {
    const answer = await level(vacancy);
    if (answer) return answer;
  }
  return 'unanswered';
}

/** Срок круга чтения источников (решение владельца 24.12). */
const LIST_FRESH_MS = 3.5 * 24 * 60 * 60 * 1000;
/** Записи одного чтения датированы раньше его конца. */
const READING_SPAN_MS = 60 * 60 * 1000;

/**
 * Уровень «список источника»: запись есть в последнем удачном чтении — открыта. Отсутствие здесь
 * ничего не значит: полнота списка доказывается по площадке отдельно.
 */
export function listedInLastReading(
  vacancy: UnifiedVacancy,
  observations: SourceObservations | undefined,
  nowMs: number,
): LevelAnswer {
  if (observations?.lastReadingSucceeded !== true || !observations.lastReadingAt) return undefined;
  const readAt = Date.parse(observations.lastReadingAt);
  const seenAt = Date.parse(vacancy.provenance.observedAt);
  if (!(nowMs - readAt <= LIST_FRESH_MS)) return undefined;
  return seenAt >= readAt - READING_SPAN_MS ? 'open' : undefined;
}
