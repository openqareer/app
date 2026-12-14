import type { QuestionnaireState } from './FormStep';
import { useClosing } from './ManualSendStep';
import { MarkSent, SiteWhere, SkipRow, type SiteSent } from './wide/WideApply';

/**
 * g06s на 390, отклик из очереди: в закреплённом блоке под кнопкой только отметка отправки,
 * причина с адресом и «Не откликаюсь» стоят на странице.
 */
export function useSiteParts(sent: SiteSent | null, questionnaire: QuestionnaireState) {
  const closing = useClosing(sent?.vacancyId ?? '');
  if (!sent) return {};
  return {
    markSent: <MarkSent sent={sent} questionnaire={questionnaire} shared={closing} />,
    where: <SiteWhere sent={sent} />,
    skip: <SkipRow closing={closing} />,
  };
}
