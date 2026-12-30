/**
 * B889: the vacancy table of a catalog list. One continuous list, newest first, no groups by day:
 * columns «Вакансия, Компания, Регион, Формат работы, Зарплата, Совпадение». From 1100 px it is a
 * table, below it each row becomes a card. «Показать ещё» is a plain link to the next page; the
 * page script appends its rows in place, so a reader without scripts (and a crawler) walks the
 * same list page by page.
 */
import { workFormatOf } from '../../shared/workFormat';
import { employerLabel, EMPLOYER_NOT_NAMED } from '../../shared/employerLabel';
import { publicEmployerName } from '../../shared/privateEmployer';
import { t } from '../../shared/i18n/t';
import { isRussianInterface } from '../../shared/i18n/dates';
import { shownEmployer, shownWorkFormat } from './catalogLabels';
import { escapeHtml } from './catalogHtml';
import { catalogLanguage, siteHref } from './catalogSiteLinks';
import { salaryPeriods } from './salaryLabelLocalized';
import { catalogPlaceOf } from './vacancyCatalogFacets';
import { placeDisplayName } from './catalogPlaceName';
import type { CatalogEntry } from './vacancyCatalogPage';

export const ARROW =
  '<svg class="lv-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

const NBSP = '\u00a0';
/** Показывается, пока расчёт совпадения не запрошен: пустой круг-значок и подпись кнопки. */
const SPINNER =
  '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="2.4" opacity=".28"></circle><path d="M10 2a8 8 0 0 1 8 8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"></path></svg>';

const notStated = (label: string): string => `<span class="no">${escapeHtml(label)}</span>`;

const pl = (text: string): string => `<span class="pl">${escapeHtml(text)}</span>`;

/** Слова названия по одному: строка рвётся между словами, «Нью-Йорк» остаётся целым. */
const words = (name: string, suffix: string): string[] => {
  const list = name.split(/\s+/u).filter(Boolean);
  return list.map((word, index) => pl(index === list.length - 1 ? word + suffix : word));
};

/** Города вакансии: первые два через «;» и «и ещё N»; название города не разрывается. */
export function regionCell(entry: CatalogEntry): string {
  const parts = (entry.location ?? '')
    .split(/;|\s+or\s+|\s+\/\s+|\s+\|\s+/iu)
    .map((part) => part.trim())
    .filter(Boolean);
  const names: string[] = [];
  for (const part of parts) {
    // Справочные названия русские: на других языках город стоит так, как написал источник.
    const place = isRussianInterface()
      ? catalogPlaceOf({ ...entry, location: part, isRemote: false })
      : null;
    // B912: a place we know is named as in the list's heading; anything else as the source wrote it.
    const published = parts.length > 1 || !isRussianInterface() ? part.split(',')[0] : part;
    const name = place ? placeDisplayName(place.slug, place.label) : (published?.trim() ?? '');
    const shown = name ? name.charAt(0).toUpperCase() + name.slice(1) : '';
    if (shown && !names.includes(shown)) names.push(shown);
  }
  if (names.length === 0) return notStated(t('Не указан'));
  const shown = names
    .slice(0, 2)
    .map((name, index, list) => words(name, index < list.length - 1 ? ';' : ''));
  const more = names.length - 2;
  const tail = more > 0 ? [pl(t('и ещё {count}', { count: more }))] : [];
  return `<span>${[...shown.flat(), ...tail].join(' ')}</span>`;
}

/** Число и знак валюты одной строкой: «150 000 ₽» не рвётся посередине. */
const tight = (value: string): string => value.replace(/\s+/gu, NBSP);

/** «до 250 000 ₽ в месяц»: сумма жирно, период ниже мелко. Каждая граница вилки не разрывается. */
export function salaryCell(label: string | undefined): string {
  const text = label?.trim();
  if (!text) return notStated(t('Не указана'));
  const period = Object.values(salaryPeriods()).find((word) => text.endsWith(` ${word}`));
  const amount = period ? text.slice(0, -period.length - 1) : text;
  const bounds = amount
    .split(/\s+—\s+/u)
    .map((bound) => `<span class="nb">${escapeHtml(tight(bound))}</span>`)
    .join('–');
  return `<b>${bounds}</b>${period ? ` <small>${escapeHtml(period)}</small>` : ''}`;
}

export function formatCell(entry: CatalogEntry): string {
  const format = workFormatOf({
    isRemote: entry.isRemote,
    title: entry.title,
    summary: entry.summary,
    ...(entry.statedWorkFormat ? { statedWorkFormat: entry.statedWorkFormat } : {}),
  });
  return format === 'unknown'
    ? notStated(t('Не указан'))
    : `<span>${escapeHtml(shownWorkFormat(format))}</span>`;
}

