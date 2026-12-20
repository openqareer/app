import type {
  RejectionGuess,
  RejectionRecommendation,
  RejectionReview,
  RejectionReviewItem,
} from '../../../../../shared/rejectionReview';
import type { IconName } from '../../kit';
import { buildNodePath } from '../../routes';
import { t } from '../../../../../shared/i18n/t';

/** Начало «за месяц»: то же число прошлого месяца; у короткого месяца — его последний день. */
function monthBefore(now: Date): number {
  const start = new Date(now);
  start.setMonth(start.getMonth() - 1);
  if (start.getDate() !== now.getDate()) start.setDate(0);
  return start.getTime();
}

/** «Три отказа за месяц» (o07). Период пишем, когда все показанные отказы в нём. */
export function rejectionsTitle(
  items: readonly Pick<RejectionReview['rejections'][number], 'rejectedAt'>[],
  total: number,
  now: Date = new Date(),
): string {
  if (items.length !== total) return t('Отказы');
  const start = monthBefore(now);
  const recent = items.every((item) => Date.parse(item.rejectedAt) >= start);
  return recent
    ? t(
        '{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}} за месяц',
        { total },
      )
    : t(
        '{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}}',
        { total },
      );
}

/** «Вероятно, не хватило: … — так в вакансии; в профиле …». */
export function guessLine(guess: RejectionGuess): string {
  const { requirement, profileFact } = guess;
  return profileFact
    ? t('Вероятно, не хватило: {requirement} (так в вакансии); в профиле: {profileFact}', {
        requirement,
        profileFact,
      })
    : t(
        'Вероятно, не хватило: {requirement} (так в вакансии); подтверждения в профиле не нашли',
        { requirement },
      );
}

export interface RecommendationText {
  readonly title: string;
  readonly why: string;
  readonly action: string;
  readonly icon: IconName;
  /** Узел, куда ведёт действие. */
  readonly node: 's01' | 's07' | 'o01';
}

/** Текст рекомендации: стоит только на требовании и факте, которые пришли с сервера. */
export function recommendationText(item: RejectionRecommendation): RecommendationText {
  const { count, total } = item;
  const requirement = item.requirement ?? '';
  if (item.kind === 'update_statuses') {
    return {
      title: t('Обновить статусы откликов'),
      why: t(
        '{count} из {total, plural, one {# отклика} few {# откликов} many {# откликов} other {# отклика}} без ответа.',
        { count, total },
      ),
      action: t('Обновить статусы'),
      icon: 'refresh',
      node: 'o01',
    };
  }
  if (item.kind === 'show_in_resume') {
    return {
      title: t('Показать в резюме: {requirement}', { requirement }),
      why: t(
        '{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, в профиле: {profileFact}.',
        { count, total, requirement, profileFact: item.profileFact ?? '' },
      ),
      action: item.resumeFactId ? t('Поправить резюме') : t('Открыть профиль'),
      icon: 'edit',
      node: 's01',
    };
  }
  return {
    title: t('Подобрать вакансии без требования «{requirement}»', { requirement }),
    why: t(
      '{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, подтверждения в профиле не нашли.',
      { count, total, requirement },
    ),
    action: t('Посмотреть вакансии'),
    icon: 'vacancies',
    node: 's07',
  };
}

/** Шаг «Резюме» последнего отказа с этим требованием; отказа нет — правка остаётся над разбором. */
export function resumePathOf(
  step: RejectionRecommendation,
  rejections: readonly RejectionReviewItem[],
): string | null {
  if (step.requirement === null) return null;
  const [latest] = rejections
    .filter((item) => item.guess?.requirement === step.requirement)
    .sort((a, b) => b.rejectedAt.localeCompare(a.rejectedAt));
  return latest
    ? `${buildNodePath('o02', { responseId: latest.applicationId })}?step=resume`
    : null;
}

/** Заголовок экрана по состоянию разбора. */
export function reviewTitle(review: RejectionReview): string {
  if (review.state === 'low_data') return t('Мало данных для вывода');
  if (review.firstStep) return recommendationText(review.firstStep).title;
  return t(
    '{rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}} на {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}',
    { rejected: review.rejectedCount, sent: review.sentCount },
  );
}
