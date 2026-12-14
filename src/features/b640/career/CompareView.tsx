import { InfoTip } from '../kit';
import type { B640Node } from '../routes';
import type { RolesData } from './careerApi';
import { pageAttrs } from './careerPaths';
import { DeskConditions, DeskMore, DeskPickBar, DeskRestRoles } from './CompareDesk';
import { CompareMobile } from './CompareMobile';
import { initialPick } from './compareModel';
import { useNarrowScreen } from './useNarrowScreen';
import { roleKey, useRolePick } from './useRolePick';
import type { RoleRow } from './rolesModel';

const COLUMNS = 3;
const TIP =
  'Вилка и число вакансий — по вакансиям за 30 дней; вилка — по вакансиям с указанной зарплатой.';

interface PickProps {
  readonly rows: readonly RoleRow[];
  readonly picked: ReadonlySet<string>;
  readonly onToggle: (title: string) => void;
}

const BADGES = ['Ближе всего к вашему опыту', 'Выше зарплата', 'Больше вакансий'] as const;

/** v2 (К3): три роли карточками — деньги, что подтверждает опыт, чего не хватает, «Искать в этой роли». */
function DeskTable({ rows, picked, onToggle }: PickProps) {
  return (
    <div className="cr-roles only-desk-t">
      {rows.map((row, index) => (
        <article
          className={index === 0 ? 'cr-role is-best' : 'cr-role'}
          aria-labelledby={`role-${row.id}`}
          key={row.id}
        >
          <span className={index === 0 ? 'cr-badge' : 'cr-badge is-plain'}>
            {BADGES[index] ?? 'Роль по опыту'}
          </span>
          <h2 id={`role-${row.id}`}>{row.label}</h2>
          <b className="cr-money num">{row.wage ?? 'нет данных о зарплатах'}</b>
          <dl className="cr-dl">
            <div>
              <dt>Почему подходит</dt>
              <dd>{row.confirms ?? '—'}</dd>
            </div>
            <div>
              <dt>Чего может не хватать</dt>
              <dd>{row.lacks ?? 'Ничего важного'}</dd>
            </div>
          </dl>
          <label className="cr-pick r2-pick">
            <input
              type="checkbox"
              checked={picked.has(roleKey(row.title))}
              onChange={() => onToggle(row.title)}
            />
            Искать в этой роли
          </label>
        </article>
      ))}
    </div>
  );
}

function CompareHead({ top }: { readonly top: RoleRow | undefined }) {
  return (
    <section aria-labelledby="cmp-title">
      <div className="lead-head">
        <h2 className="lead-title is-long cr-h-xl" id="cmp-title">
          {top ? 'Кем вы можете работать' : 'Ролей пока нет'}
        </h2>
        <InfoTip label="Как посчитано" text={TIP} />
      </div>
      <p className="cr-sum">
        Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.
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

/** S10 «Ищу, кем работать»: на 390 — свой экран макета, шире — три роли рядом. */
export function CompareView(props: CompareProps) {
  return useNarrowScreen() ? <CompareMobile {...props} /> : <CompareWide {...props} />;
}

function CompareWide({ node, state, data, reload }: CompareProps) {
  const columns = data.rows.slice(0, COLUMNS);
  const rest = data.rows.slice(COLUMNS);
  const pick = useRolePick(data.rows, initialPick(data.rows), data.campaign);
  const [top] = columns;
  return (
    <div className="page cr-page" {...pageAttrs(node, state)}>
      <CompareHead top={top} />
      {columns.length > 0 ? (
        <>
          <DeskTable rows={columns} picked={pick.picked} onToggle={pick.toggle} />
        </>
      ) : null}
      <DeskPickBar pick={pick} />
      <DeskRestRoles rows={rest} pick={pick} />
      <DeskConditions />
      <DeskMore onAdded={reload} />
    </div>
  );
}
