import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { withoutThousands } from '../../i18n/amountInput';
import { isRussianInterface, tightPercent, usesDecimalPoint } from '../../../../shared/i18n/dates';
import type {
  CareerDiaryGoalRiskStatus,
  CareerDiaryGoalSummary,
  CareerDiaryHorizon,
  CareerDiaryValue,
} from '../../../../shared/careerDiary';
import type {
  CareerDiaryGoalArchive,
  CareerDiaryGoalCard,
  CareerDiaryGoalSetter,
  CareerDiaryQuarterTarget,
} from '../../../../shared/careerDiaryCards';
import { longDate as dayMonthLong, shortDate } from './model';

/** Модель экранов «Цели и показатели» (d02, d02a, d02b). */

const STALE_DAYS = 14;
const DAY_MS = 86_400_000;

export const HORIZONS: readonly { readonly value: CareerDiaryHorizon; readonly label: string }[] = [
  { value: 'quarter', label: t('Квартал') },
  { value: 'year', label: t('Год') },
  { value: 'next_quarter', label: t({ id: 'diary.nextQuarter', message: 'Дальше' }) },
];

export const SETTERS: readonly { readonly value: CareerDiaryGoalSetter; readonly label: string }[] =
  [
    { value: 'self', label: t('Вы') },
    { value: 'manager', label: t('Руководитель') },
    { value: 'team', label: t('Команда') },
  ];

export interface RiskTag {
  readonly text: string;
  readonly className: string;
}

const RISK_TAGS: Record<CareerDiaryGoalRiskStatus, RiskTag> = {
  on_track: { text: t('по плану'), className: 'tag ok' },
  planned: { text: t('по плану'), className: 'tag ok' },
  achieved: { text: t('достигнута'), className: 'tag ok' },
  at_risk: { text: t('отстаёт'), className: 'tag part' },
  unknown: { text: t('нет замера'), className: 'tag miss' },
};

export function riskTag(status: CareerDiaryGoalRiskStatus): RiskTag {
  return RISK_TAGS[status];
}

