import { t } from '../../../../shared/i18n/t';
import { pressSend } from '../apply/applyIntent';
import { Fragment, type ReactNode } from 'react';
import { Icon, Link, useIsMobile } from '../kit';
import { buildNodePath } from '../routes';
import type { ListedResponse, SortKey, SortState } from './model/responseList';
import type { ResponseRow } from './model/responseRow';

interface Column {
  readonly key: SortKey;
  readonly label: string;
  readonly className: string;
}

const tableColumns = (): readonly Column[] => [
  { key: 'role', label: t('Должность'), className: 'ot-c-role' },
  { key: 'company', label: t('Компания'), className: 'ot-c-co' },
  { key: 'stage', label: t('Стадия'), className: 'ot-c-st' },
  { key: 'next', label: t('Что дальше'), className: 'ot-c-nxt' },
  { key: 'sent', label: t('Отклик'), className: 'ot-c-sent is-num' },
];

function ariaSort(sort: SortState, key: SortKey): 'ascending' | 'descending' | 'none' {
  if (sort.key !== key) return 'none';
  return sort.direction === 'asc' ? 'ascending' : 'descending';
}

function sortLabel(column: Column, sort: SortState): string {
  if (sort.key !== column.key) return t('{label}, сортировать', { label: column.label });
  return `${column.label}, ${sort.direction === 'asc' ? t('по возрастанию') : t('по убыванию')}`;
}

interface HeadProps {
  readonly sort: SortState;
  readonly onSort: (key: SortKey) => void;
}

function TableHead({ sort, onSort }: HeadProps) {
  return (
    <thead>
      <tr>
        {tableColumns().map((column) => {
          const active = sort.key === column.key;
          return (
            <th
              key={column.key}
              scope="col"
              className={`vt-th ot-th ${column.className}`}
              aria-sort={ariaSort(sort, column.key)}
            >
              <div className="vt-thin">
                <button
                  className={active ? 'vt-sort is-on' : 'vt-sort'}
                  type="button"
                  aria-label={sortLabel(column, sort)}
                  onClick={() => onSort(column.key)}
                >
                  {column.label}
                  {active ? (
                    <Icon name="down" className={`vt-arr is-${sort.direction}`} />
                  ) : (
                    <Icon name="swap" className="vt-arr is-idle" />
                  )}
                </button>
              </div>
            </th>
          );
        })}
        <th scope="col" className="vt-th ot-th ot-c-act">
          <span className="vh">{t('Действие')}</span>
        </th>
      </tr>
    </thead>
  );
}

/** Адрес действия строки: письмо или условия оффера. */
export function actionPath(row: ResponseRow): string {
  if (row.action?.kind === 'offer') return buildNodePath('o06a', { offerId: row.id });
  if (row.action?.kind === 'debrief') return buildNodePath('o01c', { responseId: row.id });
  const path = buildNodePath('o02', { responseId: row.id });
  return row.action?.step ? `${path}?step=${row.action.step}` : path;
}

type ActionProps = Pick<RowProps, 'row' | 'onToggle'> & { readonly primary: boolean };

/** Строка без своего действия: «Напомнить» или шеврон, оба раскрывают отклик. */
function OpenCell({ row, onToggle }: Pick<RowProps, 'row' | 'onToggle'>) {
  return (
    <button
      className={row.remind ? 'btn ev-act is-quiet' : 'icon-btn'}
      type="button"
      aria-expanded="false"
      aria-label={`${row.remind ? t('Напомнить') : t('Открыть отклик')}: ${row.company}`}
      onClick={() => onToggle(row.id)}
    >
      {row.remind ? t('Напомнить') : <Icon name="right" />}
    </button>
  );
}

function RowActionCell({ row, primary, onToggle }: ActionProps) {
  if (!row.action) return <OpenCell row={row} onToggle={onToggle} />;
  return (
    <Link
      className={primary ? 'btn ev-act is-primary' : 'btn ev-act is-quiet'}
      to={actionPath(row)}
      onClick={() => row.action && pressSend(row.action, actionPath(row))}
      aria-label={row.action.label}
    >
      <Icon name={row.action.icon} />
      <span className="ev-lbl">
        <span className="ev-full">{row.action.label}</span>
        <span className="ev-short" aria-hidden="true">
          {row.action.short}
        </span>
      </span>
    </Link>
  );
}

function AutoTag({ row }: { readonly row: ResponseRow }) {
  return row.auto ? <span className="tag ot-autotag">{t('авто')}</span> : null;
}

/** Название отклика: на 390 ячейка макета — одна кнопка с компанией, датой и стадией. */
interface LabelProps {
  readonly row: ResponseRow;
  readonly mobile: boolean;
  readonly open: boolean;
}

