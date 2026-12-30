import { t } from '../../../../shared/i18n/t';
import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { listApplicationsPool, type ApplicationView } from '../../applications/applicationsApi';
import { Button, Icon, Link, StatusLine, useIsMobile } from '../kit';
import { useOnReveal } from '../kit/screenActive';
import { buildNodePath } from '../routes';
import { rememberVacancy } from '../shell/vacancyNames';
import { useScreenChrome, useShell } from '../shell/ShellContext';
import { AutomationBar, useAutomationLoad } from './AutomationBar';
import { useResponseMarks } from './data/responseSummaryApi';
import { useManualQueue } from './data/manualQueue';
import { useClosedUnsent } from './data/closedVacancies';
import { useHhChats, type HhChats } from './data/chatForms';
import { useApplicationNotes, type ApplicationNotes } from './data/notesApi';
import { useAsync, type AsyncState } from './data/useAsync';
import {
  DEFAULT_SORT,
  stageChips,
  chipCounts,
  filterRows,
  funnelSummary,
  markAuto,
  sortRows,
  type ListedResponse,
  type SortKey,
  type SortState,
  type StageChip,
} from './model/responseList';
import { buildResponseRow } from './model/responseRow';
import { FunnelStrip, RejectionStrip } from './FunnelStrip';
import { ResponseDetail } from './ResponseDetail';
import { ResponsesTable } from './ResponsesTable';
import { EmptyResponsesMobile, OwnResponseLink, OverviewCard } from './MobileList';
import { SortMenu } from './SortMenu';
import { hasChatBlock } from './ChatBlock';
import { useRepliedIds } from './useRepliedIds';
import { ResponsesTabs } from './ResponsesTabs';
import { RejectionFocus } from './RejectionFocus';

const PAGE_SIZE = 20;

export async function loadResponses(signal: AbortSignal): Promise<readonly ApplicationView[]> {
  return (await listApplicationsPool({}, signal)).items;
}

function nextSort(current: SortState, key: SortKey): SortState {
  if (current.key !== key) return { key, direction: key === 'sent' ? 'desc' : 'asc' };
  return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
}

function EmptyResponses({ nodeCode }: { readonly nodeCode: string }) {
  const mobile = useIsMobile();
  if (mobile) return <EmptyResponsesMobile nodeCode={nodeCode} />;
  return (
    <div className="page" data-b640-node={nodeCode} data-b640-section="responses">
      <section className="col vl-empty-wrap" aria-labelledby="oe-title">
        <div className="vl-empty ot-none" role="status">
          <h2 className="vl-empty-t" id="oe-title">
            {t('Откликов пока нет')}
          </h2>
          <p>{t('Здесь будут все ваши отклики и ответы компаний.')}</p>
          <div className="actions">
            <Link className="btn is-primary" to={buildNodePath('s07')}>
              <Icon name="search" />
              {t('Подобрать вакансии')}
            </Link>
          </div>
          <OwnResponseLink manual />
        </div>
      </section>
    </div>
  );
}

interface ListState {
  readonly state: AsyncState<readonly ApplicationView[]>;
  readonly reload: () => void;
  readonly all: readonly ListedResponse[];
  readonly onChanged: (next: ApplicationView) => void;
  readonly onDeleted: (applicationId: string) => void;
  readonly chats: HhChats;
  readonly notes: ApplicationNotes;
}

