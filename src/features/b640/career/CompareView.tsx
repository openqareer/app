import { t } from '../../../../shared/i18n/t';
import { InfoTip } from '../kit';
import type { B640Node } from '../routes';
import type { RolesData } from './careerApi';
import { pageAttrs } from './careerPaths';
import { DeskConditions, DeskMore, DeskPickBar, DeskRestRoles } from './CompareDesk';
import { CompareMobile } from './CompareMobile';
import { RolesEmpty } from './RolesEmpty';
import { RolesNone } from './RolesNone';
import { initialPick, roleBadges } from './compareModel';
import { useNarrowScreen } from './useNarrowScreen';
import { RolePickStatus } from './RolePickStatus';
import { roleKey, useRolePick } from './useRolePick';
import type { RoleRow } from './rolesModel';

const COLUMNS = 3;
const TIP = t(
  'Вилка и число вакансий — по вакансиям за 30 дней; вилка — по вакансиям с указанной зарплатой.',
);

interface PickProps {
  readonly rows: readonly RoleRow[];
  readonly picked: ReadonlySet<string>;
  readonly onToggle: (title: string) => void;
}

/** v2 (К3): три роли карточками — деньги, что подтверждает опыт, чего не хватает, «Искать в этой роли». */
function DeskTable({ rows, picked, onToggle }: PickProps) {
  const badges = roleBadges(rows);
  const best = badges.indexOf(t('Ближе всего к вашему опыту'));
  return (
    <div className="cr-roles only-desk-t">
      {rows.map((row, index) => (
        <article
          className={index === best ? 'cr-role is-best' : 'cr-role'}
          aria-labelledby={`role-${row.id}`}
          key={row.id}
        >
          <span className={index === best ? 'cr-badge' : 'cr-badge is-plain'}>
            {badges[index] ?? t('Роль по опыту')}
          </span>
          <h2 id={`role-${row.id}`}>{row.label}</h2>
          <b className="cr-money num">{row.wage ?? t('нет данных о зарплатах')}</b>
          <dl className="cr-dl">
            <div>
              <dt>{t('Почему подходит')}</dt>
              <dd>{row.confirms ?? '—'}</dd>
            </div>
            <div>
              <dt>{t('Чего может не хватать')}</dt>
              <dd>{row.lacks ?? t('Ничего важного')}</dd>
            </div>
          </dl>
          <label className="cr-pick r2-pick">
            <input
              type="checkbox"
              checked={picked.has(roleKey(row.title))}
              onChange={() => onToggle(row.title)}
            />
            {t('Искать в этой роли')}
          </label>
        </article>
      ))}
    </div>
  );
}

function CompareHead() {
  return (
    <section aria-labelledby="cmp-title">
      <div className="lead-head">
        <h2 className="lead-title is-long cr-h-xl" id="cmp-title">
          {t('Кем вы можете работать')}
        </h2>
        <InfoTip label={t('Как посчитано')} text={TIP} />
      </div>
      <p className="cr-sum">
        {t(
          'Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.',
        )}
      </p>
    </section>
  );
}

interface CompareProps {
  readonly node: B640Node;
  readonly state?: string;
  readonly data: RolesData;
  readonly reload: () => void;
}

/** Без ролей: с опытом — что не так, без опыта — пустое состояние макета career#pusto. */
function CompareNone({ node, state, data, reload }: CompareProps) {
  return (
    <div className="page cr-page" {...pageAttrs(node, state)}>
      {data.emptyCause ? (
        <RolesNone cause={data.emptyCause} onOwnRoleAdded={reload} />
      ) : (
        <RolesEmpty desk onOwnRoleAdded={reload} />
      )}
    </div>
  );
}

/** S10 «Ищу, кем работать»: на 390 — свой экран макета, шире — три роли рядом. */
export function CompareView(props: CompareProps) {
  const narrow = useNarrowScreen();
  if (props.data.rows.length === 0) return <CompareNone {...props} />;
  return narrow ? <CompareMobile {...props} /> : <CompareWide {...props} />;
}

function CompareWide({ node, state, data, reload }: CompareProps) {
  const columns = data.rows.slice(0, COLUMNS);
  const rest = data.rows.slice(COLUMNS);
  const pick = useRolePick(data.rows, initialPick(data.rows), data.campaign);
  return (
    <div className="page cr-page" {...pageAttrs(node, state)}>
      <CompareHead />
      <DeskTable rows={columns} picked={pick.picked} onToggle={pick.toggle} />
      <DeskPickBar pick={pick} />
      <RolePickStatus pick={pick} />
      <DeskRestRoles rows={rest} pick={pick} />
      <DeskConditions />
      <DeskMore onAdded={reload} />
    </div>
  );
}
