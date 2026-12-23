import { t } from '../../../../../shared/i18n/t';
import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type { OwnVacancy } from '../../../../../shared/b640OwnVacancy';
import { useCurrencyRates } from '../../../vacancies/useCurrencyRates';
import { usePreferredListCurrency } from '../../account/usePreferredListCurrency';
import type { ApplicationView } from '../../../applications/applicationsApi';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { OWN_VACANCY_ID_PREFIX } from '../../../../../shared/b640OwnVacancy';
import { Link, useToast } from '../../kit';
import { buildNodePath } from '../../routes';
import { groupIds } from '../cityChoice';
import { isSaved, useVacancyLinks, type VacancyLinks } from '../vacancyLinks';
import { CountTitle, LoadErrors, LoadingLine } from './ListParts';
import { SERVER_SORT, nextSort, sortItems, type SortState } from './sortModel';
import { useRowInteractions, type RowInteractions } from './useRowInteractions';
import { TableBlock } from './TableBlock';
import { OwnRows } from './OwnRows';
import { SavedClosed } from './SavedClosed';
import { useOwnVacancies } from './useOwnVacancies';
import { platformBookmarks, useSavedReads } from './savedReads';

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

/** Закладки на два города одной вакансии — одна строка, как в подборке (B879). */
function oneRowPerVacancy(items: readonly MatchedVacancyItem[]): MatchedVacancyItem[] {
  const covered = new Set<string>();
  return items.filter((item) => {
    if (covered.has(item.cluster.id)) return false;
    for (const id of groupIds(item.cluster)) covered.add(id);
    return true;
  });
}

function SavedTop(props: {
  retry: () => void;
  failed: boolean;
  links: VacancyLinks;
  count: number;
  counting: boolean;
  waiting: boolean;
}) {
  const { retry, failed, links, count, counting, waiting } = props;
  return (
    <>
      {count > 0 ? (
        <div className="vl-top">
          {counting ? <LoadingLine /> : <CountTitle count={count} word={SAVED_WORD(count)} />}
        </div>
      ) : null}
      <LoadErrors
        pool={{ refresh: retry }}
        links={links}
        poolFailed={failed}
        poolText={t('Сохранённые вакансии не загрузились')}
      />
      {waiting ? <LoadingLine text={t('Загружаем сохранённые вакансии')} /> : null}
    </>
  );
}

/** Сохранённые вакансии площадок, каждая по своему id: живые — в таблицу, снятые — строкой. */
function useSavedRows(
  links: VacancyLinks,
  hiddenIds: ReadonlySet<string>,
  sortState: SortState | null,
  rates: ReturnType<typeof useCurrencyRates>,
) {
  const bookmarks = useMemo(() => platformBookmarks(links.byCluster), [links.byCluster]);
  const { saved, retry } = useSavedReads(bookmarks);
  const items = useMemo(() => {
    const ready = saved.flatMap(({ read }) =>
      read.state === 'ready' && !hiddenIds.has(read.item.cluster.id) ? [read.item] : [],
    );
    return sortItems(oneRowPerVacancy(ready), sortState ?? SERVER_SORT, rates);
  }, [saved, hiddenIds, sortState, rates]);
  const closedRows = saved.filter(({ read }) => read.state === 'closed');
  return {
    items,
    closedRows,
    retry,
    shown: items.length + closedRows.length,
    reading: saved.some(({ read }) => read.state === 'loading'),
    failed: saved.some(({ read }) => read.state === 'failed'),
  };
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
  readonly items: readonly MatchedVacancyItem[];
  readonly ownSaved: readonly OwnVacancy[];
  readonly removeOwn: (id: string) => void;
  readonly links: VacancyLinks;
  readonly rows: RowInteractions;
  readonly rates: ReturnType<typeof useCurrencyRates>;
  readonly sortState: SortState | null;
  readonly setSortState: Dispatch<SetStateAction<SortState | null>>;
}

function SavedTable({ items, ownSaved, removeOwn, links, rows, rates, sortState, setSortState }: SavedTableProps) {
  const [currency, setCurrency] = usePreferredListCurrency();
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
  const links = useVacancyLinks();
  const rates = useCurrencyRates();
  const rows = useRowInteractions(links);
  const [sortState, setSortState] = useState<SortState | null>(null);
  const { items, closedRows, shown, reading, failed, retry } = useSavedRows(
    links,
    rows.hiddenIds,
    sortState,
    rates,
  );
  const { ownSaved, ownWaiting, removeOwn } = useSavedOwn(links);
  const total = shown + ownSaved.length;
  const loading = total === 0 && (links.loading || reading || ownWaiting);
  const empty = !loading && total === 0 && !failed && !links.failed;
  return (
    <div className="page" data-b640-node="v06s" data-b640-section="vacancies">
      {empty ? <EmptySaved /> : null}
      <section
        className="col vl vt-wrap is-v6"
        {...(reading
          ? { 'aria-label': t('Сохранённые вакансии') }
          : { 'aria-labelledby': 'list-title' })}
      >
        <SavedTop retry={retry} failed={failed} links={links} count={total} counting={reading} waiting={loading} />
        {items.length + ownSaved.length > 0 ? (
          <SavedTable items={items} ownSaved={ownSaved} removeOwn={removeOwn} links={links} rows={rows} rates={rates} sortState={sortState} setSortState={setSortState} />
        ) : null}
        <SavedClosed rows={closedRows} />
      </section>
    </div>
  );
}
