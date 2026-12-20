import { t } from '../../../../../shared/i18n/t';
import { platformOf } from '../../responses/model/platform';
import { longDate } from '../../responses/model/responseRow';

/** «Ответьте на 2 вопроса»: главная кнопка ведёт к первому вопросу без ответа. */
export function chatAskLabel(missing: number): string {
  return t(
    'Ответьте на {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}',
    { missing },
  );
}

export interface ChatMetaInput {
  readonly appliedAt: string | null | undefined;
  readonly source: string | null | undefined;
  readonly receivedAt: string | null | undefined;
}

/** Строки шапки отклика: «отклик 10 ноября, hh.ru», «анкета в чате hh.ru 12 ноября». */
export function chatMeta({ appliedAt, source, receivedAt }: ChatMetaInput): readonly string[] {
  const applied = longDate(appliedAt);
  const received = longDate(receivedAt);
  // Площадка словами кандидата: «hh.ru (страница поиска)» и коды сбора сводятся к «hh.ru».
  const where = source?.trim() ? platformOf(source).label : null;
  return [
    ...(applied
      ? [
          where
            ? t('отклик {applied}, {where}', { applied, where })
            : t('отклик {applied}', { applied }),
        ]
      : []),
    ...(received ? [t('анкета в чате hh.ru {received}', { received })] : []),
  ];
}
