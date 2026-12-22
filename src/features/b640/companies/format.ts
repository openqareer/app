import { placeLabel } from '../../i18n/placeLabel';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import type { ApplicationStage } from '../../../../shared/applicationStage';
import { pluralRu, vacanciesWord } from '../vacancies/format';

export { pluralRu };

export const formatCount = (count: number): string =>
  new Intl.NumberFormat(interfaceLocale()).format(count);

export const vacancyWord = vacanciesWord;

export const companyWord = (count: number): string =>
  t('{count, plural, one {компания} few {компании} many {компаний} other {компании}}', { count });

/** «132 компании в подборке» — заголовок списка. */
export function companiesTitle(count: number): string {
  return t(
    '{count, plural, one {компания} few {компании} many {компаний} other {компании}} в подборке',
    { count },
  );
}

/** Буква аватара: первая буква названия без кавычек и знаков. */
export function companyInitial(name: string): string {
  const letter = name.replace(/[^\p{L}\p{N}]/gu, '').charAt(0);
  return letter ? letter.toLocaleUpperCase('ru-RU') : '·';
}

/** «11.11» — дата источника вакансии; чужая строка — пусто. */
export function shortDate(iso: string): string {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return '';
  const date = new Date(time);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}`;
}

/** Подпись ⓘ компании: отрасль и город. */
export function companyAbout(input: {
  readonly industry: string | null;
  readonly location: string | null;
}): string {
  const lines: string[] = [];
  if (input.industry) lines.push(t('Отрасль: {industry}', { industry: input.industry }));
  if (input.location) lines.push(t('Город: {location}', { location: placeLabel(input.location) }));
  return lines.join(' · ');
}

const stageLabels = (): Readonly<Record<ApplicationStage, string>> => ({
  saved: t('Сохранена'),
  applied: t('Отклик отправлен'),
  responded: t('Ответили'),
  interview: t('Интервью'),
  offer: t('Оффер'),
  rejected: t('Отказ'),
  archived: t('В архиве'),
});

/** Статус отклика в строке вакансии компании; без отклика и для «сохранена» — кнопка «Откликнуться». */
export function applicationTag(stage: ApplicationStage | undefined): string | null {
  return stage && stage !== 'saved' ? stageLabels()[stage] : null;
}
