import { t } from '../../../../../shared/i18n/t';
import { clusterLocations } from '../../../../../shared/clusterLocations';
import { groupIds } from '../cityChoice';
import type { CurrencyRates } from '../../../../../shared/currencyRates';
import { workFormatLabel, type VacancyWorkFormat } from '../../../../../shared/vacancyWorkFormat';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import type { VacanciesScreenState } from '../../../vacancies/vacanciesScreenState';
import {
  filterByScreenState,
  normalizeSalaryCurrency,
  vacancyFormat,
} from '../../../vacancies/vacancyScreenCriteria';
import { placeLabel } from '../../../i18n/placeLabel';
import type { ServerMoney, ServerPlaces } from '../b640Api';
import type { MoneyCurrency } from '../format';
import { roleLabel, type RoleTitlesRu } from '../../career/roleLabel';
import { matchesRemoteFrom, matchesWhere, type RemoteFrom, type WhereId } from './whereModel';
import { fallbackCurrency, showsCurrency } from '../../account/fallbackCurrency';

export type FilterKind = 'roles' | 'locations' | 'formats' | 'money' | 'dates';
export type DateId = 'any' | 'today' | '7' | '30' | '90';

export const FILTER_KINDS: ReadonlyArray<{
  readonly kind: FilterKind;
  readonly name: string;
  readonly search: string;
}> = [
  { kind: 'roles', name: t('Роли'), search: t('роли') },
  { kind: 'locations', name: t('Локации'), search: t('локации') },
  { kind: 'formats', name: t('Формат'), search: t('формат') },
  { kind: 'money', name: t('Деньги'), search: t('деньги') },
  { kind: 'dates', name: t('Дата'), search: t('дату') },
];

export const DATE_OPTIONS: ReadonlyArray<{
  readonly id: DateId;
  readonly label: string;
  readonly days?: number;
}> = [
  { id: 'any', label: t('Любая') },
  { id: 'today', label: t('сегодня'), days: 0 },
  { id: '7', label: t('7 дней'), days: 7 },
  { id: '30', label: t('30 дней'), days: 30 },
  { id: '90', label: t('90 дней'), days: 90 },
];

export const FORMAT_IDS: readonly VacancyWorkFormat[] = ['remote', 'hybrid', 'office'];
/** Значение «Локаций» для удалённых вакансий. */
// eslint-disable-next-line i18n/no-untranslated-text -- значение фильтра, подпись даёт placeLabel
export const REMOTE_LOCATION = 'Удалённо';

export const CURRENCY_OPTIONS: ReadonlyArray<{
  readonly code: MoneyCurrency;
  readonly label: string;
  readonly aria?: string;
}> = [
  { code: 'RUB', label: '₽', aria: t('рубли') },
  { code: 'USD', label: '$', aria: t('доллары') },
  { code: 'EUR', label: '€', aria: t('евро') },
  { code: 'AED', label: 'AED', aria: t('дирхамы') },
  { code: 'ORIG', label: t('Как в вакансии') },
];

/** B845: список валют для переключателя; выбранный ₽ не пропадает. */
export function currencyOptions(current: MoneyCurrency): typeof CURRENCY_OPTIONS {
  return CURRENCY_OPTIONS.filter((option) => showsCurrency(option.code, current));
}

export interface ListFilters {
  readonly roles: readonly string[];
  readonly locations: readonly string[];
  readonly formats: readonly string[];
  readonly reloc: boolean;
  /** Порог «Зарплата от» в тысячах; `null` — не задан. */
  readonly moneyFrom: number | null;
  readonly date: DateId;
  /** Плитки «Где работать» широкого листа фильтров. */
  readonly where?: readonly WhereId[];
  readonly remoteFrom?: RemoteFrom;
  /** «Скрыть: где уже откликнулись». */
  readonly hideApplied?: boolean;
}

export const EMPTY_FILTERS: ListFilters = {
  roles: [],
  locations: [],
  formats: [],
  reloc: false,
  moneyFrom: null,
  date: 'any',
};

export function formatLabel(id: string): string {
  return workFormatLabel(id as VacancyWorkFormat) ?? id;
}

