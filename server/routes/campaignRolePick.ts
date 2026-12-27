import { careerRoleId } from '../../shared/roleProposals';
import type { CandidateWorkspaceState } from '../domain/candidateWorkspace';
import { readCampaign, roleLimitOf, SWITCHED_OFF_PREFIX } from './campaignContext';
import type { RouteDeps } from './deps';
import { careerRoleRowKey } from '../vacancies/careerRoleKey';

/** Столько ролей выбора хранит кампания (`candidateWorkspaceSchema`). */
export const MAX_CHOSEN_ROLES = 10;
export const CAREER_ROLE_REJECTION_PREFIX = 'career-role:';

export interface CampaignRolePick {
  /** Выбор кандидата для записи: без ролей «Карьеры», которые уже в подборе. */
  readonly chosen: readonly string[];
  /** `campaign.dismissed` после выбора: снятые роли «Карьеры» помечены, отмеченные снова — нет. */
  readonly dismissed: readonly string[];
  /** Ключи прежних отклонений отмеченных ролей: их снимаем. */
  readonly withdrawn: readonly string[];
}

/** Снятых ролей помним не больше: названия «Карьеры» меняются, список иначе растёт без конца. */
const MAX_SWITCHED_OFF = 100;

const idsOf = (titles: readonly string[]) => new Set(titles.map(careerRoleId));
/** Та же роль под другим названием: подбор оставляет из таких предложений одно. */
const sameRole = (title: string) => careerRoleRowKey(title) ?? careerRoleId(title);
const offKey = (id: string) => `${SWITCHED_OFF_PREFIX}${id}`;

/**
 * Отметки окна «Роли поиска» (B940). В подборе выбор кандидата и роли «Карьеры» вместе, их бывает
 * больше десяти; записать всё выбором нельзя. Роль «Карьеры», оставленная отмеченной, остаётся ролью
 * «Карьеры»; снятая уходит из подбора, но не отклоняется: её по-прежнему видно, можно отметить снова.
 *
 * На тарифе с пределом ролей отмеченное целиком становится выбором: предел считают по нему, а
 * неотмеченные роли «Карьеры» выключаются, иначе они заняли бы освободившееся место.
 */
export function campaignRolePick(
  deps: RouteDeps,
  candidateId: string,
  stored: CandidateWorkspaceState,
  roles: readonly string[],
  removed: readonly string[],
): CampaignRolePick {
  const limited = roleLimitOf(deps.candidateStore, candidateId) !== null;
  const careerRoles = stored.campaign?.careerRoles ?? [];
  const career = new Set(careerRoles.map((role) => role.id));
  const own = idsOf(stored.campaign?.roles ?? []);
  const ticked = idsOf(roles);
  const before = stored.campaign?.dismissed ?? [];
  // Роли «Карьеры», которые в подборе и без записи выбором: действуют сейчас или были сняты здесь.
  const active = idsOf(readCampaign(deps.candidateStore, candidateId).roles.value);
  const twins = (title: string) => roles.filter((other) => sameRole(other) === sameRole(title));
  const staysCareer = (title: string) => {
    const id = careerRoleId(title);
    // Два названия одной роли отмечены вместе: предложением осталось бы одно, поэтому оба — выбор.
    if (limited || own.has(id) || !career.has(id) || twins(title).length > 1) return false;
    return active.has(id) || before.includes(offKey(id));
  };
  // Снятую свою роль «Карьера» предложит снова, а вместо снятого названия встанет его двойник.
  const removedKeys = new Set(removed.map(sameRole));
  const offered = careerRoles.filter((role) => limited || removedKeys.has(sameRole(role.title)));
  const off = [...new Set([...idsOf(removed), ...offered.map((role) => role.id)])]
    .filter((id) => !ticked.has(id))
    .map(offKey);
  const on = new Set([...ticked].map(offKey));
  const stillOff = before.filter((key) => key.startsWith(SWITCHED_OFF_PREFIX) && !on.has(key));
  return {
    chosen: roles.filter((title) => !staysCareer(title)),
    dismissed: [
      ...before.filter((key) => !key.startsWith(SWITCHED_OFF_PREFIX)),
      ...[...new Set([...stillOff, ...off])].slice(-MAX_SWITCHED_OFF),
    ],
    withdrawn: [...ticked].map((id) => `${CAREER_ROLE_REJECTION_PREFIX}${id}`),
  };
}
