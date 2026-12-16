import { t } from '../../../../shared/i18n/t';
import type { NodeRow } from './types';

/** Узлы раздела «consultant»: правит только карточка этого раздела. */
export const CONSULTANT_ROWS: readonly NodeRow[] = [
  [
    'k01',
    'k01-konsultant-dialog',
    'consultant',
    null,
    '/app/consultant',
    t('ИИ-консультант'),
    'list',
  ],
  [
    'k05',
    'k05-konsultant-istoriya',
    'consultant',
    null,
    '/app/consultant/history',
    t('ИИ-консультант'),
    'list',
    { parent: 'k01', crumb: t('История разговоров') },
  ],
];
