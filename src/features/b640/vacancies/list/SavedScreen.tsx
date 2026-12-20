import { t } from '../../../../../shared/i18n/t';
import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type { OwnVacancy } from '../../../../../shared/b640OwnVacancy';
import { useCurrencyRates } from '../../../vacancies/useCurrencyRates';
import type { ApplicationView } from '../../../applications/applicationsApi';
import { useMatchedPool, type MatchedPool } from '../../../vacancies/useMatchedPool';
import { OWN_VACANCY_ID_PREFIX } from '../../../../../shared/b640OwnVacancy';
import { Link, useToast } from '../../kit';
import { buildNodePath } from '../../routes';
import { type MoneyCurrency } from '../format';
import { groupIds, savedEntry } from '../cityChoice';
import { isSaved, useVacancyLinks, type VacancyLinks } from '../vacancyLinks';
import { CountTitle, LoadErrors, LoadingLine } from './ListParts';
import { SERVER_SORT, nextSort, sortItems, type SortState } from './sortModel';
import { useRowInteractions, type RowInteractions } from './useRowInteractions';
import { TableBlock } from './TableBlock';
import { OwnRows } from './OwnRows';
import { SavedClosed } from './SavedClosed';
import { useOwnVacancies } from './useOwnVacancies';
import { savedMissingFromPool, useSavedBeyondPool } from './savedBeyondPool';

const SAVED_WORD = (count: number): string =>
  t(
    '{count, plural, one {сохранённая вакансия} few {сохранённые вакансии} many {сохранённых вакансий} other {сохранённые вакансии}}',
    { count },
  );

function EmptySaved() {
  return (
    <section className="sv-empty" role="status">
      <b>{t('Сохранённых вакансий нет')}</b>
      <p>{t('Сохраните вакансию закладкой в подборке, и она появится здесь')}</p>
      <Link className="btn is-line" to={buildNodePath('s07')}>
        {t('Перейти в подборку')}
      </Link>
    </section>
  );
}

/** Подборка читается порциями: пока найдены не все сохранённые, число не называем. */
function isCounting(
  pool: MatchedPool,
  links: VacancyLinks,
  hiddenIds: ReadonlySet<string>,
  found: number,
): boolean {
  if (pool.reading !== true || pool.complete) return false;
  const saved = [...links.byCluster].filter(([id, item]) => isSaved(item) && !hiddenIds.has(id));
  return found < saved.length;
}

function useSavedItems(
  pool: MatchedPool,
  links: VacancyLinks,
  hiddenIds: ReadonlySet<string>,
  sortState: SortState | null,
  rates: ReturnType<typeof useCurrencyRates>,
) {
  return useMemo(
    () =>
      sortItems(
        pool.matched.filter(
          (item) =>
            isSaved(savedEntry(links.byCluster, item.cluster)) && !hiddenIds.has(item.cluster.id),
        ),
        sortState,
        rates,
      ),
    [pool.matched, links.byCluster, hiddenIds, sortState, rates],
  );
}

function SavedTop(props: {
  pool: MatchedPool;
  links: VacancyLinks;
  count: number;
  counting: boolean;
  waiting: boolean;
}) {
  const { pool, links, count, counting, waiting } = props;
  return (
    <>
      {count > 0 ? (
        <div className="vl-top">
          {counting ? <LoadingLine /> : <CountTitle count={count} word={SAVED_WORD(count)} />}
        </div>
      ) : null}
      <LoadErrors
        pool={pool}
        links={links}
        poolFailed={pool.failed}
        poolText={t('Сохранённые вакансии не загрузились')}
      />
      {waiting ? <LoadingLine text={t('Загружаем сохранённые вакансии')} /> : null}
    </>
  );
}

