import { useRef } from 'react';
import {
  useVacancyLetterController,
  type LetterScreenState,
} from '../../vacancies/vacancyLetterController';
import { useLetterVariants } from './useLetterVariants';
import { useShownResume, type ShownResume } from './useShownResume';
import { useApprovalHold, useVariantApproval } from './useVariantApproval';

const COLD_CIRCLE = 3;

/** Одобрение с тем резюме, которое приложено сейчас. */
function withResume(letter: LetterScreenState, { attached }: ShownResume): LetterScreenState {
  const { saved } = letter.approval;
  if (!saved || saved.resume === attached) return letter;
  return { ...letter, approval: { ...letter.approval, saved: { ...saved, resume: attached } } };
}

/** Письмо отклика: черновик, варианты и одобрение. */
export function useApplyLetter(vacancyId: string) {
  // Одобренное письмо открывается своим текстом: черновик не просим, пока одобрение не снято.
  const approvalHold = useApprovalHold(vacancyId);
  const draft = useVacancyLetterController(vacancyId, COLD_CIRCLE, {
    holdDraft: approvalHold.hold,
  });
  const variants = useLetterVariants(vacancyId, draft);
  const seenVersion = useRef<string | null>(null);
  const own = useVariantApproval(vacancyId, draft, variants, approvalHold, seenVersion);
  // B678: до чтения одобрения шаг не показывает ни «Сначала одобрите», ни «Собираем письмо».
  // Письмо с опровергнутыми фактами уже прочитано, хотя одобрения у него больше нет.
  const known = Boolean(own.approval.saved) || own.approval.stale === true;
  const approvalPending = approvalHold.hold && !known;
  const shownResume = useShownResume(vacancyId, own.approval.saved, seenVersion, {
    pending: approvalPending,
    stored: approvalHold.stored,
  });
  return { letter: withResume(own, shownResume), variants, shownResume, approvalPending };
}
