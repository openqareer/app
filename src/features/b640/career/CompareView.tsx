import { InfoTip, Link, StatusLine } from '../kit';
import type { B640Node } from '../routes';
import type { RolesData } from './careerApi';
import { pageAttrs } from './careerPaths';
import { DeskConditions, DeskMore, DeskPickBar, DeskRestRoles } from './CompareDesk';
import { CompareMobile } from './CompareMobile';
import { useNarrowScreen } from './useNarrowScreen';
import { PICK_ERROR } from './RolePickDialog';
import { skillCheckPath } from './skillCheckModel';
import { roleKey, searchButtonLabel, useRolePick, type RolePick } from './useRolePick';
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

function initialPick(rows: readonly RoleRow[]): readonly string[] {
  const search = rows.filter((row) => row.origin === 'search').map((row) => row.title);
  const first = rows[0];
  return search.length > 0 ? search : first ? [first.title] : [];
}

function SearchActions({
  pick,
  columns,
}: {
  readonly pick: RolePick;
  readonly columns: readonly RoleRow[];
}) {
  const busy = pick.state === 'busy';
  const first = columns.find((row) => row.title === pick.selected[0]);
  const checkLabel = first?.check ? 'Проверить вторую роль' : 'Проверить навыки';
  // B764: вторую роль выбирает C04 — первую роль поиска, проверку которой можно начать;
  // названная здесь роль могла оказаться без требований (тупик «мало требований»).
  const checkRole = first?.check ? undefined : pick.selected[0];
  return (
    <>
      <div className="actions r2-actions cr-pick-bar cr-m-only">
        <button
          className="btn is-primary r2-main"
          type="button"
          disabled={pick.selected.length === 0 || busy}
          aria-busy={busy || undefined}
          onClick={() => void pick.search()}
        >
          {searchButtonLabel(pick.selected)}
        </button>
        <Link className="btn" to={skillCheckPath(checkRole)}>
          {checkLabel}
        </Link>
      </div>
    </>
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

/** S10 «Ищу, кем работать»: три ближайшие роли рядом, отметить и искать. */
export function CompareView({
  node,
  state,
  data,
  reload,
}: {
  readonly node: B640Node;
  readonly state?: string;
  readonly data: RolesData;
  readonly reload: () => void;
}) {
  const columns = data.rows.slice(0, COLUMNS);
  const rest = data.rows.slice(COLUMNS);
  const pick = useRolePick(data.rows, initialPick(data.rows), data.campaign);
  const [top] = columns;
  const narrow = useNarrowScreen();
  const title = top ? 'Кем вы можете работать' : 'Ролей пока нет';
  if (narrow)
    return (
      <div className="page cr-page" {...pageAttrs(node, state)}>
        <CompareMobile
          title={title}
          columns={columns}
          rest={rest}
          pick={pick}
          onOwnRoleAdded={reload}
        />
        <SearchActions pick={pick} columns={columns} />
      </div>
    );
  return (
    <div className="page cr-page" {...pageAttrs(node, state)}>
      <CompareHead top={top} />
      {columns.length > 0 ? (
        <DeskTable rows={columns} picked={pick.picked} onToggle={pick.toggle} />
      ) : null}
      {pick.state === 'error' ? <StatusLine state="err" text={PICK_ERROR} /> : null}
      <DeskPickBar pick={pick} />
      <DeskRestRoles rows={rest} pick={pick} />
      <DeskConditions />
      <DeskMore onAdded={reload} />
    </div>
  );
}
