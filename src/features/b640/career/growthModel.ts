import { t } from '../../../../shared/i18n/t';
import { dayMonth } from '../../../../shared/i18n/dates';
import type { GrowthGoalKind, GrowthStep } from './growthApi';

export const GOAL_OPTIONS: ReadonlyArray<readonly [GrowthGoalKind, string]> = [
  ['promotion', t('Повышение в должности')],
  ['raise', t('Прибавка в той же роли')],
  ['other_role', t('Другая роль внутри компании')],
  ['stay', t('Пока остаюсь как есть')],
];

export interface GoalCopy {
  readonly title: string;
  /** Кнопка подготовки разговора; у «остаюсь» разговора нет. */
  readonly action: string | null;
  readonly side: string;
}

/** Заголовок, действие и подпись доводов целиком: предлоги и порядок слов у языков разные. */
const TALK: Record<
  Exclude<GrowthGoalKind, 'stay'>,
  (company: string) => readonly [string, string]
> = {
  promotion: (company) => [
    t('Повышение в компании «{company}»', { company }),
    t('Аргументы к разговору о повышении'),
  ],
  raise: (company) => [
    t('Прибавка в компании «{company}»', { company }),
    t('Аргументы к разговору о прибавке'),
  ],
  other_role: (company) => [
    t('Другая роль в компании «{company}»', { company }),
    t('Аргументы к разговору о переходе'),
  ],
};

/** Роль, у которой цель смотрит вперёд: у «повышения» и «другой роли» её можно назвать. */
export const hasTargetRole = (kind: GrowthGoalKind): boolean =>
  kind === 'promotion' || kind === 'other_role';

/** Заголовок, действие и подпись доводов по цели. */
export function goalCopy(kind: GrowthGoalKind, company: string): GoalCopy {
  if (kind === 'stay')
    return {
      title: t('Остаюсь в компании «{company}»', { company }),
      action: null,
      side: t('Ваши результаты за год'),
    };
  const [title, side] = TALK[kind](company);
  return { title, action: t('Подготовить разговор'), side };
}

/** Записи за последние 12 месяцев; день ровно год назад входит. */
export function lastYear<T extends { readonly date: string }>(
  items: readonly T[],
  now: Date = new Date(),
): readonly T[] {
  const from = new Date(now);
  from.setUTCFullYear(from.getUTCFullYear() - 1);
  const since = from.toISOString().slice(0, 10);
  return items.filter((item) => item.date.slice(0, 10) >= since);
}

export function goalChosenTip(chosenAt: string): string {
  return t('Цель выбрана {day}.', { day: dayMonth(new Date(chosenAt)) });
}

export function wageTip(sampleSize: number): string {
  return t(
    '{count, plural, one {# вакансия с указанной зарплатой.} few {# вакансии с указанной зарплатой.} many {# вакансий с указанной зарплатой.} other {# вакансии с указанной зарплатой.}}',
    { count: sampleSize },
  );
}

export function stepTag(state: GrowthStep['state']) {
  if (state === 'done') return { cls: 'step done', tag: 'ok', text: t('сделано') } as const;
  if (state === 'now') return { cls: 'step now', tag: 'part', text: t('в работе') } as const;
  return { cls: 'step', tag: 'miss', text: t('не начато') } as const;
}