export function dateLabel(id: DateId): string {
  return DATE_OPTIONS.find((option) => option.id === id)?.label ?? t('Любая');
}

/** «Как в вакансии» порог считает в рублях по-русски и в долларах в остальных языках (B845). */
export function filterCurrency(currency: MoneyCurrency): Exclude<MoneyCurrency, 'ORIG'> {
  return currency === 'ORIG' ? fallbackCurrency() : currency;
}

export function currencySymbol(currency: MoneyCurrency): string {
  const unit = filterCurrency(currency);
  if (unit === 'RUB') return '₽';
  return unit === 'USD' ? '$' : unit === 'EUR' ? '€' : 'AED';
}

function currencyWord(currency: MoneyCurrency): string {
  return CURRENCY_OPTIONS.find((option) => option.code === currency)?.label ?? '₽';
}

/** «от 250 тыс. ₽». */
function moneyFromLabel(thousands: number, currency: MoneyCurrency): string {
  return t('от {thousands} тыс. {sign}', { thousands, sign: currencySymbol(currency) });
}

/** Подпись кнопки фильтра (`label_of` макета). */
export function labelOf(kind: FilterKind, filters: ListFilters, currency: MoneyCurrency): string {
  const name = FILTER_KINDS.find((entry) => entry.kind === kind)?.name ?? '';
  if (kind === 'money') {
    return filters.moneyFrom === null
      ? `${name} · ${currencyWord(currency)}`
      : `${name} · ${moneyFromLabel(filters.moneyFrom, currency)}`;
  }
  if (kind === 'dates') return filters.date === 'any' ? name : `${name} · ${dateLabel(filters.date)}`;
  if (kind === 'roles') {
    return filters.roles.length === 0
      ? t('Все роли')
      : t('Роли: выбрано {count}', { count: filters.roles.length });
  }
  const count = kind === 'locations' ? filters.locations.length : filters.formats.length + Number(filters.reloc);
  return count > 0 ? `${name} · ${count}` : name;
}

/** Число в «Фильтры · N» на 390: выбранные значения, дата — всегда одно значение. */
export function activeCount(filters: ListFilters): number {
  return filters.roles.length + filters.locations.length + filters.formats.length + (filters.moneyFrom === null ? 0 : 1) + 1;
}

export interface FilterChip {
  readonly kind: FilterKind;
  readonly id: string;
  readonly label: string;
}

export const CHIP_LIMIT = 3;

export function chipsOf(
  filters: ListFilters,
  currency: MoneyCurrency,
  titlesRu: RoleTitlesRu = {},
): readonly FilterChip[] {
  return [
    ...filters.roles.map((id) => ({ kind: 'roles' as const, id, label: roleLabel(id, titlesRu) })),
    ...filters.locations.map((id) => ({ kind: 'locations' as const, id, label: placeLabel(id) })),
    ...filters.formats.map((id) => ({ kind: 'formats' as const, id, label: formatLabel(id) })),
    ...(filters.moneyFrom === null
      ? []
      : [
          {
            kind: 'money' as const,
            id: 'money',
            label: moneyFromLabel(filters.moneyFrom, currency),
          },
        ]),
    ...(filters.date === 'any'
      ? []
      : [
          {
            kind: 'dates' as const,
            id: 'date',
            label: t('Дата: {dateLabel}', { dateLabel: dateLabel(filters.date) }),
          },
        ]),
  ];
}

/** Условия, которые задаёт только широкий лист фильтров. */
export function hasWideChoice(filters: ListFilters): boolean {
  return (filters.where?.length ?? 0) > 0 || Boolean(filters.remoteFrom) || filters.hideApplied === true;
}

export function hasChosen(filters: ListFilters): boolean {
  return chipsOf(filters, 'RUB').length > 0 || filters.reloc || hasWideChoice(filters);
}

export type BlockerKind = FilterKind | 'reloc' | 'where' | 'applied';

