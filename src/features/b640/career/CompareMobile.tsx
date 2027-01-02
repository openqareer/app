import { t } from '../../../../shared/i18n/t';
import { moreProfileRoles, moreRoles, pickedRoles } from './roleCounts';
import { useState, type ReactNode } from 'react';
import { Icon, Link, type IconName } from '../kit';
import type { B640Node } from '../routes';
import { useShell } from '../shell/ShellContext';
import { useLoad } from '../today/useLoad';
import type { RolesData } from './careerApi';
import { conditionsPath, pageAttrs } from './careerPaths';
import { initialPick, roleBadges } from './compareModel';
import { loadConditions } from './conditionsApi';
import { summaryText } from './conditionsSummary';
import { OwnRole } from './OwnRole';
import { RolePickStatus } from './RolePickStatus';
import { compareCheckTag, type RoleRow } from './rolesModel';
import { skillCheckPath } from './skillCheckModel';
import { roleKey, useRolePick, type RolePick } from './useRolePick';

const CARDS = 3;
const EXTRA_SHOWN = 2;

function Pick({ row, sub, pick }: { row: RoleRow; sub: string; pick: RolePick }) {
  return (
    <label className="cm-pick">
      <input
        type="checkbox"
        aria-label={t('Искать в этой роли: {label}', { label: row.label })}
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
        <b>{t('Проверка навыков')}</b> {compareCheckTag(row).text}
      </p>
      {/* B764: у проверенной роли следующую выбирает C04, роль здесь не называется. */}
      <Link
        className="btn is-quiet cm-check"
        to={skillCheckPath(row.check ? undefined : row.title)}
      >
        {row.check ? t('Проверить вторую роль') : t('Проверить навыки')}
      </Link>
    </>
  );
}

function Card({ row, badge, pick }: { row: RoleRow; badge: string | null; pick: RolePick }) {
  const [open, setOpen] = useState(false);
  const sub = [row.wage ?? t('нет данных о зарплатах'), badge].filter(Boolean).join(' · ');
  const lacks = row.lacks ?? (row.requirements.length > 0 ? t('Ничего важного') : null);
  return (
    <li>
      <div className="cm-sel">
        <Pick row={row} sub={sub} pick={pick} />
        <button
          className="cm-x"
          type="button"
          aria-expanded={open}
          aria-label={t('Раскрыть: {label}', { label: row.label })}
          onClick={() => setOpen(!open)}
        >
          <Icon name="down" />
        </button>
      </div>
      {open ? (
        <div className="cm-more">
          {row.confirms ? (
            <p>
              <b>{t('Почему подходит')}</b> {row.confirms}
            </p>
          ) : null}
          {lacks ? (
            <p>
              <b>{t('Чего может не хватать')}</b> {lacks}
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
      <h2 id="cm-all-title">{moreProfileRoles(rows.length)}</h2>
      <ul className="cm-list">
        {shown.map((row) => (
          <li key={row.id}>
            <Pick row={row} sub={row.wage ?? t('нет данных о зарплатах')} pick={pick} />
          </li>
        ))}
      </ul>
      {rest > 0 ? (
        <button className="cm-row cm-all" type="button" onClick={() => setAll(true)}>
          {moreRoles(rest)}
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
        title={t('Условия поиска')}
        sub={load.state === 'ready' ? summaryText(load.data.conditions) : t('Изменить условия')}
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
          title={t('Не можете выбрать?')}
          sub={t('Поможет выбрать роль за пару вопросов')}
        />
      </button>
      <OwnRole
        onAdded={onAdded}
        triggerClass="cm-row"
        trigger={
          <RowText
            icon="edit"
            title={t('Нет вашей роли?')}
            sub={t('Назовите её, посчитаем так же')}
          />
        }
      />
    </div>
  );
}

/** Отказ стоит над кнопкой, которую нажали: внизу страницы его закрывала бы она сама. */
function Dock({ pick }: { readonly pick: RolePick }) {
  const busy = pick.state === 'busy';
  return (
    <div className="cm-dock">
      {pick.state === 'error' ? (
        <div className="cm-refusal">
          <RolePickStatus pick={pick} />
        </div>
      ) : (
        <p>{pickedRoles(pick.selected.length)}</p>
      )}
      <button
        className="btn is-primary is-lg"
        type="button"
        disabled={pick.selected.length === 0 || busy}
        aria-busy={busy || undefined}
        onClick={() => void pick.search()}
      >
        {t('Смотреть вакансии')}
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

/** Макет career#rol-ne-vybrana: роли ячейками с отметками, «Выбрано N» над кнопкой. */
export function CompareMobile(props: CompareMobileProps) {
  const { rows, campaign } = props.data;
  const pick = useRolePick(rows, initialPick(rows), campaign);
  const cards = rows.slice(0, CARDS);
  const badges = roleBadges(cards);
  return (
    <div className="page cr-page cm-page" {...pageAttrs(props.node, props.state)}>
      <div className="cm-hero">
        <h2>{t('Кем вы можете работать')}</h2>
        <p>
          {t(
            'Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.',
          )}
        </p>
      </div>
      <ul className="cm-list" aria-label={t('Роли')}>
        {cards.map((row, index) => (
          <Card key={row.id} row={row} badge={badges[index] ?? null} pick={pick} />
        ))}
      </ul>
      <OtherRoles rows={rows.slice(CARDS)} pick={pick} />
      <div className="cm-card">
        <ConditionsRow />
      </div>
      <Help onAdded={props.reload} />
      {pick.state === 'error' ? null : <RolePickStatus pick={pick} />}
      <Dock pick={pick} />
    </div>
  );
}