function ToggleLabel({ row, mobile, open }: LabelProps) {
  if (!mobile) {
    return (
      <>
        <span title={row.role}>{row.role}</span>
        <AutoTag row={row} />
        <Icon name="down" className="vt-chev" />
      </>
    );
  }
  return (
    <>
      <span className="ot-m-t">
        <b>{row.role}</b>
        {/* Только дата: «черновик» уже говорит плашка; у анкеты из чата макет даты не ставит. */}
        <small>
          {row.date && row.action?.step !== 'chat' ? `${row.company} · ${row.date}` : row.company}
          <AutoTag row={row} />
        </small>
        {/* Макет B795: пометка — третья строка самой кнопки, пока отклик свёрнут. */}
        {row.newMessage === null || open ? null : (
          <small className="ot-new-m">{t('Новое сообщение')}</small>
        )}
      </span>
      <span className={`tag ${row.tag.tone}`}>{row.tag.label}</span>
    </>
  );
}

/** Раскрытая строка на широком экране сворачивается и кнопкой в столбце действий (макет O1). */
function CollapseCell({ row, onToggle }: Pick<RowProps, 'row' | 'onToggle'>) {
  const mobile = useIsMobile();
  if (mobile) return null;
  return (
    <button
      className="icon-btn ot-collapse"
      type="button"
      aria-expanded="true"
      aria-label={t('Свернуть: {role}, {company}', { role: row.role, company: row.company })}
      onClick={() => onToggle(row.id)}
    >
      <Icon name="down" className="ot-up" />
    </button>
  );
}

interface RowProps {
  readonly row: ResponseRow;
  readonly open: boolean;
  readonly next: boolean;
  readonly detailId: string;
  readonly onToggle: (id: string) => void;
  /** Свежая заметка отклика: строка под должностью на широком экране. */
  readonly note?: string;
}

/** g20n: заметка одной строкой; у раскрытого отклика она уже в «Заметках». */
function NoteLine({ text }: { readonly text: string }) {
  return (
    <span className="rw-note" title={text}>
      <Icon name="note" />
      {text}
    </span>
  );
}

function TableRow({ row, open, next, detailId, onToggle, note }: RowProps) {
  const mobile = useIsMobile();
  const className = ['vt-row ot-row', open ? 'is-open' : '', next ? 'is-next' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <tr className={className} data-response-id={row.id}>
      <td className="vt-c ot-c ot-c-role">
        <button
          className={mobile ? 'vt-toggle ot-m-main' : 'vt-toggle'}
          type="button"
          aria-expanded={open}
          aria-controls={open ? detailId : undefined}
          onClick={() => onToggle(row.id)}
        >
          <ToggleLabel row={row} mobile={mobile} open={open} />
        </button>
        {note && !mobile && !open ? <NoteLine text={note} /> : null}
      </td>
      <td className="vt-c ot-c ot-c-co">{row.company}</td>
      {mobile ? null : (
        <td className="vt-c ot-c ot-c-st">
          <span className={`tag ${row.tag.tone}`}>{row.tag.label}</span>
        </td>
      )}
      <td className="vt-c ot-c ot-c-nxt">
        {row.newMessage === null ? row.next : <span className="ot-new">{t('Новое сообщение')}</span>}
        <small className="ot-ev num">{row.newMessage ?? row.event}</small>
      </td>
      <td className="vt-c ot-c ot-c-sent is-num num">{row.sent}</td>
      <td className="vt-c ot-c ot-c-act">
        {open ? (
          <CollapseCell row={row} onToggle={onToggle} />
        ) : (
          <RowActionCell row={row} primary={next} onToggle={onToggle} />
        )}
      </td>
    </tr>
  );
}

export interface ResponsesTableProps {
  readonly items: readonly ListedResponse[];
  readonly sort: SortState;
  readonly onSort: (key: SortKey) => void;
  /** Раскрытый отклик и его содержимое. */
  readonly openId: string | null;
  readonly detail: ReactNode;
  /** Строка, с которой стоит начать: её кнопка главная. */
  readonly nextId: string | null;
  readonly onToggle: (id: string) => void;
  readonly notes?: ReadonlyMap<string, string>;
}

/** Таблица откликов макета O1: на 390 строки складываются в карточки стилями макета. */
export function ResponsesTable(props: ResponsesTableProps) {
  const { items, sort, onSort, openId, detail, nextId, onToggle, notes } = props;
  return (
    <div className="ot-scroll">
      <table className="vt ot">
        <caption className="vh">{t('Отклики: таблица с сортировкой по столбцам')}</caption>
        <TableHead sort={sort} onSort={onSort} />
        <tbody>
          {items.map(({ row }) => {
            const open = row.id === openId;
            const detailId = `otklik-${row.id}`;
            return (
              <Fragment key={row.id}>
                <TableRow
                  row={row}
                  open={open}
                  next={row.id === nextId && !open}
                  detailId={detailId}
                  onToggle={onToggle}
                  note={notes?.get(row.id)}
                />
                {open ? (
                  <tr className="vt-detail-row is-next">
                    <td colSpan={6}>
                      <section
                        className="od od-one"
                        id={detailId}
                        aria-labelledby={`${detailId}-t`}
                      >
                        {detail}
                      </section>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
