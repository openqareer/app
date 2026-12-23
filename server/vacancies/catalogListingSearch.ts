/**
 * B889: the search card of a catalog list: «Должность», «Город», «Зарплата от», «Формат работы»
 * and «Найти». On a phone the last two fold into «Фильтры». The page script sends the form to the
 * list of the chosen city and role with `?salary=` and `?format=`; without it the form still
 * works as a plain GET to /vacancies.
 */
import { FORMAT_FILTER_VALUES, type WorkFormat } from '../../shared/workFormat';
import { interfaceLocale, t } from '../../shared/i18n/t';
import { shownWorkFormat } from './catalogLabels';
import { escapeHtml } from './catalogHtml';
import { CURRENCY_SIGN, FILTER_CURRENCY } from './catalogLanguageRegions';
import { catalogLanguage } from './catalogSiteLinks';
import { localizedAmount } from './salaryLabelLocalized';
import type { Names } from './catalogListingNames';
import type { CatalogPage } from './vacancyCatalogPage';

export interface SearchState {
  readonly salary?: number;
  readonly format?: WorkFormat;
  /** B918: название вакансии, по которому отобран список (`?title=`). */
  readonly title?: string;
}

const CHEVRON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6"></path></svg>';
const CHECK =
  '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9.5l3.5 3.5 7.5-8"></path></svg>';

const grouped = (value: number): string =>
  value.toLocaleString(interfaceLocale()).replace(/\s/gu, '\u00a0');

function textBox(kind: 'role' | 'city', page: CatalogPage, names: Names, title?: string): string {
  const label = kind === 'role' ? t('Должность') : t('Город');
  const hint = kind === 'role' ? t('Например, бухгалтер') : t('Например, Москва');
  const list = kind === 'role' ? t('Должности') : t('Города');
  const value = kind === 'role' ? names.roleName : names.placeName;
  const slug = kind === 'role' ? page.listing?.role : page.listing?.place;
  const filled = title
    ? ` value="${escapeHtml(title)}" data-title="${escapeHtml(title)}"`
    : value
      ? ` value="${escapeHtml(value)}"${slug ? ` data-slug="${escapeHtml(slug)}"` : ''}`
      : ` placeholder="${escapeHtml(hint)}"`;
  return (
    `<div class="cat-fld ${kind === 'role' ? 'f1' : 'f2'}"><label for="cat-${kind}">${escapeHtml(label)}</label>` +
    `<input class="cat-in" id="cat-${kind}" data-cat-${kind}${filled} role="combobox" ` +
    `aria-autocomplete="list" aria-expanded="false" aria-controls="cat-${kind}-l" autocomplete="off">` +
    `<ul class="cat-ac" id="cat-${kind}-l" role="listbox" aria-label="${escapeHtml(list)}" hidden></ul></div>`
  );
}

/** Знак валюты фильтра: на русском рубли, на другом языке валюта этого языка. */
function filterSign(): string {
  const code = catalogLanguage();
  return code ? CURRENCY_SIGN[FILTER_CURRENCY[code]]! : '₽';
}

function salaryHint(): string {
  const code = catalogLanguage();
  if (!code) return t('Например, 100 000');
  const example = code === 'en' ? 5000 : code === 'pt-br' ? 8000 : 3000;
  return t('Например, {sum}', { sum: localizedAmount(example, filterSign()) });
}

function salaryBox(id: string, state: SearchState, cls = ''): string {
  const value = state.salary !== undefined ? ` value="${grouped(state.salary)}"` : '';
  return (
    `<div class="cat-fld${cls}"><label for="${id}">${escapeHtml(t('Зарплата от'))}</label>` +
    `<input class="cat-in" id="${id}" data-cat-pay inputmode="numeric" ` +
    `placeholder="${escapeHtml(salaryHint())}" autocomplete="off"${value}></div>`
  );
}

function formatBox(state: SearchState): string {
  const current = state.format ? shownWorkFormat(state.format) : t('Любой');
  const options: [string, string][] = [
    ['', t('Любой')],
    ...FORMAT_FILTER_VALUES.map((value): [string, string] => [value, shownWorkFormat(value)]),
  ];
  const items = options
    .map(
      ([value, label]) =>
        `<li role="option" data-value="${value}" aria-selected="${(state.format ?? '') === value}">${escapeHtml(label)}${CHECK}</li>`,
    )
    .join('');
  return (
    `<div class="cat-fld f4 fl"><label id="cat-fmt-t">${escapeHtml(t('Формат работы'))}</label>` +
    `<button type="button" class="fm" id="cat-fmt" aria-haspopup="listbox" aria-expanded="false" aria-controls="cat-fmt-l" aria-labelledby="cat-fmt-t cat-fmt-v">` +
    `<span id="cat-fmt-v">${escapeHtml(current)}</span>${CHEVRON}</button>` +
    `<ul class="cat-ac" id="cat-fmt-l" role="listbox" aria-labelledby="cat-fmt-t" hidden>${items}</ul></div>`
  );
}

/** Под значением кнопки «Фильтры» на телефоне: «от 100 000 ₽, гибрид». */
function filtersSummary(state: SearchState): string {
  const parts = [
    ...(state.salary !== undefined
      ? [`${t('от')} ${grouped(state.salary)}\u00a0${filterSign()}`]
      : []),
    ...(state.format ? [shownWorkFormat(state.format).toLocaleLowerCase(interfaceLocale())] : []),
  ];
  return parts.join(', ');
}

function phoneFilters(state: SearchState): string {
  const radios = (['', ...FORMAT_FILTER_VALUES] as const)
    .map((value) => {
      const label = value ? shownWorkFormat(value) : t('Любой');
      const checked = (state.format ?? '') === value ? ' checked' : '';
      return `<label><input type="radio" name="fmt-m" value="${value}"${checked}>${escapeHtml(label)}</label>`;
    })
    .join('');
  const open = state.salary !== undefined || state.format !== undefined;
  return (
    `<button type="button" class="flt" aria-expanded="${open}" aria-controls="cat-fp">${escapeHtml(t('Фильтры'))}` +
    `<span class="v">${escapeHtml(filtersSummary(state))}</span>${CHEVRON}</button>` +
    `<div class="fp" id="cat-fp"${open ? '' : ' hidden'}>${salaryBox('cat-pay-m', state)}` +
    `<fieldset><legend>${escapeHtml(t('Формат работы'))}</legend><div class="sg">${radios}</div></fieldset></div>`
  );
}

/** Тексты и адрес для `oq-vacancy-search-11.js`; у русского скрипта они свои. */
function languageData(): string {
  const code = catalogLanguage();
  if (!code) return '';
  const data: Record<string, string> = {
    base: `/${code}/vacancies`,
    locale: interfaceLocale(),
    sign: filterSign(),
    from: t('от'),
    'no-city': t('Такого города нет в каталоге'),
    'show-all': t('Показать все'),
    collapse: t('Свернуть'),
  };
  return Object.entries(data)
    .map(([name, value]) => ` data-${name}="${escapeHtml(value)}"`)
    .join('');
}

export function searchForm(page: CatalogPage, names: Names, state: SearchState = {}): string {
  return (
    `<form class="cat-search k5f" role="search" action="/vacancies" data-cat-search${languageData()}>` +
    textBox('role', page, names, state.title) +
    textBox('city', page, names) +
    salaryBox('cat-pay', state, ' f3') +
    formatBox(state) +
    phoneFilters(state) +
    `<button class="ps-btn is-lg" type="submit">${escapeHtml(t('Найти'))}</button></form>`
  );
}
