import { interfaceLocale, t } from '../../../shared/i18n/t';
export const MIN_WAGE_SAMPLE = 8;
const MS_PER_DAY = 86_400_000;
const STALE_THRESHOLD_DAYS = 14;

export interface RoleWageInput {
  readonly sampleSize: number;
  readonly minSalary?: number;
  readonly maxSalary?: number;
}

export interface RoleWageForkResult {
  readonly isCalculated: boolean;
  readonly display: string;
  readonly minFormatted?: string;
  readonly maxFormatted?: string;
  readonly sampleSize: number;
}

function formatThousands(rubles: number): string {
  const thousands = Math.round(rubles / 1000);
  return thousands.toLocaleString(interfaceLocale());
}

export function calculateRoleWageFork(input: RoleWageInput): RoleWageForkResult {
  const { sampleSize, minSalary, maxSalary } = input;

  if (sampleSize < MIN_WAGE_SAMPLE || (!minSalary && !maxSalary)) {
    return {
      isCalculated: false,
      display: t('вилка не считается'),
      sampleSize,
    };
  }

  if (minSalary && maxSalary) {
    const minFormatted = formatThousands(minSalary);
    const maxFormatted = formatThousands(maxSalary);
    return {
      isCalculated: true,
      display: t('{min}–{max} тыс. ₽', { min: minFormatted, max: maxFormatted }),
      minFormatted,
      maxFormatted,
      sampleSize,
    };
  }

  if (minSalary) {
    const minFormatted = formatThousands(minSalary);
    return {
      isCalculated: true,
      display: t('от {min} тыс. ₽', { min: minFormatted }),
      minFormatted,
      sampleSize,
    };
  }

  const maxFormatted = formatThousands(maxSalary!);
  return {
    isCalculated: true,
    display: t('до {max} тыс. ₽', { max: maxFormatted }),
    maxFormatted,
    sampleSize,
  };
}

export function formatVacancyCount(value: number): string {
  return t(
    '{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}',
    { count: value },
  );
}

export function isMarketSampleStale(
  observedAtIso: string,
  referenceDate: Date = new Date(),
): boolean {
  const observedMs = new Date(observedAtIso).getTime();
  if (Number.isNaN(observedMs)) return false;
  const elapsedDays = (referenceDate.getTime() - observedMs) / MS_PER_DAY;
  return elapsedDays > STALE_THRESHOLD_DAYS;
}
