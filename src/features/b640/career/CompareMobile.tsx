import { useState, type ReactNode } from 'react';
import { pluralRu } from '../../../../shared/pluralRu';
import { Icon, Link, StatusLine, type IconName } from '../kit';
import type { B640Node } from '../routes';
import { useShell } from '../shell/ShellContext';
import { useLoad } from '../today/useLoad';
import type { RolesData } from './careerApi';
import { conditionsPath, pageAttrs } from './careerPaths';
import { initialPick, roleBadges } from './compareModel';
import { loadConditions } from './conditionsApi';
import { summaryText } from './conditionsSummary';
import { OwnRole } from './OwnRole';
import { PICK_ERROR } from './RolePickDialog';
import { RolesEmpty } from './RolesEmpty';
import { compareCheckTag, type RoleRow } from './rolesModel';
import { skillCheckPath } from './skillCheckModel';
import { roleKey, useRolePick, type RolePick } from './useRolePick';

const CARDS = 3;
const EXTRA_SHOWN = 2;
const ROLE_FORMS: [string, string, string] = ['роль', 'роли', 'ролей'];

function Pick({ row, sub, pick }: { row: RoleRow; sub: string; pick: RolePick }) {
  return (
    <label className="cm-pick">
      <input
        type="checkbox"
        aria-label={`Искать в этой роли: ${row.label}`}
        checked={pick.picked.has(roleKey(row.title))}
        onChange={() => pick.toggle(row.title)}
      />
      <span className="cm-t">
        <b>{row.label}</b>
        <small className="num">{sub}</small>
      </span>
    </label>
  );
}

/** Статус проверки роли и переход к ней. */
function Check({ row }: { readonly row: RoleRow }) {
  return (
    <>
      <p>
        <b>Проверка навыков</b> {compareCheckTag(row).text}
      </p>
      {/* B764: у проверенной роли следующую выбирает C04, роль здесь не называется. */}
      <Link
        className="btn is-quiet cm-check"
        to={skillCheckPath(row.check ? undefined : row.title)}
      >
        {row.check ? 'Проверить вторую роль' : 'Проверить навыки'}
      </Link>
    </>
  );
}

function Card({ row, badge, pick }: { row: RoleRow; badge: string | null; pick: RolePick }) {
  const [open, setOpen] = useState(false);
  const sub = [row.wage ?? 'нет данных о зарплатах', badge].filter(Boolean).join(' · ');
  const lacks = row.lacks ?? (row.requirements.length > 0 ? 'Ничего важного' : null);
  return (
    <li>
      <div className="cm-sel">
        <Pick row={row} sub={sub} pick={pick} />
        <button
          className="cm-x"
          type="button"
          aria-expanded={open}
          aria-label={`Раскрыть: ${row.label}`}
          onClick={() => setOpen(!open)}
        >
          <Icon name="down" />
        </button>
      </div>
      {open ? (
        <div className="cm-more">
          {row.confirms ? (
            <p>
              <b>Почему подходит</b> {row.confirms}
            </p>
          ) : null}
          {lacks ? (
            <p>
              <b>Чего может не хватать</b> {lacks}
            </p>
          ) : null}
          <Check row={row} />
        </div>
      ) : null}
    </li>
  );
}

function OtherRoles({ rows, pick }: { rows: readonly RoleRow[]; pick: RolePick }) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return null;
  // Отмеченная роль не прячется под «Ещё».
  const shown = rows.filter(
    (row, index) => all || index < EXTRA_SHOWN || pick.picked.has(roleKey(row.title)),
  );
  const rest = rows.length - shown.length;
  return (
    <section className="cm-group" aria-labelledby="cm-all-title">
      <h2 id="cm-all-title">Ещё {pluralRu(rows.length, ROLE_FORMS)} по вашему профилю</h2>
      <ul className="cm-list">
        {shown.map((row) => (
          <li key={row.id}>
            <Pick row={row} sub={row.wage ?? 'нет данных о зарплатах'} pick={pick} />
          </li>
        ))}
      </ul>
      {rest > 0 ? (
        <button className="cm-row cm-all" type="button" onClick={() => setAll(true)}>
          Ещё {pluralRu(rest, ROLE_FORMS)}
          <Icon name="right" />
        </button>
      ) : null}
    </section>
  );
}

function RowText({ icon, title, sub }: { icon: IconName; title: string; sub: ReactNode }) {
  return (
    <>
      <Icon name={icon} className="cm-i" />
      <span className="cm-t">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <Icon name="right" className="cm-go" />
    </>
  );
}

function ConditionsRow() {
  const load = useLoad(loadConditions);
  return (
    <Link className="cm-row" to={conditionsPath()}>
      <RowText
        icon="sliders"
        title="Условия поиска"
        sub={load.state === 'ready' ? summaryText(load.data.conditions) : 'Изменить условия'}
      />
    </Link>
  );
}

function Help({ onAdded }: { readonly onAdded: () => void }) {
  const { openConsultant } = useShell();
  return (
    <div className="cm-card">
      <button className="cm-row" type="button" onClick={() => openConsultant()}>
        <RowText
          icon="chat"
          title="Не можете выбрать?"
          sub="Поможет выбрать роль за пару вопросов"
        />
      </button>
      <OwnRole
        onAdded={onAdded}
        triggerClass="cm-row"
        trigger={
          <RowText icon="edit" title="Нет вашей роли?" sub="Назовите её, посчитаем так же" />
        }
      />
    </div>
  );
}

function Dock({ pick }: { readonly pick: RolePick }) {
  const busy = pick.state === 'busy';
  return (
    <div className="cm-dock">
      <p>Выбрано {pluralRu(pick.selected.length, ROLE_FORMS)}</p>
      <button
        className="btn is-primary is-lg"
        type="button"
        disabled={pick.selected.length === 0 || busy}
        aria-busy={busy || undefined}
        onClick={() => void pick.search()}
      >
        Смотреть вакансии
      </button>
    </div>
  );
}

interface CompareMobileProps {
  readonly node: B640Node;
  readonly state?: string;
  readonly data: RolesData;
  readonly reload: () => void;
}

/** S10 на 390; без ролей — то же пустое состояние, что у s09 (макет career#pusto). */
export function CompareMobile(props: CompareMobileProps) {
  if (props.data.rows.length > 0) return <CompareCells {...props} />;
  return (
    <div className="page cr-page" {...pageAttrs(props.node, props.state)}>
      <RolesEmpty desk={false} onOwnRoleAdded={props.reload} />
    </div>
  );
}

/** Макет career#rol-ne-vybrana: роли ячейками с отметками, «Выбрано N» над кнопкой. */
function CompareCells(props: CompareMobileProps) {
  const { rows, campaign } = props.data;
  const pick = useRolePick(rows, initialPick(rows), campaign);
  const cards = rows.slice(0, CARDS);
  const badges = roleBadges(cards);
  return (
    <div className="page cr-page cm-page" {...pageAttrs(props.node, props.state)}>
      <div className="cm-hero">
        <h2>Кем вы можете работать</h2>
        <p>
          Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.
        </p>
      </div>
      <ul className="cm-list" aria-label="Роли">
        {cards.map((row, index) => (
          <Card key={row.id} row={row} badge={badges[index] ?? null} pick={pick} />
        ))}
      </ul>
      <OtherRoles rows={rows.slice(CARDS)} pick={pick} />
      <div className="cm-card">
        <ConditionsRow />
      </div>
      <Help onAdded={props.reload} />
      {pick.state === 'error' ? <StatusLine state="err" text={PICK_ERROR} /> : null}
      <Dock pick={pick} />
    </div>
  );
}