function useResponsesList(): ListState {
  const { state, reload, setData } = useAsync(loadResponses, t('Отклики не загрузились.'));
  const marks = useResponseMarks();
  const manual = useManualQueue();
  const onChanged = useCallback(
    (next: ApplicationView) =>
      setData((items) => items.map((item) => (item.id === next.id ? next : item))),
    [setData],
  );
  const onDeleted = useCallback(
    (applicationId: string) =>
      setData((items) => items.filter((item) => item.id !== applicationId)),
    [setData],
  );
  const chats = useHhChats(state.data, onChanged);
  const closed = useClosedUnsent(state.data);
  const all = useMemo<readonly ListedResponse[]>(() => {
    const now = new Date();
    const rows = (state.data ?? []).map((application) => ({
      application,
      row: buildResponseRow(application, now, {
        letterApproved: marks.approvedLetters.has(application.id),
        vacancyClosed: closed.has(application.id),
        resumeOutdated: marks.outdatedResumes.has(application.id),
        drop: marks.drops.get(application.id),
        manual: manual.get(application.id),
        chatForm: chats.forms.get(application.id),
        chat: chats.marks.get(application.id),
      }),
    }));
    return markAuto(rows, marks.auto);
  }, [state.data, marks, manual, closed, chats.forms, chats.marks]);
  const notes = useApplicationNotes();
  useOnReveal(reload);
  // Отклик, открытый из строки, называет вакансию с первого кадра.
  useEffect(() => {
    for (const { application, row } of all) {
      const vacancyId = application.clusterId;
      if (vacancyId)
        rememberVacancy(application.id, { vacancyId, title: row.role, company: row.company });
    }
  }, [all]);
  return { state, reload, all, onChanged, onDeleted, chats, notes };
}

/** Esc сворачивает раскрытый отклик, если не открыто окно или меню. */
function useEscapeToList(active: boolean, navigate: (path: string) => void): void {
  useEffect(() => {
    if (!active) return undefined;
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('.pf-dialog, [aria-haspopup][aria-expanded="true"], details[open]'))
        return;
      navigate(buildNodePath('o01'));
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, navigate]);
}

function RetryLine({ text, onRetry }: { readonly text: string; readonly onRetry: () => void }) {
  return (
    <StatusLine
      state="err"
      text={text}
      action={
        <Button size="sm" onClick={onRetry}>
          {t('Повторить')}
        </Button>
      }
    />
  );
}

interface HeadProps {
  readonly titleId: string;
  readonly total: number;
  readonly counts: Record<StageChip, number>;
  readonly chips: readonly StageChip[];
  readonly onChips: (chips: readonly StageChip[]) => void;
  readonly sort: SortState;
  readonly onSort: (sort: SortState) => void;
  /** Первые дни на 390: стадии без откликов не показываются. */
  readonly onlyFilled: boolean;
}

function ListHead(props: HeadProps) {
  const { titleId, total, counts, chips, onChips, sort, onSort, onlyFilled } = props;
  const shownChips = stageChips().filter(
    (chip) => !onlyFilled || chip.id === 'auto' || counts[chip.id] > 0 || chips.includes(chip.id),
  );
  const mobile = useIsMobile();
  const title = t(
    '{total, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}',
    { total },
  );
  // Первые дни на 390: заголовок стоит под стадиями, в одной строке с сортировкой.
  const inSort = mobile && onlyFilled;
  return (
    <div className="list-head ot-head">
      {inSort ? null : <h2 id={titleId}>{title}</h2>}
      <div className="chips" role="group" aria-label={t('Стадии')}>
        {shownChips.map((chip) => {
          const pressed = chips.includes(chip.id);
          return (
            <button
              className="chip"
              type="button"
              key={chip.id}
              aria-pressed={pressed}
              onClick={() =>
                onChips(pressed ? chips.filter((id) => id !== chip.id) : [...chips, chip.id])
              }
            >
              {chip.id === 'auto' ? chip.label : `${chip.label} · ${counts[chip.id]}`}
            </button>
          );
        })}
      </div>
      <SortMenu
        sort={sort}
        onPick={onSort}
        heading={inSort ? <span id={titleId}>{title}</span> : undefined}
      />
    </div>
  );
}

interface View {
  readonly visible: readonly ListedResponse[];
  readonly total: number;
  readonly left: number;
  readonly limit: number;
  readonly nextId: string | null;
}

/** Спокойный список: новое, ответы компаний, ожидание, ваши шаги, архив (макет B795). */
function calmRank({ row, application }: ListedResponse): number {
  if (row.newMessage !== null) return 0;
  if (application.stage === 'responded') return 1;
  if (application.stage === 'interview' || application.stage === 'offer') return 2;
  if (application.stage === 'archived' || row.shelved) return 5;
  return row.yours ? 4 : 3;
}

