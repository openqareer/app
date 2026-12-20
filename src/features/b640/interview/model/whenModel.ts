import { clockTime } from '../../../../../shared/i18n/dates';
import { t } from '../../../../../shared/i18n/t';
import { isoToDateText, readDateText } from '../../kit/dateText';

export type When =
  { readonly ok: true; readonly iso: string } | { readonly ok: false; readonly error: string };

/** День, затем время: «15:00», а на английском ещё и «3:00 PM». */
const WHEN_RE = /^(\S+?),?\s+(\d{1,2}):(\d{2})(?:\s*([ap])\.?m\.?)?$/iu;

/** Образец для поля и ошибки: порядок частей даты и вид времени задаёт язык интерфейса. */
export function whenExample(): string {
  return `${isoToDateText('2026-11-12')} ${clockTime(new Date(2026, 10, 12, 15))}`;
}

const formatError = () => t('Дата и время в виде {example}', { example: whenExample() });

/** Час суток; `null` — такого часа нет («13:00 PM»). */
function hourOf(hour: number, half: string | undefined): number | null {
  if (!half) return hour < 24 ? hour : null;
  if (hour < 1 || hour > 12) return null;
  return (hour % 12) + (half.toLowerCase() === 'p' ? 12 : 0);
}

/** «Когда интервью?»: «дд.мм.гггг чч:мм» по местному времени кандидата; прошедшая дата — ошибка. */
export function parseWhen(
  value: string,
  now: Date,
  /** `held`: «Интервью уже было» — принимается только прошедшая дата. */
  mode: 'upcoming' | 'held' = 'upcoming',
): When {
  const text = value.trim();
  if (!text) return { ok: false, error: t('Укажите дату и время') };
  const match = WHEN_RE.exec(text);
  const day = match ? readDateText(match[1]!).iso : '';
  const hour = match ? hourOf(Number(match[2]), match[4]) : null;
  const minute = Number(match?.[3]);
  if (!day || hour === null || minute > 59) return { ok: false, error: formatError() };
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const when = new Date(year, month - 1, date, hour, minute);
  const past = when.getTime() < now.getTime();
  if (mode === 'held') {
    return past
      ? { ok: true, iso: when.toISOString() }
      : { ok: false, error: t('Эта дата ещё не наступила') };
  }
  if (past) return { ok: false, error: t('Эта дата уже прошла') };
  return { ok: true, iso: when.toISOString() };
}
