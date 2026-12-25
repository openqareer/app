import type { QuestionnaireState } from './FormStep';
import { useClosing } from './ManualSendStep';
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
  questionnaire: QuestionnaireState,
  resume: Pick<ShownResume, 'attached' | 'gate' | 'retry'>,
) {
  const closing = useClosing(sent?.vacancyId ?? '');
  if (!sent) return {};
  if (!contactOf(sent.destination, sent.title)) {
    return {
      markSent: (
        <>
          <SiteWhere sent={sent} />
          <MarkSent sent={sent} questionnaire={questionnaire} resume={resume} />
        </>
      ),
    };
  }
  return {
    markSent: (
      <MarkSent sent={sent} questionnaire={questionnaire} shared={closing} resume={resume} />
    ),
    where: <SiteWhere sent={sent} />,
    skip: <SkipRow closing={closing} />,
  };
}
