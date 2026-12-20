import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import { isRussianInterface } from '../../../../../shared/i18n/dates';
import { vacancyFitPercent } from '../../../../../shared/vacancyFitPercent';
import type { VacancyFitView } from '../../../../../shared/vacancyFit';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { vacancyFitMark } from '../../../vacancies/vacancyFitModel';
import {
  countedSkillRequirements,
  requirementVerdict,
} from '../../../vacancies/vacancyRequirementChips';
import { isoRowDate, rowDate } from '../format';

/** Вторая строка ячейки «Совпадение» там, где процента нет (g14, e03). */
const NONE_HINT: Readonly<Record<string, string>> = {
  [t('нет профиля')]: t('добавьте опыт'),
  [t('текст скрыт')]: t('откройте вакансию'),
  [t('откройте вакансию')]: t('посчитаем совпадение'),
};

export function noFitLines(item: MatchedVacancyItem): { title: string; hint: string } {
  const mark = vacancyFitMark(item.explanation.fitView);
  if (mark.kind === 'pending') return { title: t('считаем…'), hint: t('появится через минуту') };
  const title = mark.kind === 'none' ? mark.caption : '';
  const total = item.explanation.fitView?.result?.coverage?.total;
  const counted = total ? t('всего {total} треб.', { total }) : '';
  return { title, hint: NONE_HINT[title] ?? counted };
}

/** Деления шкалы рядом с процентом: 1–4. */
export function fitTicks(percent: number): number {
  return Math.min(4, Math.max(1, Math.floor(percent / 20)));
}

/** «сегодня» вместо даты — по московскому дню, как и сами даты строк. */
export function wideDate(item: MatchedVacancyItem, now: Date = new Date()): string {
  const date = rowDate(item, now);
  return date === isoRowDate(now.toISOString(), now) ? t('сегодня') : date;
}

function lowerFirst(text: string): string {
  // «PMO», «SQL» остаются как есть: опускаем только букву перед строчной.
  return /^\p{Lu}\p{Ll}/u.test(text)
    ? text[0]!.toLocaleLowerCase(interfaceLocale()) + text.slice(1)
    : text;
}

/** «Руководитель проектного офиса и операционный директор». */
export function joinRoles(roles: readonly string[]): string {
  const [first, ...rest] = roles;
  if (!first) return '';
  // Строчная буква в середине фразы — правило русского: «Product Manager» остаётся как есть.
  const tail = isRussianInterface() ? rest.map(lowerFirst) : rest;
  const last = tail.pop();
  return last === undefined
    ? first
    : t('{head} и {last}', { head: [first, ...tail].join(', '), last });
}

/** Строка вакансии внутри фразы: без точки в конце и с маленькой буквы. */
export function inline(text: string): string {
  return lowerFirst(text.trim().replace(/[.;,\s]+$/u, ''));
}

export interface FitSummary {
  readonly title: string;
  readonly missing: readonly string[];
  /** Абзац «Как посчитано». */
  readonly how: string;
}

/** «6 из 7 требований есть в вашем опыте» и объяснение процента; без процента — `undefined`. */
export function fitSummary(view: VacancyFitView | undefined | null): FitSummary | undefined {
  const percent = vacancyFitPercent(view ?? undefined);
  const coverage = view?.result?.coverage;
  if (percent === null || !coverage) return undefined;
  const { total, matched, partial = 0 } = coverage;
  const missing = countedSkillRequirements(view ?? undefined)
    .filter((item) => requirementVerdict(view ?? undefined, item.id).status === 'unmatched')
    .slice(0, 3)
    .map((item) => inline(item.text));
  return {
    title: t(
      '{matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требований}} есть в вашем опыте',
      { matched, total },
    ),
    missing,
    how: t(
      'Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total}{partial, plural, =0 {} other { и ещё # частично}} дают {percent} %. Пожелания «будет плюсом» процент не снижают.',
      { matched, total, partial, percent },
    ),
  };
}
