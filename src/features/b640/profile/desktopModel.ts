import { isRussianInterface, dayMonth } from '../../../../shared/i18n/dates';
import { placeLabel } from '../../i18n/placeLabel';
import { cityIn } from './cityCases';
import { t } from '../../../../shared/i18n/t';
import { displayYear } from '../../resume/experienceDate';
import type { ResumeExperienceInput } from '../../resume/resumeTypes';


function endYear(entry: ResumeExperienceInput, now: Date): number {
  return entry.current ? now.getFullYear() : Number(displayYear(entry.endDate));
}

/** «2018 – сейчас · 8 лет», «2011–2018 · 7 лет» (макет g08). */
export function desktopYears(entry: ResumeExperienceInput, now: Date): string {
  const from = displayYear(entry.startDate);
  const to = entry.current ? t('сейчас') : displayYear(entry.endDate);
  const dash = entry.current ? ' – ' : '–';
  const range = from && to && from !== to ? `${from}${dash}${to}` : from || to;
  const length = Number(from) && endYear(entry, now) ? endYear(entry, now) - Number(from) : 0;
  return [range, length > 0 ? t('{years, plural, one {# год} few {# года} many {# лет} other {# года}}', { years: length }) : ''].filter(Boolean).join(' · ');
}

/** Стаж в заголовке «Опыт»: от первого года начала до последнего года работы. */
export function desktopTotalYears(experience: readonly ResumeExperienceInput[], now: Date): string {
  const starts = experience.map((entry) => Number(displayYear(entry.startDate))).filter(Boolean);
  const ends = experience.map((entry) => endYear(entry, now)).filter(Boolean);
  if (starts.length === 0 || ends.length === 0) return '';
  const length = Math.max(...ends) - Math.min(...starts);
  return length > 0 ? t('{years, plural, one {# год} few {# года} many {# лет} other {# года}}', { years: length }) : '';
}

/** Город после «в»: по-русски в предложном падеже, на другом языке — его имя там. */
export function cityAfterIn(city: string): string {
  return isRussianInterface() ? (cityIn(city) ?? city) : placeLabel(city);
}

/** «Живу в Москве»; город вне списка остаётся как есть: «Живу в Dubai». */
export function livesIn(city: string): string {
  return t('Живу в {city}', { city: cityAfterIn(city) });
}

const CEFR_RU: Readonly<Record<string, string>> = {
  A1: t('начальный'),
  A2: t('базовый'),
  B1: t('средний'),
  B2: t('выше среднего'),
  C1: t('продвинутый'),
  C2: t('свободный'),
};

/** «B1, средний»; без уровня подписи нет. */
export function languageLevel(level: string | null): string {
  if (!level) return '';
  return CEFR_RU[level] ? `${level}, ${CEFR_RU[level]}` : level;
}

const SHORT_DAY = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Europe/Moscow',
});

/** «сегодня» или «28.11» у резюме под вакансию. */
export function shortDay(iso: string, now: Date): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = SHORT_DAY.format(date);
  if (day === SHORT_DAY.format(now)) return t('сегодня');
  return isRussianInterface() ? day : dayMonth(date, 'short', 'Europe/Moscow');
}