function waitingFirst(items: readonly ListedResponse[]): readonly ListedResponse[] {
  return [...items].sort((a, b) => calmRank(a) - calmRank(b));
}

/** У раскрытого отклика своя главная кнопка: тогда в таблице главных нет. */
function leadsItself(item: ListedResponse): boolean {
  const { row, application } = item;
  // Раскрытая переписка: главная кнопка там, а не в соседней строке (макет B795).
  const chat = hasChatBlock(application);
  return Boolean(row.action) || row.remind || application.stage === 'interview' || chat;
}

/** Что показать: отфильтрованные строки порцией; раскрытый отклик виден всегда. */
function buildView(
  all: readonly ListedResponse[],
  opened: ListedResponse | null,
  chips: readonly StageChip[],
  sort: SortState,
  shown: number,
  replied: ReadonlySet<string>,
): View {
  const ranked = sortRows(filterRows(all, chips), sort, replied);
  // Первые дни (макет g20): отправленный и ждущий компанию стоит первым, за ним ваши шаги.
  const sorted = sort === DEFAULT_SORT && isEarly(all) ? waitingFirst(ranked) : ranked;
  const openIndex = opened ? sorted.findIndex((item) => item.row.id === opened.row.id) : -1;
  const pinned = opened && openIndex < 0 ? [opened] : [];
  const limit = Math.max(shown, openIndex + 1);
  return {
    visible: [...pinned, ...sorted.slice(0, limit)],
    total: sorted.length,
    left: sorted.length - Math.min(limit, sorted.length),
    limit,
    // Пока в списке новое сообщение компании, дело — ответить: главной кнопки у строк нет.
    nextId:
      (opened && leadsItself(opened)) || sorted.some((item) => item.row.newMessage !== null)
        ? null
        : (sorted.find((item) => item.row.action && item.row.yours)?.row.id ?? null),
  };
}

interface RowsProps {
  readonly view: View;
  readonly sort: SortState;
  readonly onSort: (sort: SortState) => void;
  readonly opened: ListedResponse | null;
  readonly onToggle: (id: string) => void;
  readonly onChanged: (next: ApplicationView) => void;
  readonly onDeleted: (applicationId: string) => void;
  readonly onShowAll: () => void;
  readonly chats: HhChats;
  readonly notes: ApplicationNotes;
}

function ListRows(props: RowsProps) {
  const { view, sort, onSort, opened, onToggle, onChanged, onShowAll, chats, notes } = props;
  const { onDeleted } = props;
  const mobile = useIsMobile();
  if (view.visible.length === 0) {
    return (
      <div className="ot-none">
        <p className="ls-state" role="status">
          {t('В этих стадиях откликов нет')}
        </p>
        {mobile ? <Button onClick={onShowAll}>{t('Показать все отклики')}</Button> : null}
      </div>
    );
  }
  return (
    <ResponsesTable
      items={view.visible}
      sort={sort}
      onSort={(key) => onSort(nextSort(sort, key))}
      openId={opened ? opened.row.id : null}
      notes={notes.latest}
      nextId={view.nextId}
      onToggle={onToggle}
      detail={
        opened ? (
          <ResponseDetail
            key={opened.row.id}
            item={opened}
            titleId={`otklik-${opened.row.id}-t`}
            onChanged={onChanged}
            onDeleted={onDeleted}
            chatStamp={chats.marks.get(opened.row.id)?.syncedAt ?? ''}
            onChatSeen={chats.onSeen}
            notes={notes}
          />
        ) : null
      }
    />
  );
}

function ListStrips({ items }: { readonly items: readonly ListedResponse[] }) {
  return (
    <>
      <FunnelStrip items={items} />
      <RejectionStrip items={items} />
    </>
  );
}

/** Шапка раскрытого отклика; на телефоне над ней остаются вкладки раздела. */
function MobileHead({ opened }: { readonly opened: ListedResponse | null }) {
  const mobile = useIsMobile();
  if (!opened) return null;
  return (
    <>
      {mobile ? <ResponsesTabs /> : null}
      <header className="ot-mhead">
        <h2>{opened.row.role}</h2>
        <p>{opened.row.company}</p>
      </header>
    </>
  );
}

