import { t } from '../../../../shared/i18n/t';
import { CoachApiError } from '../../coach/apiClient';
import { ladderRefusalText } from '../../tariffs/ladderRefusals';

/** Причина, по которой роли поиска не сохранились, и выход из неё. */
export type PickFailure =
  | { readonly kind: 'tariff'; readonly text: string; readonly exit: string }
  | { readonly kind: 'retry'; readonly text: string }
  | { readonly kind: 'stop'; readonly text: string };

export const PICK_ERROR = t('Роли не сохранились. Отметки остались — попробуйте ещё раз.');
const PICK_STOP = t('Роли не сохранились. Отметки остались.');

/** Подпись выхода — как в строке под фильтрами «Вакансий» (макеты B832 R4–R6). */
function exitLabel(error: CoachApiError): string {
  return error.code === 'role_limit' && error.details.max !== 1
    ? t('Все роли на Pro')
    : t('Другие роли на Standard');
}

/**
 * Отказ тарифа называется своими словами и ведёт к тарифам; «попробуйте ещё раз» —
 * только для сети и сбоев сервера, где повтор может помочь.
 */
export function pickFailureOf(error: unknown): PickFailure {
  if (error instanceof CoachApiError) {
    const text = ladderRefusalText(error);
    if (text && (error.code === 'role_limit' || error.code === 'role_change_locked')) {
      return { kind: 'tariff', text, exit: exitLabel(error) };
    }
    if (error.code === 'too_many_roles') return { kind: 'stop', text: error.message };
    if (!error.retryable) return { kind: 'stop', text: PICK_STOP };
  }
  return { kind: 'retry', text: PICK_ERROR };
}
