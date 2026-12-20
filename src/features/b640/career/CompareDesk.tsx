import { t } from '../../../../shared/i18n/t';
import { moreProfileRoles, moreRoles, pickedRoles } from './roleCounts';
import { useState } from 'react';
import { Icon, Link } from '../kit';
import { useShell } from '../shell/ShellContext';
import { ConditionsSummary } from './CareerCards';
import { conditionsPath } from './careerPaths';
import { OwnRole } from './OwnRole';
import { roleKey, type RolePick } from './useRolePick';
import type { RoleRow } from './rolesModel';

const REST_SHOWN = 2;

/** Макет g11: «Выбрано N роли» и «Смотреть вакансии» под карточками. */
export function DeskPickBar({ pick }: { readonly pick: RolePick }) {
  const busy = pick.state === 'busy';
  return (
    <div className="cr-pick-bar cr-d-only cr-d-bar">
      <span className="num">{pickedRoles(pick.selected.length)}</span>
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

/** «Ещё N ролей по вашему профилю»: остальные роли с отметкой «Искать». */
export function DeskRestRoles({
  rows,
  pick,
}: {
  readonly rows: readonly RoleRow[];
  readonly pick: RolePick;
}) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return null;
  const shown = all ? rows : rows.slice(0, REST_SHOWN);
  const rest = rows.length - shown.length;
  return (
    <section className="card cr-card cr-d-only" aria-labelledby="rest-title">
      <div className="cr-sec-h">
        <h2 id="rest-title">{moreProfileRoles(rows.length)}</h2>
      </div>
      <div className="cr-lines">
        {shown.map((row) => (
          <div className="cr-row-line" key={row.id}>
            <div className="cr-grow">
              <b>{row.label}</b>
              {row.wage ? <span className="cr-s num">{row.wage}</span> : null}
            </div>
            <label className="check">
              <input
                type="checkbox"
                aria-label={t('Искать в роли «{label}»', { label: row.label })}
                checked={pick.picked.has(roleKey(row.title))}
                onChange={() => pick.toggle(row.title)}
              />
              {t('Искать')}
            </label>
          </div>
        ))}
      </div>
      {rest > 0 ? (
        <div className="cr-form-act">
          <button className="btn is-quiet" type="button" onClick={() => setAll(true)}>
            {moreRoles(rest)}
          </button>
        </div>
      ) : null}
    </section>
  );
}

export function DeskConditions() {
  return (
    <section className="card cr-card cr-d-only" aria-label={t('Условия поиска')}>
      <div className="cr-row-line cr-flat">
        <div className="cr-grow">
          <b>{t('Условия поиска')}</b>
          <ConditionsSummary />
        </div>
        <Link className="btn is-quiet" to={conditionsPath()}>
          {t('Изменить условия')}
        </Link>
      </div>
    </section>
  );
}

export function DeskMore({ onAdded }: { readonly onAdded: () => void }) {
  const { openConsultant } = useShell();
  return (
    <div className="cr-more cr-d-only">
      <div>
        <b>{t('Не можете выбрать?')}</b>
        <span>{t('Поможет выбрать роль за пару вопросов')}</span>
        <button className="btn is-quiet" type="button" onClick={() => openConsultant()}>
          <Icon name="chat" />
          {t('Спросить')}
        </button>
      </div>
      <div>
        <b>{t('Нет вашей роли?')}</b>
        <span>{t('Назовите её, посчитаем так же')}</span>
        <OwnRole
          onAdded={onAdded}
          trigger={
            <>
              <Icon name="edit" />
              {t('Назвать свою')}
            </>
          }
        />
      </div>
    </div>
  );
}