/** Фильтры без одного вида (для «Снять: …»). */
export function withoutKind(filters: ListFilters, kind: BlockerKind): ListFilters {
  switch (kind) {
    case 'where':
      return { ...filters, where: [], remoteFrom: undefined };
    case 'applied':
      return { ...filters, hideApplied: false };
    case 'roles':
      return { ...filters, roles: [] };
    case 'locations':
      return { ...filters, locations: [] };
    case 'formats':
      return { ...filters, formats: [] };
    case 'reloc':
      return { ...filters, reloc: false };
    case 'money':
      return { ...filters, moneyFrom: null };
    default:
      return { ...filters, date: 'any' };
  }
}

export function withoutChip(filters: ListFilters, chip: FilterChip): ListFilters {
  switch (chip.kind) {
    case 'roles':
      return { ...filters, roles: filters.roles.filter((id) => id !== chip.id) };
    case 'locations':
      return { ...filters, locations: filters.locations.filter((id) => id !== chip.id) };
    case 'formats':
      return { ...filters, formats: filters.formats.filter((id) => id !== chip.id) };
    default:
      return withoutKind(filters, chip.kind);
  }
}

export function toggleValue(values: readonly string[], id: string): readonly string[] {
  return values.includes(id) ? values.filter((value) => value !== id) : [...values, id];
}

function observedAt(item: MatchedVacancyItem): number {
  return Date.parse(item.cluster.sources[0]?.observedAt ?? item.cluster.firstObservedAt);
}

function matchesDate(item: MatchedVacancyItem, date: DateId, now: Date): boolean {
  const days = DATE_OPTIONS.find((option) => option.id === date)?.days;
  if (days === undefined) return true;
  const at = observedAt(item);
  if (Number.isNaN(at)) return false;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return at >= start.getTime() - days * 86_400_000;
}

function matchesLocations(item: MatchedVacancyItem, locations: readonly string[]): boolean {
  if (locations.length === 0) return true;
  if (item.cluster.isRemote && locations.includes(REMOTE_LOCATION)) return true;
  return clusterLocations(item.cluster).some((place) => locations.includes(place));
}

function salaryState(filters: ListFilters, currency: MoneyCurrency): VacanciesScreenState {
  const base: VacanciesScreenState = { roles: [], regions: [], remoteOnly: false };
  if (filters.moneyFrom === null) return base;
  return {
    ...base,
    salaryMinimum: filters.moneyFrom * 1000,
    // B645 s07: a vacancy without a salary stays in the list as «не указана», as in the mockup.
    includeMissingSalary: true,
    salaryCurrency: normalizeSalaryCurrency(filterCurrency(currency)),
  };
}

/**
 * B765 (B645 s07): «Зарплата от» в серверном порядке режет и считает сервер — то же правило, что у
 * клиента (shared/monthlySalaryMinimum), и «Показать N» знает число сразу. Без порога — `null`.
 */
export function serverMoney(filters: ListFilters, currency: MoneyCurrency): ServerMoney | null {
  if (filters.moneyFrom === null) return null;
  return { from: filters.moneyFrom * 1000, currency: filterCurrency(currency) };
}

/** «Где» для сервера (B850): города без «Удалённо», признаки удалёнки и переезда; без них — `null`. */
export function serverPlaces(filters: ListFilters): ServerPlaces | null {
  const where = filters.where ?? [];
  if (filters.locations.length === 0 && where.length === 0 && !filters.remoteFrom && !filters.reloc) return null;
  return {
    places: filters.locations.filter((place) => place !== REMOTE_LOCATION),
    remote: filters.locations.includes(REMOTE_LOCATION),
    ...(where.length > 0 ? { where } : {}),
    ...(filters.remoteFrom ? { remoteFrom: filters.remoteFrom } : {}),
    ...(filters.reloc ? { relocation: true } : {}),
  };
}

