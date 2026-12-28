import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import './sheet.css';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { withoutThousands } from '../../../i18n/amountInput';
import { conditionsPath } from '../../career/careerPaths';
import { Icon, Link, type IconName } from '../../kit';
import { vacanciesWord } from '../format';
import type { MoneyCurrency } from '../format';
import type { FilterOption } from './filterOptions';
import { currencyOptions, REMOTE_LOCATION, toggleValue, type DateId, filterCurrency } from './filterModel';
import { DEFAULT_LIST_SORT, type SortState } from './sortModel';
import { matchesRemoteFrom, placeSide, type RemoteFrom, type WhereId } from './whereModel';
import type { FilterSheetProps } from './FilterSheet';
import { useHhOffered } from '../../profile/hhOffer';

const SORTS: ReadonlyArray<{ readonly label: string; readonly sort: SortState }> = [
  { label: t('С большим совпадением'), sort: DEFAULT_LIST_SORT },
  { label: t('С большей зарплатой'), sort: { key: 'money', dir: 'desc' } },
  { label: t('Новые'), sort: { key: 'date', dir: 'desc' } },
];
const DATES: ReadonlyArray<{ readonly id: DateId; readonly label: string }> = [
  { id: 'today', label: t('Сегодня') },
  { id: '7', label: t('За неделю') },
  { id: '30', label: t('За месяц') },
];
const FORMATS = [
  { id: 'office', label: t('На месте') },
  { id: 'hybrid', label: t('Гибрид') },
] as const;
const TILES: ReadonlyArray<{
  readonly id: WhereId;
  readonly label: string;
  readonly icon: IconName;
}> = [
  { id: 'ru', label: t('В России'), icon: 'pin' },
  { id: 'remote', label: t('Удалённо'), icon: 'devices' },
  { id: 'abroad', label: t('За рубежом'), icon: 'plane' },
];
const CITY_COUNT = 3;
const TOP_ROLES = 3;
const NEXT_ROLES = 2;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="vw-grp">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}

function Chip(props: { pressed: boolean; onClick: () => void; children: ReactNode; count?: number | undefined }) {
  return (
    <button className="vw-chip" type="button" aria-pressed={props.pressed} onClick={props.onClick}>
      {props.children}
      {props.count === undefined ? null : <span className="vw-cn">{props.count}</span>}
    </button>
  );
}

/** Сумма чисел мест одной стороны; пока чисел нет (подборка читается) — `undefined`. */
function sideCount(places: readonly FilterOption[], id: WhereId): number | undefined {
  if (places.some((place) => place.count === undefined)) return undefined;
  if (id === 'remote') return places.find((place) => place.id === REMOTE_LOCATION)?.count ?? 0;
  return places.filter((place) => place.id !== REMOTE_LOCATION && placeSide(place.id) === id).reduce((sum, place) => sum + (place.count ?? 0), 0);
}

