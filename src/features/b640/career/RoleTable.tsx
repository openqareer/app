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
  'Вилка — по вакансиям с указанной зарплатой за 30 дней; число вакансий с зарплатой — у каждой роли. Где таких вакансий нет, вилку не показываем.',
);

/** B799: на 390 при пустом списке счётчик «· 0» не показываем. */
function heading(count: number, narrow: boolean): string {
  return narrow && count === 0
    ? t('Роли по вашему опыту')
    : t('Роли по вашему опыту · {count}', { count });
}

function GoLink({ row }: { readonly row: RoleRow }) {
  return (
    <Link
      className="btn is-quiet c9-go"
      to={roleVacanciesPath(row.title)}
      aria-label={t('Вакансии по роли «{label}»', { label: row.label })}
    >
      {t('Вакансии')}
    </Link>
  );
}

/** v2 (К3): «Роль · Деньги · Вакансии» — вилка с числом вакансий в одной ячейке. */
function DeskTable({ rows }: { readonly rows: readonly RoleRow[] }) {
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
              <GoLink row={row} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Макет g10 (390): строка — название и вилка, тап ведёт к вакансиям роли; раскрытия нет. */
function MobileList({ rows }: { readonly rows: readonly RoleRow[] }) {
  return (
    <ul className="c9-accs c9-flat only-mob" aria-label={t('Роли по вашему профилю')}>
      {rows.map((row) => (
        <li className="c9-acc" key={row.id}>
          <Link
            className="c9-flat-row"
            to={roleVacanciesPath(row.title)}
            aria-label={t('Вакансии по роли «{label}»', { label: row.label })}
          >
            <span className="c9-name">{row.label}</span>
            {row.wage ? <span className="num c9-pay">{row.wage}</span> : null}
            <Icon name="right" className="c9-chev" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** v2 (К3): «Роли по вашему опыту · N» — пять строк (на 390 три), «Ещё N роли» и «Назвать свою роль». */
export function RoleTable({
  rows,
  onOwnRoleAdded,
}: {
  readonly rows: readonly RoleRow[];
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
          <DeskTable rows={shown} />
          <MobileList rows={shown} />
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
