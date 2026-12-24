import { formatRubleRange, type MoneyDisplay } from '../../../../shared/moneyDisplayFormat';
import { t } from '../../../../shared/i18n/t';
import { isRussianInterface } from '../../../../shared/i18n/dates';
import type { RoleRow } from './rolesModel';

export interface ProfessionRequirement {
  readonly name: string;
  readonly vacancies: number;
  readonly inProfile: boolean;
}

/** Падежные формы профессии: «продакт-менеджеры», «продакта», «продактом». */
export interface ProfessionForms {
  readonly toBecome: string;
  readonly genitive: string;
  readonly instrumental: string;
}

export interface ProfessionTexts {
  readonly path: string;
  readonly owned: string;
  readonly check: string;
  readonly responses: string;
}

/** B669: тексты пути склоняют профессию; без форм — общие тексты с её названием. */
export function professionTexts(
  target: string,
  forms: ProfessionForms | null | undefined,
): ProfessionTexts {
  // Падежные формы есть только у русского; остальные языки называют профессию как есть.
  if (!forms || !isRussianInterface())
    return {
      path: t('Путь в профессию «{target}»', { target }),
      owned: t('Что уже есть для новой профессии'),
      check: t('Проверка навыков профессии'),
      responses: t('Отклики в новой роли'),
    };
  return {
    path: t('Путь в {toBecome}', { toBecome: forms.toBecome }),
    owned: t('Что уже есть для {genitive}', { genitive: forms.genitive }),
    check: t('Проверка навыков {genitive}', { genitive: forms.genitive }),
    responses: t('Отклики в новой роли'),
  };
}

const key = (value: string): string => value.trim().toLocaleLowerCase('ru');

/** «4 из 9 требований»: сколько частых требований профессии уже есть в профиле. */
export function requirementsMeta(requirements: readonly ProfessionRequirement[]): string {
  const owned = requirements.filter((item) => item.inProfile).length;
  return t('{owned} из {total, plural, one {# требования} other {# требований}}', {
    owned,
    total: requirements.length,
  });
}

/**
 * Общие навыки управления есть почти у любой руководящей роли (B741): по ним
 * COO оказывался «ближе всех» к продакт-менеджеру. В счёт общих требований
 * они не идут.
 */
/* eslint-disable i18n/no-untranslated-text -- названия требований из вакансий, на экране их нет */
const GENERAL_MANAGEMENT = new Set(
  [
    'Управление командой',
    'Управление рисками',
    'Стратегическое планирование',
    'P&L',
    'OKR',
    'KPI',
    'OKR/KPI',
    'Team management',
    'Risk management',
    'Strategic planning',
  ].map(key),
);
/* eslint-enable i18n/no-untranslated-text */

/**
 * Промежуточная роль: роль по профилю с вакансиями, у которой больше всего общих
 * требований с целевой профессией, не считая общих навыков управления. Без общих требований промежуточной роли нет.
 */
export function bridgeRole(
  rows: readonly RoleRow[],
  target: string,
  requirements: readonly ProfessionRequirement[],
): RoleRow | null {
  const wanted = new Set(
    requirements.map((item) => key(item.name)).filter((name) => !GENERAL_MANAGEMENT.has(name)),
  );
  const scored = rows
    .filter((row) => key(row.title) !== key(target) && (row.vacancies ?? 0) > 0)
    .map((row) => ({
      row,
      overlap: row.requirements.filter((name) => wanted.has(key(name))).length,
    }))
    .filter((entry) => entry.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap || (b.row.vacancies ?? 0) - (a.row.vacancies ?? 0));
  return scored[0]?.row ?? null;
}

const thousands = (value: number): number => Math.round(value / 1000);

export function formatFork(min: number, max: number, money?: MoneyDisplay): string {
  const converted = money ? formatRubleRange(min, max, money) : undefined;
  if (converted) return converted;
  return t('{min}–{max} тыс. ₽', { min: thousands(min), max: thousands(max) });
}

export type IncomeShift =
  | { readonly kind: 'lower' | 'higher'; readonly from: number; readonly to: number }
  | { readonly kind: 'same' };

/** Насколько вилка ниже или выше нынешнего дохода, в процентах от него. */
export function incomeShift(min: number, max: number, current: number): IncomeShift {
  const pct = (value: number) => Math.round((Math.abs(current - value) / current) * 100);
  if (max < current) return { kind: 'lower', from: pct(max), to: pct(min) };
  if (min > current) return { kind: 'higher', from: pct(min), to: pct(max) };
  return { kind: 'same' };
}

/** «118 вакансий», «41 вакансия»: число и слово в одной строке. */
export function vacanciesCount(count: number): string {
  return t(
    '{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}',
    { count },
  );
}

/** «Не хватает 2 навыков и одной истории.» — навыки профессии плюс пример из опыта. */
export function missingLine(missing: number): string {
  if (missing <= 0) return t('Не хватает одной истории.');
  return t(
    '{missing, plural, one {Не хватает # навыка и одной истории.} other {Не хватает # навыков и одной истории.}}',
    { missing },
  );
}

/** «от 8 % меньше до 17 % больше, чем сейчас»: вилка относительно нынешнего дохода. */
export function shiftPhrase(min: number, max: number, current: number): string {
  const low = Math.round(((min - current) / current) * 100);
  const high = Math.round(((max - current) / current) * 100);
  if (low >= 0) return t('от {low} % до {high} % больше, чем сейчас', { low, high });
  if (high <= 0) return t('от {low} % до {high} % меньше, чем сейчас', { low: -high, high: -low });
  return t('от {low} % меньше до {high} % больше, чем сейчас', { low: -low, high });
}