/** «12 декабря», с годом — если не текущий. */
export function longDate(date: string, now: string): string {
  const year = date.slice(0, 4);
  const day = dayMonthLong(date.slice(0, 10));
  if (year === now.slice(0, 4)) return day;
  if (isRussianInterface()) return `${day} ${year}`;
  const withYear = { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' } as const;
  return new Intl.DateTimeFormat(interfaceLocale(), withYear).format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
}

/** ⓘ у цели в архиве: когда убрана и почему. */
export function archiveNote(archive: CareerDiaryGoalArchive, now: string): string {
  const reason = archive.reason.trim();
  const end = /[.!?…]$/u.test(reason) ? '' : '.';
  const cause = `${reason}${end}`;
  return /^\d{4}-\d{2}-\d{2}/u.test(archive.archivedAt)
    ? t('Убрана в архив {day}. Причина: {cause}', { day: longDate(archive.archivedAt, now), cause })
    : t('Убрана в архив. Причина: {cause}', { cause });
}

/** B742 d02: «Вклад кварталов: I — 85 %, II — 88 %» у годовой цели; вклада нет — null. */
export function quarterLine(
  targets: readonly CareerDiaryQuarterTarget[] | null,
  unit: string,
): string | null {
  if (!targets || targets.length === 0) return null;
  const parts = [...targets]
    .sort((a, b) => a.quarter - b.quarter)
    .map((item) => {
      const value = formatValue(item.value);
      return t('{quarter} — {value}', {
        quarter: quarterName(item.quarter),
        value: unit ? withUnit(value, unit) : value,
      });
    });
  return t('Вклад кварталов: {list}', { list: parts.join(', ') });
}

/**
 * B645 d02: на вкладке «Квартал» годовая цель показывает цель этого квартала — «из 85 % в I кв.».
 * Год цели ещё не начался — первый квартал, уже прошёл — последний. Вклада по кварталу нет — null.
 */
export function quarterTargetText(card: CareerDiaryGoalCard, now: string): string | null {
  const targets = card.details.quarterTargets;
  if (card.horizon !== 'year' || !targets || targets.length === 0) return null;
  const goalYear = card.dueDate.slice(0, 4);
  const nowYear = now.slice(0, 4);
  const current = Math.floor((Number(now.slice(5, 7)) - 1) / 3) + 1;
  const quarter = nowYear < goalYear ? 1 : nowYear > goalYear ? 4 : current;
  const target = targets.find((item) => item.quarter === quarter);
  if (!target) return null;
  return t('из {target} в {quarter} кв.', {
    target: formatValue(target.value, card.unit),
    quarter: quarterName(quarter),
  });
}

/** «IV»; «Q4» в английском и немецком, «T4» в испанском, португальском и французском. */
function quarterName(quarter: number): string {
  if (isRussianInterface()) return ['I', 'II', 'III', 'IV'][quarter - 1] ?? '';
  return `${/^(?:en|de)/u.test(interfaceLocale()) ? 'Q' : 'T'}${quarter}`;
}

/** «85 %»; в английском и бразильском знак процента стоит вплотную. */
function withUnit(value: string, unit: string): string {
  return unit === '%' && tightPercent() ? `${value}%` : `${value} ${unit}`;
}

/** «IV квартал 2026». */
export function quarterLabel(day: string): string {
  const month = Number(day.slice(5, 7));
  return t('{quarter} квартал {year}', {
    quarter: quarterName(Math.floor((month - 1) / 3) + 1),
    year: day.slice(0, 4),
  });
}

/** «директор · договорились 12 декабря · до 29 января». */
export function goalByline(card: CareerDiaryGoalCard, now: string, yearGoalYear = false): string {
  const who = SETTERS.find((setter) => setter.value === card.details.setBy)?.label ?? t('Вы');
  const parts = [who.toLowerCase()];
  if (card.details.agreedOn) parts.push(t('договорились {date}', { date: longDate(card.details.agreedOn, now) }));
  // 390 (B821): у годовой цели год в сроке виден и в текущем году.
  const dueNow = yearGoalYear && card.horizon === 'year' ? '' : now;
  parts.push(t('до {date}', { date: longDate(card.dueDate, dueNow) }));
  return parts.join(' · ');
}

export function formatValue(value: CareerDiaryValue, unit = ''): string {
  if (typeof value === 'boolean') return value ? t('сделано') : t('не сделано');
  if (typeof value === 'number') {
    const text = usesDecimalPoint() ? String(value) : String(value).replace('.', ',');
    return unit === '%' ? withUnit(text, unit) : text;
  }
  return value;
}

/** Введённое число с точкой: «2,5» → «2.5»; в английском «1,000» — тысяча, а не единица. */
export function decimalText(raw: string): string {
  return (usesDecimalPoint() ? withoutThousands(raw) : raw).replace(',', '.');
}

/** Показатели цели: у старой цели без разбиения показатель — она сама. */
export function indicatorsOf(card: CareerDiaryGoalCard): readonly CareerDiaryGoalSummary[] {
  return card.indicators.length > 0 ? card.indicators : [card];
}

/** Единица часто уже в названии («Срок релиза, дней») — второй раз её не дописываем. */
export function labelWithUnit(label: string, unit: string): string {
  const text = label.trim();
  // «Закрыто вакансий» с единицей «вакансий» не повторяет слово.
  if (!unit || text.endsWith(`, ${unit}`) || text.endsWith(` ${unit}`)) return label;
  return `${label}, ${unit}`;
}

export interface IndicatorView {
  readonly id: string;
  readonly title: string;
  /** Значение замера или «не внесено». */
  readonly value: string;
  /** « из 2» или « из 7 и меньше» — с пробелом впереди; пусто, если цель не числовая. */
  readonly target: string;
  readonly sub: string;
}

/** Цель ниже старта (срок, инциденты): как в макете d02 — «5 из 7 и меньше». */
function decreasing(goal: CareerDiaryGoalSummary): boolean {
  return (
    typeof goal.targetValue === 'number' &&
    goal.baselineValue !== null &&
    goal.targetValue < goal.baselineValue
  );
}

/** Хвост после значения в списке: « из 2» или « из 4 и меньше». */
function targetText(goal: CareerDiaryGoalSummary): string {
  if (typeof goal.targetValue !== 'number') return '';
  const target = formatValue(goal.targetValue, goal.unit);
  return decreasing(goal)
    ? ` ${t('из {target} и меньше', { target })}`
    : ` ${t('из {target}', { target })}`;
}

/** Значение и цель на карточке и в истории (B662) — как в списке: «0 из 2» или «9 из 4 и меньше». */
export function valueWithTarget(
  goal: CareerDiaryGoalSummary,
  value: Parameters<typeof formatValue>[0],
): string {
  const shown = formatValue(value, goal.unit);
  if (typeof goal.targetValue !== 'number') return shown;
  const target = formatValue(goal.targetValue, goal.unit);
  return decreasing(goal)
    ? t('{shown} из {target} и меньше', { shown, target })
    : t('{shown} из {target}', { shown, target });
}

export function indicatorView(goal: CareerDiaryGoalSummary): IndicatorView {
  const latest = goal.latestMeasurement;
  const title = goal.unit === '%' ? goal.title : labelWithUnit(goal.title, goal.unit);
  const baseline =
    goal.baselineValue === null
      ? ''
      : ` · ${t('было {was}', { was: formatValue(goal.baselineValue, goal.unit) })}`;
  return {
    id: goal.id,
    title,
    value: latest ? formatValue(latest.value, goal.unit) : t('не внесено'),
    target: latest ? targetText(goal) : '',
    sub: latest
      ? `${shortDate(latest.measuredAt.slice(0, 10))}${baseline}`
      : t('внесите в итоге недели'),
  };
}

/** Самый старый последний замер среди показателей, если он старше двух недель: «3 недели назад». */
export function staleFlag(card: CareerDiaryGoalCard, now: string): string | null {
  if (card.risk.status === 'achieved') return null;
  const dates = indicatorsOf(card)
    .map((goal) => goal.latestMeasurement?.measuredAt.slice(0, 10))
    .filter((date): date is string => Boolean(date));
  if (dates.length === 0) return null;
  const oldest = dates.sort()[0]!;
  const days = Math.floor(
    (Date.parse(`${now}T00:00:00Z`) - Date.parse(`${oldest}T00:00:00Z`)) / DAY_MS,
  );
  if (days < STALE_DAYS) return null;
  const weeks = Math.floor(days / 7);
  return t(
    'Последний замер {weeks, plural, one {# неделю} few {# недели} many {# недель} other {# недели}} назад',
    { weeks },
  );
}

/** «3 показателя». */
export function indicatorCount(count: number): string {
  return t(
    '{count, plural, one {# показатель} few {# показателя} many {# показателей} other {# показателя}}',
    { count },
  );
}

export interface GoalsLead {
  readonly title: string;
  /** Отстающая цель: на неё ведёт главная кнопка «Разобрать». */
  readonly focus: CareerDiaryGoalCard | null;
}

function shortName(card: CareerDiaryGoalCard): string | null {
  return card.details.shortTitle?.trim() || null;
}

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Сводка по коротким названиям: «Найм отстаёт, оборот контейнера идёт по плану»; без них — прежнее правило. */
function behindTitle(
  cards: readonly CareerDiaryGoalCard[],
  behind: readonly CareerDiaryGoalCard[],
): string {
  const names = behind.map(shortName);
  const onTrack = cards.filter((card) => card.risk.status === 'on_track').map(shortName);
  if (names.every((name) => name !== null) && onTrack.slice(0, 1).every((name) => name !== null)) {
    const late = names.join(', ');
    const values = { names: capitalized(late), count: behind.length };
    const first = onTrack[0];
    return first
      ? t(
          '{count, plural, =1 {{names} отстаёт, {first} идёт по плану} other {{names} отстают, {first} идёт по плану}}',
          { ...values, first },
        )
      : t('{count, plural, =1 {{names} отстаёт} other {{names} отстают}}', values);
  }
  return behind.length === 1
    ? t('Отстаёт «{title}»', { title: behind[0]!.title })
    : t(
        '{count, plural, one {Отстают # цель} few {Отстают # цели} many {Отстают # целей} other {Отстают # цели}}',
        { count: behind.length },
      );
}

/** Заголовок вкладки: что отстаёт, иначе «идут по плану». */
export function goalsLead(cards: readonly CareerDiaryGoalCard[]): GoalsLead {
  const behind = cards.filter((card) => card.risk.status === 'at_risk');
  if (behind.length === 0) {
    const unmeasured = cards.filter((card) => card.risk.status === 'unknown').length;
    if (unmeasured === cards.length) return { title: t('Внесите первые замеры'), focus: null };
    return { title: t('Цели идут по плану'), focus: null };
  }
  return { title: behindTitle(cards, behind), focus: behind[0]! };
}
