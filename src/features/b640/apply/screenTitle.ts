import { t } from '../../../../shared/i18n/t';
interface TitleAt {
  readonly mobile: boolean;
  readonly quota: boolean;
  readonly source: string | null;
}

/** Заголовок окна: на 390 (g06) — куда уходит отклик, шире — «Отклик». */
export function screenTitle(at: TitleAt): { readonly title: string } {
  if (at.mobile && !at.quota) return { title: at.source === 'hh.ru' ? t('Через hh.ru') : t('Отклик') };
  return { title: t('Отклик') };
}