interface BodyProps extends ResponsesScreenProps {
  readonly list: ListState;
  readonly opened: ListedResponse | null;
  readonly automation: ReturnType<typeof useAutomationLoad>;
}

/** Спокойный список (макеты responses и B795): разбирать нечего — ни отказов, ни напоминаний. */
function isEarly(items: readonly ListedResponse[]): boolean {
  const summary = funnelSummary(items);
  return (
    summary.remind.length === 0 && items.every((item) => item.application.stage !== 'rejected')
  );
}

/** На 390 раскрытый отклик стоит в списке: подводим к нему экран. */
function useScrollToOpened(openId: string | null, mobile: boolean): void {
  useEffect(() => {
    if (!mobile || !openId) return;
    document
      .querySelector(`tr[data-response-id="${CSS.escape(openId)}"]`)
      ?.scrollIntoView({ block: 'start' });
  }, [openId, mobile]);
}

interface TopProps {
  readonly items: readonly ListedResponse[];
  readonly automation: ReturnType<typeof useAutomationLoad>;
  readonly mobile: boolean;
  readonly opened: boolean;
  readonly where: 'above' | 'below';
}

/** «Автоотклики» и цифры: на 390 в первые дни и у раскрытого отклика под списком (g20), иначе над ним (g20w); на 1440 всегда над ним, раскрытая строка стоит в том же списке (v2). */
function ListTop({ items, automation, mobile, opened, where }: TopProps) {
  const early = mobile && isEarly(items);
  if (where !== (!mobile || (!early && !opened) ? 'above' : 'below')) return null;
  return (
    <>
      {early ? null : <AutomationBar {...automation} />}
      {early ? null : <ListStrips items={items} />}
    </>
  );
}

function pageClass(opened: boolean, early: boolean): string {
  return ['page two', opened ? 'ot-open' : '', early ? 'ot-early' : ''].filter(Boolean).join(' ');
}

/** Фильтры, сортировка и сколько строк показано. */
function useListView(all: BodyProps['list']['all'], opened: BodyProps['opened']) {
  const [chips, setChips] = useState<readonly StageChip[]>([]);
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const [shown, setShown] = useState(PAGE_SIZE);
  const replied = useRepliedIds(all);
  const view = buildView(all, opened, chips, sort, shown, replied);
  const pickChips = (next: readonly StageChip[]) => {
    setShown(PAGE_SIZE);
    setChips(next);
  };
  const showMore = () => setShown(view.limit + PAGE_SIZE);
  return { view, sort, setSort, chips, pickChips, showMore };
}

function ListBody({ nodeCode, openId, list, opened, automation }: BodyProps) {
  const { navigate } = useShell();
  const mobile = useIsMobile();
  const titleId = useId();
  const { view, sort, setSort, chips, pickChips, showMore } = useListView(list.all, opened);
  const early = mobile && isEarly(list.all);
  useScrollToOpened(openId, mobile);
  const toggle = (id: string) =>
    navigate(id === openId ? buildNodePath('o01') : buildNodePath('o01c', { responseId: id }));
  return (
    <ListFrame
      nodeCode={nodeCode}
      titleId={titleId}
      opened={opened}
      early={early}
      list={list}
      automation={automation}
    >
      <ListHead
        titleId={titleId}
        total={filterRows(list.all, []).length}
        counts={chipCounts(list.all)}
        chips={chips}
        onChips={pickChips}
        sort={sort}
        onSort={setSort}
        onlyFilled={early}
      />
      {list.state.status === 'error' ? (
        <RetryLine text={list.state.error} onRetry={list.reload} />
      ) : null}
      <ListRows
        view={view}
        sort={sort}
        onSort={setSort}
        opened={opened}
        onToggle={toggle}
        onChanged={list.onChanged}
        onDeleted={(applicationId) => {
          list.onDeleted(applicationId);
          navigate(buildNodePath('o01'));
        }}
        chats={list.chats}
        notes={list.notes}
        onShowAll={() => pickChips([])}
      />
      <ListFoot view={view} missing={Boolean(openId) && !opened} onMore={showMore} />
    </ListFrame>
  );
}

