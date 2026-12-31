import type { FastifyInstance } from 'fastify';
import type { CheckedLetter } from '../candidate/autoApplyFill';
import {
  letterFactInput,
  letterFactMark,
  letterWithoutFacts,
  type LetterFactInput,
  type LetterFactMark,
} from '../domain/letterFactCheck';
import { letterPromptProfile } from '../domain/letterProfile';
import { EMPTY_RESUME_DRAFT } from '../domain/resumeDraft';
import { createLetterFactChecker, type LetterFactChecker } from '../providers/letterFactChecker';
import type { RouteDeps } from './deps';
import { letterConditions } from './letterVacancy';

/** Письмо и тот же профиль, по которому оно пишется: закрытые факты и контакты в модель не идут. */
function factInput(deps: RouteDeps, candidateId: string, letter: string): LetterFactInput {
  const snapshot = deps.candidateStore.getSnapshot(candidateId);
  const facts = deps.candidateStore.profileChangeLog.factsForWriting(candidateId, snapshot);
  const draft = snapshot.resume?.draft ?? EMPTY_RESUME_DRAFT;
  const withheldEvidenceIds = new Set(facts.filter(({ sensitive }) => sensitive === true).map(({ id }) => id));
  const conditions = letterConditions(deps, candidateId, draft.additional?.relocation);
  const profile = [
    letterPromptProfile({ draft, facts, withheldEvidenceIds }),
    ...conditions.map((condition) => `Условие поиска: ${condition}`),
  ].join('\n');
  const candidateName = draft.candidate.fullName;
  return letterFactInput(profile, letter, candidateName ? { candidateName } : {});
}

/** Сверяет письмо с профилем; `null` — модели сейчас не отвечают. */
export type LetterMarker = (candidateId: string, letter: string) => Promise<LetterFactMark | null>;

export function createLetterMarker(
  app: Pick<FastifyInstance, 'log'>,
  deps: RouteDeps,
  checker: LetterFactChecker = createLetterFactChecker(deps.bulkLlmRuntime?.client, (error) =>
    app.log.warn({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'auto-apply-letter-check-failed')),
): LetterMarker {
  return async (candidateId, letter) => {
    const verdict = await checker(factInput(deps, candidateId, letter));
    return verdict.kind === 'later' ? null : letterFactMark(letter, verdict);
  };
}

/**
 * B1012: в письме нашлось то, чего нет в профиле, — одна попытка написать его без этого и вторая
 * сверка. Не помогло — письмо с итогом сверки ждёт кандидата.
 */
export async function checkAutoApplyLetter(
  mark: (letter: string) => Promise<LetterFactMark | null>,
  rewrite: (wish: string) => Promise<string | null>,
  letter: string,
): Promise<CheckedLetter | null> {
  const first = await mark(letter);
  if (!first) return null;
  if (!first.missing?.length) return { letter, mark: first };
  const second = await rewrite(letterWithoutFacts(first.missing));
  if (!second?.trim()) return { letter, mark: first };
  const again = await mark(second);
  return again ? { letter: second, mark: again } : null;
}
