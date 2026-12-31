import { t } from '../../../../shared/i18n/t';
import type { CampaignMetaView } from '../../coach/matchedVacancyApi';
import { Button, Dialog, Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { BlockError, BlockSkeleton } from '../today/parts';
import { useLoad, type Load } from '../today/useLoad';
import { loadFreshCampaign, type RolesData } from './careerApi';
import { useRoleLimit } from '../vacancies/list/RoleLimitLine';
import { RolePickStatus } from './RolePickStatus';
import type { RoleRow } from './rolesModel';
import { roleKey, searchButtonLabel, useRolePick, type RolePick } from './useRolePick';

export interface RolePickDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly rows: readonly RoleRow[];
  readonly campaign: CampaignMetaView;
  /** Роль, с которой открыли окно: уже отмечена (B1009). */
  readonly add?: string | null;
  /** Сколько ролей вмещает тариф: при одной новая встаёт вместо прежней. */
  readonly max?: number | null;
}

function RoleOptions({
  rows,
  pick,
}: {
  readonly rows: readonly RoleRow[];
  readonly pick: RolePick;
}) {
  return (
    <fieldset className="rs-set">
      <legend className="vh">{t('Отметьте роли')}</legend>
      <ul className="vt-opts">
        {rows.map((row) => (
          <li key={row.id}>
            <label className="vt-opt">
              <input
                type="checkbox"
                checked={pick.picked.has(roleKey(row.title))}
                onChange={() => pick.toggle(row.title)}
              />
              <span className="vt-opt-t">
                {row.label}
                {row.wage ? <small className="rs-sub num">{row.wage}</small> : null}
              </span>
              <span className="vt-opt-n num">
                {row.vacancies ?? '—'}
                <span className="vh"> {t('вакансий')}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

function RolePickWait({ onClose, onRetry }: { onClose: () => void; onRetry?: () => void }) {
  return (
    <Dialog open onClose={onClose} title={t('Роли поиска')} className="rs-dlg">
      {onRetry ? (
        <BlockError text={t('Не удалось загрузить роли.')} onRetry={onRetry} />
      ) : (
        <BlockSkeleton label={t('Подбираем роли')} rows={3} />
      )}
    </Dialog>
  );
}

/**
 * «Сменить роли», пока роли считаются (B940): окно открывается сразу. Кампанию читаем после
 * ролей — подбор сам дописывает в неё роли.
 */
export function RolePickLoad({
  roles,
  add = null,
  onClose,
}: {
  readonly roles: Load<RolesData>;
  readonly add?: string | null;
  readonly onClose: () => void;
}) {
  if (roles.state === 'ready') {
    return <RolePickFresh rows={roles.data.rows} add={add} onClose={onClose} />;
  }
  return (
    <RolePickWait onClose={onClose} onRetry={roles.state === 'error' ? roles.retry : undefined} />
  );
}

/** Выбор ролей по свежей кампании: показанная раньше могла устареть (B792). */
function RolePickFresh({
  rows,
  add,
  onClose,
}: Pick<RolePickDialogProps, 'rows' | 'add' | 'onClose'>) {
  const campaign = useLoad(loadFreshCampaign);
  const limit = useRoleLimit();
  // Предел нужен только новой роли: без него не понять, добавить её или поставить вместо прежней.
  if (campaign.state === 'ready' && (!add || limit !== undefined)) {
    return (
      <RolePickDialog
        open
        onClose={onClose}
        rows={rows}
        campaign={campaign.data}
        add={add}
        max={limit?.max}
      />
    );
  }
  const retry = campaign.state === 'error' ? campaign.retry : undefined;
  return <RolePickWait onClose={onClose} onRetry={retry} />;
}

function startRoles(
  current: readonly string[],
  add: string | null | undefined,
  max: number | null | undefined,
): readonly string[] {
  if (!add) return current;
  return max === 1 ? [add] : [...current, add];
}

/** S9c «Роли поиска»: отметить роли, сохранить и перейти к вакансиям. */
export function RolePickDialog({ open, onClose, rows, campaign, add, max }: RolePickDialogProps) {
  const start = startRoles(campaign.roles.value, add, max);
  const pick = useRolePick(rows, start, campaign, Boolean(add) && max === 1);
  const footer = (
    <>
      <Button
        variant="primary"
        icon="check"
        busy={pick.state === 'busy'}
        disabled={pick.selected.length === 0}
        onClick={() => void pick.search()}
      >
        {searchButtonLabel(pick.selected)}
      </Button>
      <Button variant="quiet" onClick={onClose}>
        {t('Отмена')}
      </Button>
    </>
  );
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('Роли поиска')}
      footer={footer}
      className="rs-dlg"
    >
      <RoleOptions rows={rows} pick={pick} />
      <RolePickStatus pick={pick} retry />
      <Link className="row-act" to={buildNodePath('s10')}>
        <Icon name="scales" />
        {t('Сравнить роли')}
      </Link>
    </Dialog>
  );
}
