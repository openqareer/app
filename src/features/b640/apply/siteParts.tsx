import type { QuestionnaireState } from './FormStep';
import { useClosing } from './ManualSendStep';
import { formLetter } from './linkedin/easyApplyModel';
import { contactOf } from './model/applyContact';
import type { ShownResume } from './useShownResume';
import { MarkSent, SiteWhere, SkipRow, type SiteSent } from './wide/WideApply';

/**
 * Отклик из очереди на 390: причина, отметка и «Не откликаюсь» стоят под кнопкой (макет g06s).
 * Когда отправляют самому на почту или в Telegram (в макете такого нет), в закреплённом блоке
 * остаётся только отметка: адрес и отказ уходят в страницу.
 */
export function useSiteParts(
  sent: SiteSent | null,
  {
    questionnaire,
    resume,
    letter,
  }: {
    readonly questionnaire: QuestionnaireState;
    readonly resume: Pick<ShownResume, 'attached' | 'gate' | 'retry'>;
    /** Письмо для формы LinkedIn. */
    readonly letter: Parameters<typeof formLetter>[0];
  },
) {
  const closing = useClosing(sent?.vacancyId ?? '');
  const text = formLetter(letter);
  if (!sent) return {};
  if (!contactOf(sent.destination, sent.title)) {
    return {
      markSent: (
        <>
          <SiteWhere sent={sent} />
          <MarkSent sent={sent} questionnaire={questionnaire} resume={resume} letter={text} />
        </>
      ),
    };
  }
  return {
    markSent: (
      <MarkSent
        sent={sent}
        questionnaire={questionnaire}
        shared={closing}
        resume={resume}
        letter={text}
      />
    ),
    where: <SiteWhere sent={sent} />,
    skip: <SkipRow closing={closing} />,
  };
}
