import { useState } from 'react';
import { pluralRu } from '../../../../shared/pluralRu';
import { Icon, Link } from '../kit';
import { useShell } from '../shell/ShellContext';
import { ConditionsLine } from './CareerCards';
import { conditionsPath } from './careerPaths';
import { OwnRole } from './OwnRole';
import { roleKey, type RolePick } from './useRolePick';
import type { RoleRow } from './rolesModel';

const REST_SHOWN = 2;
const BADGES = ['Ближе всего к вашему опыту', 'Выше зарплата', 'Больше вакансий'] as const;

function RoleCell({
  row,
  badge,
  pick,
}: {
  readonly row: RoleRow;
  readonly badge: string;
  readonly pick: RolePick;
}) {
  const [open, setOpen] = useState(false);
  const sub = [row.wage ?? 'нет данных о зарплатах', badge].join(' · ');
  return (
    <li className="cr-mv-cell">
      <div className="cr-mv-sel">
        <label className="cr-mv-selrow">
          <input
            type="checkbox"
            aria-label={`Искать в этой роли: ${row.label}`}
            checked={pick.picked.has(roleKey(row.title))}
            onChange={() => pick.toggle(row.title)}
          />
          <span className="cr-mv-rt">
            <span className="cr-mv-t">{row.label}</span>
            <span className="cr-mv-s num">{sub}</span>
          </span>
        </label>
        <button
          className="cr-mv-x"
          type="button"
          aria-expanded={open}
          aria-label={`Раскрыть: ${row.label}`}
          onClick={() => setOpen(!open)}
        >
          <Icon name="down" />
        </button>
      </div>
      {open ? (
        <div className="cr-mv-more">
          <p>
            <b>Почему подходит</b> {row.confirms ?? '—'}
          </p>
          <p>
            <b>Чего может не хватать</b> {row.lacks ?? 'Ничего важного'}
          </p>
        </div>
      ) : null}
    </li>
  );
}

function RestGroup({ rows, pick }: { readonly rows: readonly RoleRow[]; readonly pick: RolePick }) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return null;
  const shown = all ? rows : rows.slice(0, REST_SHOWN);
  const rest = rows.length - shown.length;
  return (
    <section className="cr-mv-grp" aria-labelledby="rest-title">
      <h2 className="cr-mv-gh" id="rest-title">
        Ещё {pluralRu(rows.length, ['роль', 'роли', 'ролей'])} по вашему профилю
      </h2>
      <ul className="cr-mv-list">
        {shown.map((row) => (
          <li className="cr-mv-cell" key={row.id}>
            <label className="cr-mv-selrow">
              <input
                type="checkbox"
                aria-label={`Искать: ${row.label}`}
                checked={pick.picked.has(roleKey(row.title))}
                onChange={() => pick.toggle(row.title)}
              />
              <span className="cr-mv-rt">
                <span className="cr-mv-t">{row.label}</span>
                {row.wage ? <span className="cr-mv-s num">{row.wage}</span> : null}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {rest > 0 ? (
        <div className="cr-mv-list">
          <button className="cr-mv-row is-plain" type="button" onClick={() => setAll(true)}>
            <span className="cr-mv-rt">
              <span className="cr-mv-t">Ещё {pluralRu(rest, ['роль', 'роли', 'ролей'])}</span>
            </span>
            <Icon name="right" className="cr-mv-ch" />
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ConditionsGroup() {
  return (
    <section className="cr-mv-grp" aria-label="Условия поиска">
      <div className="cr-mv-list">
        <Link className="cr-mv-row" to={conditionsPath()} aria-label="Изменить условия">
          <span className="cr-mv-ri">
            <Icon name="sliders" />
          </span>
          <span className="cr-mv-rt">
            <span className="cr-mv-t">Условия поиска</span>
            <span className="cr-mv-s">
              <ConditionsLine />
            </span>
          </span>
          <Icon name="right" className="cr-mv-ch" />
        </Link>
      </div>
    </section>
  );
}

function HelpGroup({ onOwnRoleAdded }: { readonly onOwnRoleAdded: () => void }) {
  const { openConsultant } = useShell();
  return (
    <section className="cr-mv-grp" aria-label="Помощь с выбором">
      <div className="cr-mv-list">
        <button
          className="cr-mv-row"
          type="button"
          aria-label="Спросить"
          onClick={() => openConsultant()}
        >
          <span className="cr-mv-ri">
            <Icon name="chat" />
          </span>
          <span className="cr-mv-rt">
            <span className="cr-mv-t">Не можете выбрать?</span>
            <span className="cr-mv-s">Поможет выбрать роль за пару вопросов</span>
          </span>
          <Icon name="right" className="cr-mv-ch" />
        </button>
        <OwnRole
          onAdded={onOwnRoleAdded}
          label="Назвать свою"
          row={{ title: 'Нет вашей роли?', hint: 'Назовите её, посчитаем так же' }}
        />
      </div>
    </section>
  );
}

/** 390 (макет career#rol-ne-vybrana, m-view): заголовок, роли строками с раскрытием, остальные роли, условия, «Спросить» и «Назвать свою». */
export function CompareMobile({
  title,
  columns,
  rest,
  pick,
  onOwnRoleAdded,
}: {
  readonly title: string;
  readonly columns: readonly RoleRow[];
  readonly rest: readonly RoleRow[];
  readonly pick: RolePick;
  readonly onOwnRoleAdded: () => void;
}) {
  return (
    <>
      <div className="cr-mv-hero">
        <h2 className="cr-mv-ttl" id="cmp-title">
          {title}
        </h2>
        <p className="cr-mv-sub">
          Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.
        </p>
      </div>
      {columns.length > 0 ? (
        <ul className="cr-mv-list">
          {columns.map((row, index) => (
            <RoleCell key={row.id} row={row} badge={BADGES[index] ?? 'Роль по опыту'} pick={pick} />
          ))}
        </ul>
      ) : null}
      <RestGroup rows={rest} pick={pick} />
      <ConditionsGroup />
      <HelpGroup onOwnRoleAdded={onOwnRoleAdded} />
    </>
  );
}