/** Фильтры, которые считает клиент по загруженным строкам; роли читает сервер. */
export function applyFilters(
  items: readonly MatchedVacancyItem[],
  filters: ListFilters,
  context: {
    readonly currency: MoneyCurrency;
    readonly rates?: CurrencyRates;
    readonly now: Date;
    /** Вакансии с отправленным откликом — для «Скрыть: где уже откликнулись». */
    readonly appliedIds?: ReadonlySet<string>;
    /** «Где» уже срезал сервер (B850): число строк и число сервера не расходятся. */
    readonly serverCut?: boolean;
  },
): MatchedVacancyItem[] {
  const byMoney = filterByScreenState(items, salaryState(filters, context.currency), context.now.toISOString(), context.rates);
  return byMoney.filter(
    (item) =>
      (context.serverCut === true || matchesLocations(item, filters.locations)) &&
      (filters.formats.length === 0 || filters.formats.includes(vacancyFormat(item))) &&
      (context.serverCut === true || !filters.reloc || item.cluster.companyFeatures?.relocation === true) &&
      (context.serverCut === true || (matchesWhere(item, filters.where ?? []) && matchesRemoteFrom(item, filters.remoteFrom))) &&
      !(filters.hideApplied && groupIds(item.cluster).some((id) => context.appliedIds?.has(id))) &&
      matchesDate(item, filters.date, context.now),
  );
}

export interface Blocker {
  readonly kind: BlockerKind;
  readonly label: string;
}

/** Одно значение — словами, несколько — числом, как у секций фильтров («Роли · 11»). */
function blockerLabel(one: string, many: string, values: readonly string[]): string {
  return values.length === 1
    ? t('{one} «{value}»', { one, value: values[0] })
    : `${many} · ${values.length}`;
}

function activeKinds(filters: ListFilters, currency: MoneyCurrency, titlesRu: RoleTitlesRu = {}): readonly Blocker[] {
  const roles = filters.roles.map((id) => roleLabel(id, titlesRu));
  return [
    ...(filters.roles.length
      ? [{ kind: 'roles' as const, label: blockerLabel(t('Роль'), t('Роли'), roles) }]
      : []),
    ...(filters.locations.length
      ? [
          {
            kind: 'locations' as const,
            label: blockerLabel(t('Локация'), t('Локации'), filters.locations.map(placeLabel)),
          },
        ]
      : []),
    ...(filters.formats.length
      ? [
          {
            kind: 'formats' as const,
            label: t('Формат «{formats}»', {
              formats: filters.formats.map(formatLabel).join(', '),
            }),
          },
        ]
      : []),
    ...(filters.reloc ? [{ kind: 'reloc' as const, label: t('Релокация') }] : []),
    ...(filters.moneyFrom !== null
      ? [
          {
            kind: 'money' as const,
            label: t('Деньги от {thousands} тыс. {sign}', {
              thousands: filters.moneyFrom,
              sign: currencySymbol(currency),
            }),
          },
        ]
      : []),
    ...(filters.date !== 'any'
      ? [
          {
            kind: 'dates' as const,
            label: t('Дата: {dateLabel}', { dateLabel: dateLabel(filters.date) }),
          },
        ]
      : []),
    ...((filters.where?.length ?? 0) > 0 || filters.remoteFrom
      ? [{ kind: 'where' as const, label: t('Где работать') }]
      : []),
    ...(filters.hideApplied ? [{ kind: 'applied' as const, label: t('Без откликов') }] : []),
  ];
}

/** Фильтры, без которых что-то нашлось бы; если такого нет — все выбранные. */
export function blockersOf(
  items: readonly MatchedVacancyItem[],
  filters: ListFilters,
  context: {
    readonly currency: MoneyCurrency;
    readonly rates?: CurrencyRates;
    readonly now: Date;
    readonly titlesRu?: RoleTitlesRu;
    /** Строки уже срезаны сервером по деньгам и дате: что вернёт их снятие, клиент не видит. */
    readonly serverCut?: boolean;
    readonly appliedIds?: ReadonlySet<string>;
  },
): readonly Blocker[] {
  const active = activeKinds(filters, context.currency, context.titlesRu);
  const unseen = (kind: Blocker['kind']) => kind === 'roles' || (context.serverCut === true && (kind === 'money' || kind === 'dates' || kind === 'locations' || kind === 'where' || kind === 'reloc'));
  const freeing = active.filter((entry) => unseen(entry.kind) || applyFilters(items, withoutKind(filters, entry.kind), context).length > 0);
  return freeing.length > 0 ? freeing : active;
}
