import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import type {
  B640ContactFacets,
  B640ContactLink,
  B640ContactSort,
  B640ContactState,
  B640ContactStatus,
} from '../../../../../shared/b640Contacts';

export type ContactKind = 'company' | 'link' | 'status';

export interface ContactFilters {
  readonly company: readonly string[];
  readonly link: readonly B640ContactLink[];
  readonly status: readonly B640ContactState[];
}

export const EMPTY_FILTERS: ContactFilters = { company: [], link: [], status: [] };

const COMPANY_MAX = 180;

/** B645: «Найти рекрутера» с карточки компании приходит с `?company=<название>` — фильтр с первого запроса. */
export function filtersFromSearch(search: string): ContactFilters {
  const company = new URLSearchParams(search).get('company')?.trim().slice(0, COMPANY_MAX);
  return company ? { ...EMPTY_FILTERS, company: [company] } : EMPTY_FILTERS;
}

export const kindLabels = (): Readonly<Record<ContactKind, string>> => ({
  company: t('Компания'),
  link: t('Связь'),
  status: t('Статус'),
});
export const KINDS: readonly ContactKind[] = ['company', 'link', 'status'];

export const linkLabels = (): Readonly<Record<B640ContactLink, string>> => ({
  direct: t('Знакомы'),
  intro: t('Через знакомого'),
  none: t('Нет общих'),
});
export const stateLabels = (): Readonly<Record<B640ContactState, string>> => ({
  none: t('Не писали'),
  written: t('Писали'),
  replied: t('Ответили'),
});
export const sortOptions = (): ReadonlyArray<{
  readonly id: B640ContactSort;
  readonly label: string;
}> => [
  { id: 'selection', label: t('Сначала: компании из подборки') },
  { id: 'recent', label: t('Сначала: по последнему контакту') },
  { id: 'name', label: t('Сначала: по имени') },
];

export interface ContactChip {
  readonly kind: ContactKind;
  readonly id: string;
  readonly label: string;
}

export const toggleValue = <T,>(list: readonly T[], value: T): readonly T[] =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

export function chipsOf(filters: ContactFilters): readonly ContactChip[] {
  const links = linkLabels();
  const states = stateLabels();
  return [
    ...filters.company.map((id) => ({ kind: 'company' as const, id, label: id })),
    ...filters.link.map((id) => ({ kind: 'link' as const, id, label: links[id] })),
    ...filters.status.map((id) => ({ kind: 'status' as const, id, label: states[id] })),
  ];
}

export function withoutChip(filters: ContactFilters, chip: ContactChip): ContactFilters {
  return { ...filters, [chip.kind]: (filters[chip.kind] as readonly string[]).filter((id) => id !== chip.id) };
}

export const activeCount = (filters: ContactFilters): number => chipsOf(filters).length;

/** Подпись кнопки фильтра: «Компания» или «Компания · 2». */
export function kindLabel(kind: ContactKind, filters: ContactFilters): string {
  const count = filters[kind].length;
  const label = kindLabels()[kind];
  return count > 0 ? t('{label} · {count}', { label, count }) : label;
}

const dayFormat = () =>
  new Intl.DateTimeFormat(interfaceLocale(), {
    day: 'numeric',
    month: '2-digit',
    timeZone: 'Europe/Moscow',
  });

/** Метка статуса в строке: «не писали», «писали 12.11», «ответил». */
export function statusTag(status: B640ContactStatus): {
  readonly cls: string;
  readonly text: string;
} {
  if (status.state === 'replied') return { cls: 'tag ok', text: t('ответил') };
  if (status.state === 'none') return { cls: 'tag', text: t('не писали') };
  const time = status.at ? Date.parse(status.at) : Number.NaN;
  return {
    cls: 'tag part',
    text: Number.isFinite(time)
      ? t('писали {value}', { value: dayFormat().format(new Date(time)) })
      : t('писали'),
  };
}

/** Счётчики статусов после смены у одного контакта. */
export function moveStatusFacets(facets: B640ContactFacets, from: B640ContactState, to: B640ContactState): B640ContactFacets {
  if (from === to) return facets;
  return {
    ...facets,
    status: { ...facets.status, [from]: Math.max(0, facets.status[from] - 1), [to]: facets.status[to] + 1 },
  };
}
