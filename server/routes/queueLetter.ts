import type { StoredManualApply } from '../candidate/sqliteManualApplyRepository';
import { letterFactSource } from '../domain/letterFreshness';
import { latestLetterApprovals, storedDraft } from './letterApprovalRead';
import type { LetterDraftDeps } from './letterDraftRoutes';
import { isCurrentLetter, readReadyLetter, readyLetterKey, type LetterCheck, type ReadyLetterDeps } from './readyLetter';

type QueuedLetter = Pick<StoredManualApply, 'vacancyId' | 'letter' | 'pitch'>;

/** Письмо отклика, которое сейчас показывает экран; `null` — его соберут заново. */
export type QueueLetterReader = (item: QueuedLetter) => string | null;

const letterText = (data: Record<string, unknown> | null): string | null =>
  (data as { emailPitch?: { body?: string } } | null)?.emailPitch?.body ?? null;

/**
 * B952: очередь показывает то же письмо, что экран отклика: одобренное, затем правку кандидата,
 * затем открытое на экране и только потом собранное заранее. Текст с опровергнутым фактом не отдаётся.
 */
export function queueLetterReader(
  deps: ReadyLetterDeps & LetterDraftDeps,
  candidateId: string,
  checkOf: (vacancyId: string) => LetterCheck,
): QueueLetterReader {
  const facts = letterFactSource(deps.candidateStore.getSnapshot(candidateId));
  const approvals = latestLetterApprovals(deps, candidateId, facts);
  return ({ vacancyId, letter, pitch }) => {
    const chosen = approvals.get(vacancyId) ?? storedDraft(deps, candidateId, vacancyId, facts);
    if (chosen) return chosen.factsChanged ? null : chosen.body;
    const check = checkOf(vacancyId);
    const shown = letterText(readReadyLetter(deps, candidateId, readyLetterKey(vacancyId, {}), check));
    if (shown || !letter) return shown;
    const collected = { ...(pitch as object | null), emailPitch: { body: letter } };
    return isCurrentLetter(collected, check) ? letter : null;
  };
}
