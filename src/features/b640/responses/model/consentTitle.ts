import { t } from '../../../../../shared/i18n/t';
import { isBareTermsLabel, mandatedLabel } from '../../apply/ats/atsMandatedLabel';

/** Журнал хранит все поставленные галочки (B1012): название говорит, что подтверждено. */
export function consentTitle(text: string): string {
  const kind = mandatedLabel(text);
  if (kind === 'terms' || isBareTermsLabel(text)) return t('Согласие с условиями сайта');
  return kind === 'truth' ? t('Подтверждение сведений') : t('Согласие на обработку данных');
}
