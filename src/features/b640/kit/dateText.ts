import { interfaceLocale, t } from '../../../../shared/i18n/t';

/**
 * B733: дата в кабинете набирается как «дд.мм.гггг», а в API уходит ISO «гггг-мм-дд».
 * B845: порядок и знак между частями задаёт язык интерфейса («12/01/2026» на английском).
 * Нативное поле даты берёт формат из региона системы (в .app с английским регионом —
 * «мм/дд/гггг»), поэтому поле текстовое и разбирается здесь.
 */

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

type DatePart = 'day' | 'month' | 'year';

interface DateShape {
  /** Год во всех языках кабинета стоит последним. */
  readonly order: readonly DatePart[];
  readonly separator: string;
}

function dateShape(): DateShape {
  const parts = new Intl.DateTimeFormat(interfaceLocale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date(0));
  const order = parts.flatMap(({ type }) =>
    type === 'day' || type === 'month' || type === 'year' ? [type] : [],
  );
  return { order, separator: parts.find(({ type }) => type === 'literal')?.value ?? '.' };
}

const GROUP_LIMITS = [2, 2, 4] as const;
const GROUP_PATTERNS = [/^\d{1,2}$/u, /^\d{1,2}$/u, /^\d{4}$/u] as const;

export interface ReadDate {
  /** ISO-день или `''`, если поле пустое либо дата не читается. */
  readonly iso: string;
  readonly error?: string;
}

export function isoToDateText(iso: string): string {
  const match = ISO_DAY.exec(iso);
  if (!match) return '';
  const { order, separator } = dateShape();
  const value: Record<DatePart, string> = { year: match[1]!, month: match[2]!, day: match[3]! };
  return order.map((part) => value[part]).join(separator);
}

function toIso(day: number, month: number, year: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? date.toISOString().slice(0, 10) : null;
}

/** `max` — ISO-день, позже которого дата не принимается. */
export function readDateText(text: string, max?: string): ReadDate {
  const clean = text.trim();
  if (clean === '') return { iso: '' };
  const { order, separator } = dateShape();
  const groups = clean.split(separator);
  const numberOf = (part: DatePart): number => Number(groups[order.indexOf(part)]);
  const whole = groups.length === 3 && groups.every((group, at) => GROUP_PATTERNS[at]!.test(group));
  const iso = whole ? toIso(numberOf('day'), numberOf('month'), numberOf('year')) : null;
  if (!iso) return { iso: '', error: t('Дата в виде дд.мм.гггг') };
  if (max && iso > max) {
    return { iso: '', error: t('Не позже {date}', { date: isoToDateText(max) }) };
  }
  return { iso };
}


/** Точки (или свой знак языка) ставятся сами: лишняя цифра дня или месяца уходит в следующую группу. */
export function formatDateTyping(text: string): string {
  const { separator } = dateShape();
  const groups = text
    .split(separator)
    .map((group) => group.replace(/\D/gu, ''));
  const out: string[] = [];
  let pending = groups.shift() ?? '';
  for (;;) {
    const limit = GROUP_LIMITS[out.length];
    if (out.length < 2 && pending.length > limit) {
      out.push(pending.slice(0, limit));
      pending = pending.slice(limit);
      continue;
    }
    out.push(pending.slice(0, limit));
    if (groups.length === 0 || out.length === GROUP_LIMITS.length) break;
    pending = groups.shift() ?? '';
  }
  return out.join(separator);
}
