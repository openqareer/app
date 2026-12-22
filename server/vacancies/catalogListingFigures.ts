/**
 * B889: the block «Вакансии … в цифрах» after the list: median salary, the three biggest
 * employers, shares of work formats. Everything is read from the section facts the maintenance
 * process wrote; a figure the data cannot carry (fewer than 30 ranges, fewer than 30 vacancies
 * with a stated format) is left out and the other columns share the width.
 */
import { isRussianInterface, tightPercent } from '../../shared/i18n/dates';
import { interfaceLocale, t } from '../../shared/i18n/t';
import { vacancyWord } from './catalogCopy';
import { escapeHtml } from './catalogHtml';
import type { SectionFacts, SectionMedian } from './catalogSectionFacts';
import type { Names } from './catalogListingNames';

const NBSP = '\u00a0';

const grouped = (value: number): string =>
  value.toLocaleString(interfaceLocale()).replace(/\s/gu, NBSP);

/** «20.12.2026» из `2026-12-20`; на других языках — их запись даты. */
function shortDate(day: string): string {
  const [year, month, date] = day.split('-');
  if (isRussianInterface()) return `${date}.${month}.${year}`;
  return new Intl.DateTimeFormat(interfaceLocale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

function sample(count: number, day: string): string {
  const word = vacancyWord(count);
  return (
    `<p class="n">${grouped(count)}${NBSP}${escapeHtml(word)}, ` +
    `<span class="nb">${shortDate(day)}</span></p>`
  );
}

function half(median: SectionMedian): string {
  // Строка, записанная до появления квартилей, обходится без этой подписи.
  if (typeof median.lower !== 'number' || typeof median.upper !== 'number') return '';
  const range = `${grouped(median.lower)}–${grouped(median.upper)}${NBSP}₽`;
  return `<p class="half">${escapeHtml(t('У половины вакансий'))} <span class="nb">${range}</span></p>`;
}

function medianColumn(facts: SectionFacts, salaryHref: string | null): string {
  const median = facts.median;
  if (!median) return '';
  const value = `${grouped(median.rubPerMonth)}${NBSP}₽`;
  return (
    `<div><h3>${escapeHtml(t('Медиана зарплат'))}</h3>` +
    `<p class="big">${value} <small>${escapeHtml(t('в месяц'))}</small></p>` +
    half(median) +
    (salaryHref
      ? `<a class="lv-link" href="${escapeHtml(salaryHref)}">${escapeHtml(t('Зарплаты по городам'))}</a>`
      : '') +
    `${sample(median.sample, facts.computedOn)}</div>`
  );
}

function companiesColumn(facts: SectionFacts, sectionPath: string): string {
  if (facts.companies.length === 0) return '';
  const rows = facts.companies
    .map((company) => {
      const href = `${sectionPath}?company=${encodeURIComponent(company.name)}`;
      return `<li><a href="${escapeHtml(href)}"><span>${escapeHtml(company.name)}</span><b>${grouped(company.count)}</b></a></li>`;
    })
    .join('');
  return (
    `<div><h3>${escapeHtml(t('Кто больше нанимает'))}</h3><ul>${rows}</ul>` +
    `${sample(facts.open, facts.computedOn)}</div>`
  );
}

function formatsColumn(facts: SectionFacts): string {
  const formats = facts.formats;
  if (!formats) return '';
  const rows: [string, number][] = [
    [t('Удалённо'), formats.remote],
    [t('Гибрид'), formats.hybrid],
    [t('Офис'), formats.office],
  ];
  const items = rows
    .map(([label, count]) => {
      const share = Math.round((count / formats.sample) * 100);
      return (
        `<li><div><span>${escapeHtml(label)}</span><b>${share}${tightPercent() ? '' : NBSP}%</b></div>` +
        `<progress value="${share}" max="100" aria-hidden="true"></progress></li>`
      );
    })
    .join('');
  return (
    `<div><h3>${escapeHtml(t('Как работают'))}</h3><ul>${items}</ul>` +
    `${sample(formats.sample, facts.computedOn)}</div>`
  );
}

/** Заголовок блока: «Вакансии в цифрах», «Вакансии Москвы в цифрах». */
function figuresTitle(names: Names): string {
  return names.placeGen
    ? t('Вакансии {place} в цифрах', { place: names.placeGen })
    : t('Вакансии в цифрах');
}

export function figuresBlock(
  facts: SectionFacts | undefined,
  names: Names,
  sectionPath: string,
  salaryHref: string | null,
): string {
  if (!facts) return '';
  const columns = [
    medianColumn(facts, salaryHref),
    companiesColumn(facts, sectionPath),
    formatsColumn(facts),
  ].filter(Boolean);
  if (columns.length === 0) return '';
  const two = columns.length < 3 ? ' two' : '';
  return (
    `<section class="sa${two}"><h2>${escapeHtml(figuresTitle(names))}</h2>` +
    `<div class="sg3">${columns.join('')}</div></section>`
  );
}