function Cities({ filters, options, onChange, loaded }: FilterSheetProps) {
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const cities = options.locations.filter((place) => place.id !== REMOTE_LOCATION);
  const chosen = filters.locations;
  const needle = query.trim().toLocaleLowerCase('ru-RU');
  const shown = needle ? cities.filter((city) => city.label.toLocaleLowerCase('ru-RU').includes(needle)).slice(0, 8) : cities.filter((city, index) => index < CITY_COUNT || chosen.includes(city.id));
  const reloc = loaded.complete ? loaded.items.filter((item) => item.cluster.companyFeatures?.relocation === true).length : loaded.server?.relocation;
  return (
    <>
      <span className="vw-sub">{t('Города')}</span>
      <div className="vw-chips">
        {shown.map((city) => (
          <Chip key={city.id} pressed={chosen.includes(city.id)} count={city.count} onClick={() => onChange({ ...filters, locations: toggleValue(chosen, city.id) })}>
            {city.label}
          </Chip>
        ))}
        <Chip
          pressed={filters.reloc}
          count={reloc}
          onClick={() => onChange({ ...filters, reloc: !filters.reloc })}
        >
          {t('С переездом')}
        </Chip>
        {cities.length > CITY_COUNT ? (
          <button className="vw-chip is-add" type="button" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            <Icon name="plus" />
            {t('Город')}
          </button>
        ) : null}
      </div>
      {adding ? (
        <input
          className="vw-input"
          aria-label={t('Найти город')}
          placeholder={t('Найти город')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      ) : null}
    </>
  );
}

function Where(props: FilterSheetProps) {
  const { filters, options, onChange } = props;
  const where = filters.where ?? [];
  // B845: Россия «своя страна» там же, где предлагаем hh.ru; выбранное остаётся, чтобы снять.
  const russia = useHhOffered();
  const tiles = TILES.filter((tile) => tile.id === 'remote' || russia || where.includes(tile.id));
  // Пока подборка не дочитана, число у «откуда работаете» — с сервера по всей выдаче.
  const remote = props.loaded.items.filter((item) => item.cluster.isRemote);
  const count = (id: RemoteFrom) => (props.loaded.complete ? remote.filter((item) => matchesRemoteFrom(item, id)).length : props.loaded.server?.remoteFrom?.[id]);
  const from = (id: RemoteFrom, label: string) => (
    <Chip pressed={filters.remoteFrom === id} count={count(id)} onClick={() => onChange({ ...filters, remoteFrom: filters.remoteFrom === id ? undefined : id })}>
      {label}
    </Chip>
  );
  return (
    <Group title={t('Где работать')}>
      <div className="vw-tiles">
        {tiles.map((tile) => {
          const count = sideCount(options.locations, tile.id);
          return (
            <button
              key={tile.id}
              className="vw-tile"
              type="button"
              aria-pressed={where.includes(tile.id)}
              onClick={() => onChange({ ...filters, where: toggleValue(where, tile.id) as readonly WhereId[] })}
            >
              <Icon name={tile.icon} />
              <span className="vw-tile-t">{tile.label}</span>
              <span className="vw-tile-n">{count === undefined ? ' ' : `${count} ${vacanciesWord(count)}`}</span>
              <Icon name="check" className="vw-tile-c" />
            </button>
          );
        })}
      </div>
      <Cities {...props} />
      <span className="vw-sub">{t('Удалённо, откуда работаете')}</span>
      <div className="vw-chips">
        {russia || filters.remoteFrom === 'ru' ? from('ru', t('Из России')) : null}
        {from('any', t('Из любой страны'))}
      </div>
    </Group>
  );
}

function Roles({ filters, options, onChange }: FilterSheetProps) {
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const needle = query.trim().toLocaleLowerCase('ru-RU');
  const found = needle ? options.roles.filter((role) => role.label.toLocaleLowerCase('ru-RU').includes(needle)) : options.roles;
  const top = found.slice(0, TOP_ROLES);
  const rest = found.slice(TOP_ROLES);
  const shown = all || needle ? rest : rest.filter((role, index) => index < NEXT_ROLES || filters.roles.includes(role.id));
  const chip = (role: FilterOption) => (
    <Chip key={role.id} pressed={filters.roles.includes(role.id)} count={role.count} onClick={() => onChange({ ...filters, roles: toggleValue(filters.roles, role.id) })}>
      {role.label}
    </Chip>
  );
  return (
    <Group title={t('Роли')}>
      <input
        className="vw-input"
        aria-label={t('Найти роль')}
        placeholder={t('Найти роль')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {top.length > 0 ? (
        <>
          <p className="vw-sub">{t('Частые')}</p>
          <div className="vw-chips">{top.map(chip)}</div>
        </>
      ) : null}
      {rest.length > 0 ? (
        <>
          <p className="vw-sub">{t('Остальные')}</p>
          <div className="vw-chips">
            {shown.map(chip)}
            {rest.length > shown.length ? (
              <button className="vw-chip is-add" type="button" onClick={() => setAll(true)}>
                {t('Показать ещё {step}', { step: rest.length - shown.length })}
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </Group>
  );
}

const grouped = (amount: number): string =>
  amount.toLocaleString(interfaceLocale()).replace(/\s/gu, ' ');

/** Фильтр считает тысячами. В рублях «250» — это уже тысячи, в другой валюте сумма всегда полная. */
export function thousandsOf(amount: number, currency: MoneyCurrency): number {
  return filterCurrency(currency) === 'RUB' && amount < 10_000 ? amount : amount / 1000;
}

function CurrencySelect(props: {
  value: MoneyCurrency;
  onPick: (currency: MoneyCurrency) => void;
}) {
  return (
    <select
      className="vw-input"
      aria-label={t('Валюта')}
      value={props.value}
      onChange={(event) => props.onPick(event.target.value as MoneyCurrency)}
    >
      {currencyOptions(props.value).map((option) => (
        <option key={option.code} value={option.code}>
          {option.code === 'ORIG' ? option.label.toLowerCase() : option.label}
        </option>
      ))}
    </select>
  );
}

function Money({ filters, currency, onChange, onCurrency }: FilterSheetProps) {
  const id = useId();
  const [text, setText] = useState(filters.moneyFrom === null ? '' : grouped(filters.moneyFrom * 1000));
  const [bad, setBad] = useState(false);
  const edit = (value: string) => {
    setText(value);
    const digits = withoutThousands(value);
    const valid = /^\d*$/u.test(digits);
    setBad(!valid);
    if (!valid) return;
    onChange({ ...filters, moneyFrom: digits === '' ? null : thousandsOf(Number(digits), currency) });
  };
  // «250» в рублях и в долларах — разные суммы: смена валюты перечитывает введённое.
  const pick = (next: MoneyCurrency) => {
    onCurrency(next);
    const digits = withoutThousands(text);
    if (/^\d+$/u.test(digits))
      onChange({ ...filters, moneyFrom: thousandsOf(Number(digits), next) });
  };
  // «Сбросить фильтры» при открытом листе очищает и поле.
  useEffect(() => {
    if (filters.moneyFrom !== null) return;
    setText('');
    setBad(false);
  }, [filters.moneyFrom]);
  return (
    <div className="vw-grp">
      <label htmlFor={id}>{t('Деньги от, в месяц')}</label>
      <div className="vw-pay">
        <input
          id={id}
          className="vw-input"
          inputMode="numeric"
          value={text}
          aria-invalid={bad || undefined}
          onChange={(event) => edit(event.target.value)}
        />
        <CurrencySelect value={currency} onPick={pick} />
      </div>
      {bad ? (
        <p className="va-err" role="alert">
          <Icon name="warn" />
          {t('Введите число')}
        </p>
      ) : null}
      <Link className="btn is-quiet vw-cond" to={conditionsPath()}>
        {t('Открыть условия поиска')}
      </Link>
    </div>
  );
}

function HideGroup({ filters, onChange, hiddenMuted, onMuteHidden }: FilterSheetProps) {
  return (
    <Group title={t('Скрыть')}>
      <label className="vw-check">
        <input
          type="checkbox"
          checked={filters.hideApplied === true}
          onChange={(event) => onChange({ ...filters, hideApplied: event.target.checked })}
        />
        {t('Где уже откликнулись')}
      </label>
      <label className="vw-check">
        <input
          type="checkbox"
          checked={hiddenMuted}
          onChange={(event) => onMuteHidden(event.target.checked)}
        />
        {t('Скрытые мной')}
      </label>
    </Group>
  );
}

/** Содержимое широкого листа фильтров (g15). */
export function WideSheetBody(props: FilterSheetProps) {
  const { filters, onChange, sort, onSetSort } = props;
  return (
    <div className="vt-sheet-body vw-sheet-b">
      <Group title={t('Сначала')}>
        <div className="vw-chips">
          {SORTS.map((entry) => (
            <Chip key={entry.label} pressed={sort.key === entry.sort.key && sort.dir === entry.sort.dir} onClick={() => onSetSort(entry.sort)}>
              {entry.label}
            </Chip>
          ))}
        </div>
      </Group>
      <Where {...props} />
      <Roles {...props} />
      <Group title={t('Формат')}>
        <div className="vw-chips">
          {FORMATS.map((format) => (
            <Chip key={format.id} pressed={filters.formats.includes(format.id)} onClick={() => onChange({ ...filters, formats: toggleValue(filters.formats, format.id) })}>
              {format.label}
            </Chip>
          ))}
        </div>
      </Group>
      <Money {...props} />
      <Group title={t('Опубликована')}>
        <div className="vw-chips">
          {DATES.map((date) => (
            <Chip key={date.id} pressed={filters.date === date.id} onClick={() => onChange({ ...filters, date: filters.date === date.id ? 'any' : date.id })}>
              {date.label}
            </Chip>
          ))}
        </div>
      </Group>
      <HideGroup {...props} />
    </div>
  );
}
