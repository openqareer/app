import type { FastifyInstance } from 'fastify';
import { LETTER_FACT_TASK, letterFactPrompt, letterTextHash } from '../domain/letterFactCheck';
import { createLetterFactChecker, type LetterFactChecker } from '../providers/letterFactChecker';
import { letterCheckInput } from './autoApplyLetterCheck';
import type { RouteDeps } from './deps';

/** Обычному кандидату столько не нужно; дальше письмо одобряется без замечаний. */
export const SHOWN_CHECKS_PER_DAY = 200;
const KEPT_ANSWERS = 1_000;

/** Фразы показанного письма, которых нет в профиле; сверить не вышло — пусто. */
export type ShownLetterCheck = (candidateId: string, letter: string) => Promise<readonly string[]>;

/** Сколько сверок кандидату ещё можно сегодня. */
function dailyAllowance(max: number, now: () => Date): (candidateId: string) => boolean {
  let day = '';
  let used: ReadonlyMap<string, number> = new Map();
  return (candidateId) => {
    const today = now().toISOString().slice(0, 10);
    if (today !== day) [day, used] = [today, new Map()];
    const count = used.get(candidateId) ?? 0;
    if (count >= max) return false;
    used = new Map(used).set(candidateId, count + 1);
    return true;
  };
}

/**
 * B1012: сверка письма, которое кандидат читает сам. Расход отделён от автооткликов: их письма без
 * сверки не уходят. То же письмо при том же профиле второй раз модели не отправляется.
 */
export function createShownLetterCheck(
  app: Pick<FastifyInstance, 'log'>,
  deps: RouteDeps,
  checker: LetterFactChecker = createLetterFactChecker(
    deps.bulkLlmRuntime?.client,
    (error) =>
      app.log.warn({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'shown-letter-check-failed'),
    `${LETTER_FACT_TASK}-shown`,
  ),
  now: () => Date = () => new Date(),
): ShownLetterCheck {
  const isAllowed = dailyAllowance(SHOWN_CHECKS_PER_DAY, now);
  const answers = new Map<string, readonly string[]>();
  return async (candidateId, letter) => {
    const input = letterCheckInput(deps, candidateId, letter);
    const key = letterTextHash(letterFactPrompt(input));
    const known = answers.get(key);
    if (known) return known;
    if (!isAllowed(candidateId)) return [];
    const verdict = await checker(input);
    if (verdict.kind !== 'true' && verdict.kind !== 'missing') return [];
    const phrases = verdict.kind === 'missing' ? verdict.phrases.slice(0, 5) : [];
    const oldest = answers.keys().next().value;
    if (answers.size >= KEPT_ANSWERS && oldest !== undefined) answers.delete(oldest);
    answers.set(key, phrases);
    return phrases;
  };
}
