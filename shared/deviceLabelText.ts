import { t } from './i18n/t';

/** Сервер хранит подпись устройства по-русски; названия программ остаются своими. */
export function deviceLabelText(label: string): string {
  return label
    .replace('Приложение OpenQareer', t('Приложение OpenQareer'))
    .replace('приложение OpenQareer', t('приложение OpenQareer'))
    .replace('Яндекс Браузер', t('Яндекс Браузер'));
}
