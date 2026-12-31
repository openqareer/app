import { useCallback, useRef, useState } from 'react';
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

/**
 * B1015: письмо заказывается нажатием — «Откликнуться» на вакансии или кнопкой на экране. Открытый
 * из списка или по ссылке отклик показывает уже написанное письмо и нового не заказывает.
 */
function useLetterOrder(vacancyId: string, pressed: boolean) {
  const [asked, setAsked] = useState<string | null>(null);
  const order = useCallback(() => setAsked(vacancyId), [vacancyId]);
  return { ordered: pressed || asked === vacancyId, order };
}

/** Письмо отклика: черновик, варианты и одобрение. */
export function useApplyLetter(vacancyId: string, pressed: boolean) {
  const { ordered, order } = useLetterOrder(vacancyId, pressed);
  // Одобренное письмо открывается своим текстом: черновик не просим, пока одобрение не снято.
  const approvalHold = useApprovalHold(vacancyId);
  const draft = useVacancyLetterController(vacancyId, COLD_CIRCLE, {
    holdDraft: approvalHold.hold,
    onlyReady: !ordered,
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
  const letter = withResume(own, shownResume);
  return {
    letter: { ...letter, draft: { ...letter.draft, order } },
    variants,
    shownResume,
    approvalPending,
  };
}
