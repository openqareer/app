import { t } from '../../../../shared/i18n/t';
/** Разделы трат C06: ежемесячные и разовые, в валюте страны. */
export type CostKey =
  | 'rent'
  | 'utilities'
  | 'food'
  | 'transport'
  | 'insurance'
  | 'education'
  | 'other'
  | 'moving'
  | 'deposit';

export interface CostSection {
  readonly key: CostKey;
  readonly label: string;
  readonly once: boolean;
}

/** Подпись раздела читается при показе: язык кабинета известен только к этому моменту. */
const section = (key: CostKey, once: boolean, text: () => string): CostSection => ({
  key,
  once,
  get label() {
    return text();
  },
});

export const COST_SECTIONS: readonly CostSection[] = [
  section('rent', false, () => t('Жильё')),
  section('utilities', false, () => t('Коммунальные')),
  section('food', false, () => t('Еда и быт')),
  section('transport', false, () => t('Транспорт')),
  section('insurance', false, () => t('Здоровье')),
  section('education', false, () => t('Дети и учёба')),
  section('other', false, () => t('Прочее')),
  section('moving', true, () => t('Переезд, разово')),
  section('deposit', true, () => t('Залог за жильё')),
];

/** Запас на старте: столько месяцев трат. */
export const RESERVE_MONTHS = 3;

export type CostValues = Partial<Record<CostKey, number>>;

export interface Family {
  readonly partner: boolean;
  readonly children: number;
}

const childrenText = (children: number): string =>
  t('{children, plural, one {# ребёнок} few {# ребёнка} many {# детей} other {# ребёнка}}', {
    children,
  });

export function whoLabel(family: Family | null): string {
  if (!family || (!family.partner && family.children === 0)) return t('только вы');
  const kids = family.children > 0 ? childrenText(family.children) : null;
  if (family.partner) return kids ? t('вы, партнёр и {kids}', { kids }) : t('вы и партнёр');
  return t('вы и {kids}', { kids });
}

export const householdOf = (family: Family | null): number =>
  family ? 1 + (family.partner ? 1 : 0) + family.children : 1;

export interface CostsSummary {
  readonly missing: number;
  readonly monthly: number;
  /** Остаётся на жизнь в месяц; только когда заполнены все ежемесячные разделы. */
  readonly remaining: number | null;
  /** Нужно на старте: разовые, залог и запас на RESERVE_MONTHS месяцев; только при всех разделах. */
  readonly startCash: number | null;
}

/** Остаток и старт; раздел «Не про меня» считается заполненным и в сумму не входит. */
export function costsSummary(
  values: CostValues,
  net: number,
  skipped: readonly CostKey[] = [],
): CostsSummary {
  const isSkipped = (section: CostSection) => skipped.includes(section.key);
  const filled = (section: CostSection) => isSkipped(section) || values[section.key] !== undefined;
  const sum = (sections: readonly CostSection[]) =>
    sections.reduce(
      (total, section) => total + (isSkipped(section) ? 0 : (values[section.key] ?? 0)),
      0,
    );
  const monthlySections = COST_SECTIONS.filter((section) => !section.once);
  const onceSections = COST_SECTIONS.filter((section) => section.once);
  const monthly = sum(monthlySections);
  const monthlyDone = monthlySections.every(filled);
  return {
    missing: COST_SECTIONS.filter((section) => !filled(section)).length,
    monthly,
    remaining: monthlyDone ? net - monthly : null,
    startCash:
      monthlyDone && onceSections.every(filled)
        ? sum(onceSections) + RESERVE_MONTHS * monthly
        : null,
  };
}