type FrameProps = Pick<BodyProps, 'nodeCode' | 'opened' | 'list' | 'automation'> & {
  readonly titleId: string;
  readonly early: boolean;
  readonly children: ReactNode;
};

/** Рамка списка: шапка телефона, блок над и под списком и обзор первых дней. */
function ListFrame({ nodeCode, titleId, opened, early, list, automation, children }: FrameProps) {
  const mobile = useIsMobile();
  const listTop = (where: 'above' | 'below') => (
    <ListTop
      items={list.all}
      automation={automation}
      mobile={mobile}
      opened={Boolean(opened)}
      where={where}
    />
  );
  return (
    <div
      className={pageClass(Boolean(opened), early)}
      data-b640-node={nodeCode}
      data-b640-section="responses"
    >
      <MobileHead opened={opened} />
      <section className="col-wide ot-wrap" aria-labelledby={titleId}>
        {listTop('above')}
        {children}
        {listTop('below')}
        {early ? <OverviewCard items={list.all} automation={automation} /> : null}
      </section>
    </div>
  );
}

interface FootProps {
  readonly view: View;
  /** Адрес ведёт на отклик, которого нет. */
  readonly missing: boolean;
  readonly onMore: () => void;
}

function ListFoot({ view, missing, onMore }: FootProps) {
  const mobile = useIsMobile();
  return (
    <>
      {missing ? (
        <StatusLine
          state="err"
          text={mobile ? t('Такого отклика нет. Возможно, его удалили.') : t('Такого отклика нет')}
          action={
            <Link className="btn is-sm" to={buildNodePath('o01')}>
              {t('К откликам')}
            </Link>
          }
        />
      ) : null}
      {view.left > 0 ? (
        <div className="vl-foot">
          <span className="vl-shown num">{t('{shown} из {total}', { shown: view.total - view.left, total: view.total })}</span>
          <Button icon="down" onClick={onMore}>
            {t('Показать ещё {count}', { count: Math.min(PAGE_SIZE, view.left) })}
          </Button>
        </div>
      ) : null}
      <div className="vl-foot ot-own">
        <OwnResponseLink />
      </div>
    </>
  );
}

export interface ResponsesScreenProps {
  /** Код узла: список (o01) или раскрытый отклик (o01c). */
  readonly nodeCode: 'o01' | 'o01c';
  readonly openId: string | null;
}

/** «Отклики»: список (O1) и тот же список с раскрытым откликом (O1c). */
export function ResponsesScreen({ nodeCode, openId }: ResponsesScreenProps) {
  const { navigate, search } = useShell();
  const list = useResponsesList();
  const automation = useAutomationLoad();
  const opened = openId ? (list.all.find((item) => item.row.id === openId) ?? null) : null;
  useScreenChrome(
    nodeCode === 'o01c' ? { crumb: opened?.row.company, rootData: { mtight: '1' } } : {},
  );
  useEscapeToList(Boolean(openId), navigate);

  const waitsForBar = automation.state.status === 'loading' && !automation.state.data;
  if (!list.state.data || (waitsForBar && list.all.length > 0)) {
    return (
      <div className="page two" data-b640-node={nodeCode} data-b640-section="responses">
        {list.state.status === 'error' ? (
          <RetryLine text={list.state.error} onRetry={list.reload} />
        ) : (
          <p className="ls-state" role="status">
            {t('Загружаем отклики…')}
          </p>
        )}
      </div>
    );
  }
  if (list.all.length === 0) return <EmptyResponses nodeCode={nodeCode} />;
  // g22o: отказ, открытый из «Разбора отказов», — отдельный экран с одним вопросом.
  const fromReview = new URLSearchParams(search).get('from') === 'review';
  if (fromReview && opened?.application.stage === 'rejected') {
    return <RejectionFocus nodeCode={nodeCode} item={opened} />;
  }
  return (
    <ListBody
      nodeCode={nodeCode}
      openId={openId}
      list={list}
      opened={opened}
      automation={automation}
    />
  );
}
