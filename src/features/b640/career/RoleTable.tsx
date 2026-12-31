import { t } from '../../../../shared/i18n/t';
import { moreRoles } from './roleCounts';
import { useState } from 'react';
import { Icon, InfoTip, Link } from '../kit';
import { OwnRole } from './OwnRole';
import { roleVacanciesPath } from './careerPaths';
import { useNarrowScreen } from './useNarrowScreen';
import type { RoleRow } from './rolesModel';

const SHOWN = 5;
/** B839 (390): по макету три строки, остальные за «Ещё N ролей». */
const SHOWN_NARROW = 3;
const SOURCE = t(
  'Вилка — по открытым вакансиям с указанной зарплатой; число вакансий с зарплатой — у каждой роли. Где таких вакансий нет, вилку не показываем.',
);

/** B799: на 390 при пустом списке счётчик «· 0» не показываем. */
function heading(count: number, narrow: boolean): string {
  return narrow && count === 0
    ? t('Роли по вашему опыту')
    : t('Роли по вашему опыту · {count}', { count });
}

type PickRole = (title: string) => void;

/** Роль вне поиска не имеет подборки: сервер ответил бы отказом. Её сначала берут в поиск (B1009). */
function GoLink({ row, onPick }: { readonly row: RoleRow; readonly onPick: PickRole }) {
  const label = t('Вакансии по роли «{label}»', { label: row.label });
  if (row.origin !== 'search') {
    return (
      <button
        className="btn is-quiet c9-go"
        type="button"
        aria-label={label}
        onClick={() => onPick(row.title)}
      >
        {t('Вакансии')}
      </button>
    );
  }
  return (
    <Link className="btn is-quiet c9-go" to={roleVacanciesPath(row.title)} aria-label={label}>
      {t('Вакансии')}
    </Link>
  );
}

interface RowsProps {
  readonly rows: readonly RoleRow[];
  readonly onPick: PickRole;
}

/** v2 (К3): «Роль · Деньги · Вакансии» — вилка с числом вакансий в одной ячейке. */
function DeskTable({ rows, onPick }: RowsProps) {
  return (
    <div className="cr-rt only-desk-t">
      <div className="cr-rt-h" role="presentation">
        <span>{t('Роль')}</span>
        <span>{t('Деньги')}</span>
        <span />
      </div>
      <ul className="cr-rt-l">
        {rows.map((row) => (
          <li className="cr-rt-r" key={row.id}>
            <b className="cr-rt-n">{row.label}</b>
            <span className="cr-rt-pay num">{row.wage ?? t('нет данных о зарплатах')}</span>
            <span className="cr-rt-act">
              <GoLink row={row} onPick={onPick} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FlatRow({ row, onPick }: { readonly row: RoleRow; readonly onPick: PickRole }) {
  const label = t('Вакансии по роли «{label}»', { label: row.label });
  const cells = (
    <>
      <span className="c9-name">{row.label}</span>
      {row.wage ? <span className="num c9-pay">{row.wage}</span> : null}
      <Icon name="right" className="c9-chev" />
    </>
  );
  return row.origin === 'search' ? (
    <Link className="c9-flat-row" to={roleVacanciesPath(row.title)} aria-label={label}>
      {cells}
    </Link>
  ) : (
    <button
      className="c9-flat-row"
      type="button"
      aria-label={label}
      onClick={() => onPick(row.title)}
    >
      {cells}
    </button>
  );
}

/** Макет g10 (390): строка — название и вилка, тап ведёт к вакансиям роли; раскрытия нет. */
function MobileList({ rows, onPick }: RowsProps) {
  return (
    <ul className="c9-accs c9-flat only-mob" aria-label={t('Роли по вашему профилю')}>
      {rows.map((row) => (
        <li className="c9-acc" key={row.id}>
          <FlatRow row={row} onPick={onPick} />
        </li>
      ))}
    </ul>
  );
}

/** v2 (К3): «Роли по вашему опыту · N» — пять строк (на 390 три), «Ещё N роли» и «Назвать свою роль». */
export function RoleTable({
  rows,
  onPick,
  onOwnRoleAdded,
}: RowsProps & {
  readonly onOwnRoleAdded: () => void;
}) {
  const [all, setAll] = useState(false);
  const narrow = useNarrowScreen();
  // 390 по макету g10: выбранные роли уже в «Ваших ролях», здесь только остальные.
  const list = narrow ? rows.filter((row) => row.origin !== 'search') : rows;
  const shown = all ? list : list.slice(0, narrow ? SHOWN_NARROW : SHOWN);
  const rest = list.length - shown.length;
  return (
    <section className="card cr-card c9-near" aria-labelledby="near-title">
      <div className="cr-sec-h">
        <span className="cr-h-t">
          <h2 id="near-title">{heading(list.length, narrow)}</h2>
          {narrow ? null : <InfoTip label={t('Как посчитано')} text={SOURCE} />}
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="mod-text">{t('Ролей пока нет — добавьте опыт в профиль')}</p>
      ) : (
        <>
          <DeskTable rows={shown} onPick={onPick} />
          <MobileList rows={shown} onPick={onPick} />
        </>
      )}
      <div className="cr-form-act">
        {rest > 0 ? (
          <button className="btn is-quiet" type="button" onClick={() => setAll(true)}>
            {moreRoles(rest)}
            {narrow ? <Icon name="right" className="c9-chev" /> : null}
          </button>
        ) : null}
        <OwnRole onAdded={onOwnRoleAdded} />
      </div>
    </section>
  );
}