/** Сохранённые из подборки плюс те, что в неё не попали: живые читаются карточкой, снятые остаются строкой. */
function useSavedRows(
  pool: MatchedPool,
  links: VacancyLinks,
  hiddenIds: ReadonlySet<string>,
  sortState: SortState | null,
  rates: ReturnType<typeof useCurrencyRates>,
) {
  const poolIds = useMemo(
    () => new Set(pool.matched.flatMap((item) => groupIds(item.cluster))),
    [pool.matched],
  );
  const poolDone = !pool.loading && pool.reading !== true && !pool.failed && !links.loading;
  const beyond = useSavedBeyondPool(savedMissingFromPool(links.byCluster, poolIds), poolDone);
  const extra = useMemo(
    () => beyond.flatMap(({ read }) => (read.state === 'ready' ? [read.item] : [])),
    [beyond],
  );
  const closedRows = beyond.filter(({ read }) => read.state === 'closed');
  const items = useSavedItems(
    { ...pool, matched: [...pool.matched, ...extra] },
    links,
    hiddenIds,
    sortState,
    rates,
  );
  const shown = items.length + closedRows.length;
  const waiting =
    shown === 0 &&
    (pool.loading ||
      pool.reading === true ||
      links.loading ||
      beyond.some(({ read }) => read.state === 'loading'));
  return { items, closedRows, shown, waiting };
}

/** Сохранённые свои вакансии (B843): в подборке их нет, строки даёт список своих. */
function useSavedOwn(links: VacancyLinks) {
  const own = useOwnVacancies();
  const toast = useToast();
  const isMarked = ([id, application]: [string, ApplicationView]) => id.startsWith(OWN_VACANCY_ID_PREFIX) && isSaved(application);
  const removeOwn = (id: string) => {
    own.remove(id).then(
      () => toast.show({ text: t('Удалено') }),
      () => toast.show({ text: t('Не удалось удалить. Попробуйте ещё раз.') }),
    );
  };
  return {
    ownSaved: own.items.filter((item) => isSaved(links.byCluster.get(item.id))),
    // Отметка на своей вакансии есть, а список своих ещё читается.
    ownWaiting: !own.loaded && [...links.byCluster].some(isMarked),
    removeOwn,
  };
}

interface SavedTableProps {
  readonly items: ReturnType<typeof useSavedItems>;
  readonly ownSaved: readonly OwnVacancy[];
  readonly removeOwn: (id: string) => void;
  readonly links: VacancyLinks;
  readonly rows: RowInteractions;
  readonly rates: ReturnType<typeof useCurrencyRates>;
  readonly sortState: SortState | null;
  readonly setSortState: Dispatch<SetStateAction<SortState | null>>;
}

function SavedTable({ items, ownSaved, removeOwn, links, rows, rates, sortState, setSortState }: SavedTableProps) {
  const [currency, setCurrency] = useState<MoneyCurrency>('RUB');
  const env = { currency, rates, noRole: false };
  return (
    <TableBlock
      items={items}
      env={env}
      sort={sortState ?? SERVER_SORT}
      onSort={(key) => setSortState((current) => nextSort(current ?? SERVER_SORT, key))}
      links={links}
      rows={rows}
      rates={rates}
      currency={{ value: currency, onChange: setCurrency }}
      own={<OwnRows items={ownSaved} money={env} links={links} onRemove={removeOwn} />}
    />
  );
}

/** Узел v06s: та же таблица по вакансиям, у которых карточка в стадии «сохранено». */
export function SavedScreen() {
  const pool = useMatchedPool();
  const links = useVacancyLinks();
  const rates = useCurrencyRates();
  const rows = useRowInteractions(links);
  const [sortState, setSortState] = useState<SortState | null>(null);
  const { items, closedRows, shown, waiting } = useSavedRows(
    pool,
    links,
    rows.hiddenIds,
    sortState,
    rates,
  );
  const { ownSaved, ownWaiting, removeOwn } = useSavedOwn(links);
  const total = shown + ownSaved.length;
  const counting = isCounting(pool, links, rows.hiddenIds, items.length + ownSaved.length);
  const loading = total === 0 && (waiting || ownWaiting);
  const empty = !loading && total === 0 && !pool.failed && !links.failed;
  return (
    <div className="page" data-b640-node="v06s" data-b640-section="vacancies">
      {empty ? <EmptySaved /> : null}
      <section
        className="col vl vt-wrap is-v6"
        {...(counting
          ? { 'aria-label': t('Сохранённые вакансии') }
          : { 'aria-labelledby': 'list-title' })}
      >
        <SavedTop pool={pool} links={links} count={total} counting={counting} waiting={loading} />
        {items.length + ownSaved.length > 0 ? (
          <SavedTable items={items} ownSaved={ownSaved} removeOwn={removeOwn} links={links} rows={rows} rates={rates} sortState={sortState} setSortState={setSortState} />
        ) : null}
        <SavedClosed rows={closedRows} />
      </section>
    </div>
  );
}
