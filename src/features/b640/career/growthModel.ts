import type { GrowthGoalKind, GrowthStep } from './growthApi';

export const GOAL_OPTIONS: ReadonlyArray<readonly [GrowthGoalKind, string]> = [
  ['promotion', 'Повышение в должности'],
  ['raise', 'Прибавка в той же роли'],
  ['other_role', 'Другая роль внутри компании'],
  ['stay', 'Пока остаюсь как есть'],
];

/** Короткие названия вариантов (макет career#rost). */
export const GOAL_SHORT_OPTIONS: ReadonlyArray<readonly [GrowthGoalKind, string]> = [
  ['promotion', 'Повышение'],
  ['raise', 'Прибавка'],
  ['other_role', 'Другая роль'],
  ['stay', 'Остаюсь'],
];

export interface GoalCopy {
  readonly title: string;
  /** Кнопка подготовки разговора; у «остаюсь» разговора нет. */
  readonly action: string | null;
}

const TALK: Record<Exclude<GrowthGoalKind, 'stay'>, readonly [string, string]> = {
  promotion: ['Повышение', 'о повышении'],
  raise: ['Прибавка', 'о прибавке'],
  other_role: ['Другая роль', 'о переходе'],
};

/** Заголовок и действие по цели. */
export function goalCopy(kind: GrowthGoalKind, company: string): GoalCopy {
  const where = `в компании «${company}»`;
  if (kind === 'stay') return { title: `Остаюсь ${where}`, action: null };
  const [head, about] = TALK[kind];
  return { title: `${head} ${where}`, action: `Подготовить разговор ${about}` };
}

/** «1 декабря» из даты или ISO-времени. */
export function dayMonth(value: string): string {
  return new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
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
  return `Цель выбрана ${dayMonth(chosenAt)}.`;
}

/** «Сейчас 240 000 ₽ · цель выбрана 1 декабря»; без дохода в профиле — только дата. */
export function goalLine(chosenAt: string, income: number | null): string {
  const chosen = `цель выбрана ${dayMonth(chosenAt)}`;
  if (income === null) return `Ц${chosen.slice(1)}`;
  return `Сейчас ${income.toLocaleString('ru-RU')} ₽ · ${chosen}`;
}

function vacanciesWord(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'вакансия';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'вакансии';
  return 'вакансий';
}

export function wageTip(sampleSize: number): string {
  return `${sampleSize} ${vacanciesWord(sampleSize)} с указанной зарплатой.`;
}

export function stepTag(state: GrowthStep['state']) {
  if (state === 'done') return { cls: 'step done', tag: 'ok', text: 'сделано' } as const;
  if (state === 'now') return { cls: 'step now', tag: 'part', text: 'в работе' } as const;
  return { cls: 'step', tag: 'miss', text: 'не начато' } as const;
}