function companyCell(entry: CatalogEntry): string {
  return employerLabel(publicEmployerName(entry.company)) === EMPLOYER_NOT_NAMED
    ? notStated(t('Не указана'))
    : `<span>${escapeHtml(shownEmployer(entry.company))}</span>`;
}

/** Ссылка на окно «Узнать совпадение»; без скриптов ведёт на регистрацию. */
function matchButton(entry: CatalogEntry): string {
  const href = siteHref(`/signup?from=catalog&amp;job=${encodeURIComponent(entry.path)}`)!;
  return (
    `<a class="fit" href="${href}" data-match>${SPINNER}` +
    `${escapeHtml(t('Узнать совпадение'))}</a>`
  );
}

function jobData(entry: CatalogEntry): string {
  const meta = [shownEmployer(entry.company), entry.location?.split(',')[0]]
    .filter(Boolean)
    .join(' · ');
  return escapeHtml(
    JSON.stringify({ t: entry.title, m: meta, s: entry.salaryLabel ?? '', h: entry.path }),
  );
}

export function jobRow(entry: CatalogEntry): string {
  const head = (label: string): string => `<i>${escapeHtml(label)}</i>`;
  return (
    `<tr data-job="${jobData(entry)}">` +
    `<td class="c1"><h3><a href="${escapeHtml(entry.path)}">${escapeHtml(entry.title)}</a></h3></td>` +
    `<td class="c2">${head(t('Компания'))}${companyCell(entry)}</td>` +
    `<td class="c3">${head(t('Регион'))}${regionCell(entry)}</td>` +
    `<td class="c4">${head(t('Формат'))}${formatCell(entry)}</td>` +
    `<td class="c5">${head(t('Зарплата'))}<span>${salaryCell(entry.salaryLabel)}</span></td>` +
    `<td class="c6">${matchButton(entry)}</td></tr>`
  );
}

function tableHead(): string {
  const th = (cls: string, label: string): string =>
    `<th scope="col" class="${cls}">${escapeHtml(label)}</th>`;
  return (
    '<colgroup><col class="k1"><col class="k2"><col class="k3"><col class="k4"><col class="k5"><col class="k6"></colgroup>' +
    `<thead><tr>${th('c1', t('Вакансия'))}${th('c2', t('Компания'))}${th('c3', t('Регион'))}` +
    `${th('c4', t('Формат работы'))}${th('c5', t('Зарплата'))}${th('c6', t('Совпадение'))}</tr></thead>`
  );
}

/** Подписи состояний «загружаем» и «не удалось»: скрипт берёт их отсюда, сам он их не знает. */
const FILTER_PARAM = /[?&](?:format|salary|company)=/u;

/**
 * Скрипт сам догружает список под названием, а на других языках — и пустой кусок под фильтром
 * (B928): тогда ему нужны слова про пустой конец.
 */
function statesData(nextPath = ''): string {
  const titled = nextPath.includes('title=');
  const fillsEmpty = catalogLanguage() !== null && FILTER_PARAM.test(nextPath);
  const empty =
    titled || fillsEmpty
      ? ` data-t-empty="${escapeHtml(t('В этом разделе сейчас нет вакансий'))}"` +
        ` data-t-none="${escapeHtml(t('Среди свежих вакансий таких не нашлось'))}"`
      : '';
  return (
    (fillsEmpty ? 'data-fill-empty ' : '') +
    `data-t-loading="${escapeHtml(t('Загружаем…'))}" data-t-more="${escapeHtml(t('Показать ещё'))}" ` +
    `data-t-fail="${escapeHtml(t('Не удалось загрузить вакансии'))}" ` +
    `data-t-fail-hint="${escapeHtml(t('Проверьте интернет и попробуйте ещё раз.'))}" ` +
    `data-t-retry="${escapeHtml(t('Повторить'))}"${empty}`
  );
}

export function jobsTable(entries: readonly CatalogEntry[], nextPath?: string): string {
  const next = nextPath
    ? `<div class="more"><a class="ps-btn" rel="next" data-more href="${escapeHtml(nextPath)}">${escapeHtml(t('Показать ещё'))}</a></div>`
    : '';
  return (
    `<div class="jl" data-jobs ${statesData(nextPath)}><table class="jt">${tableHead()}` +
    `<tbody>${entries.map(jobRow).join('')}</tbody></table></div>${next}`
  );
}

/** Блок «Насколько вам подходит вакансия» на странице вакансии. */
export function matchBlock(entry: CatalogEntry): string {
  const href = siteHref(`/signup?from=catalog&amp;job=${encodeURIComponent(entry.path)}`)!;
  return (
    `<div class="fb" data-job="${jobData(entry)}"><h2>${escapeHtml(t('Насколько вам подходит эта вакансия?'))}</h2>` +
    `<a class="fit" href="${href}" data-match>${escapeHtml(t('Узнать совпадение'))}</a></div>`
  );
}
