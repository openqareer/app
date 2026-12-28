import { careerRoleId, type ProposedRole } from '../../shared/roleProposals';
import { roleWorkFamily } from '../../shared/roleWorkFamilies';
import type { CareerRoleRef } from '../vacancies/campaign';
import { careerRoleListKey, careerRoleRowKey } from '../vacancies/careerRoleKey';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { confirmChosenTitle } from '../vacancies/roleHypotheses';

/** Больше ролей хранилище не держит (схема кампании). */
export const MAX_CAREER_ROLES = 20;

/** Название владельца бизнеса без должности: вакансий на такую роль нет (B941, прод 27.12). */
const OWNER_WORD =
  '(?:(?:co[- ]?)?founder|(?:business |company )?owner|entrepreneur|(?:со)?основател(?:ь|ьница)|(?:со)?учредитель|предприниматель|(?:со)?(?:собственник|владелец)(?: бизнеса| компании))';
const OWNER_TITLE = new RegExp(`^${OWNER_WORD}(?:\\s*(?:&|,|/|and |и )\\s*${OWNER_WORD})*$`, 'iu');

const isOwnerTitle = (title: string): boolean => OWNER_TITLE.test(title.trim());

const listKey = (title: string): string => careerRoleListKey(title) ?? careerRoleId(title);
const rowKey = (title: string): string => careerRoleRowKey(title) ?? careerRoleId(title);

/**
 * Роль, которую кандидат уже видел, новое называние молча не убирает: по ней идёт подбор. Уходит
 * она, только если кандидат её отклонил или фактов, на которых она стояла, в профиле не осталось.
 * Та же роль под близким названием остаётся одной строкой под прежним именем; когда список полон,
 * новые роли не добавляются.
 */
export function keepShownRoles(input: {
  readonly fresh: readonly ProposedRole[];
  readonly stored: readonly CareerRoleRef[];
  readonly chosenTitles: readonly string[];
  readonly rejected: ReadonlySet<string>;
  /** Ссылки на факты профиля; `null` — профиль не прочитан, ничего не снимаем. */
  readonly factRefs: ReadonlySet<string> | null;
  readonly listed: readonly MatchedVacancyItem[];
  readonly candidateSkills: readonly string[];
}): ProposedRole[] {
  const taken = new Set(input.chosenTitles.flatMap((title) => [listKey(title), rowKey(title)]));
  const kept = new Map<string, CareerRoleRef>();
  // Профиль очищен: держать нечего, даже роли, у которых опора не записана.
  for (const ref of input.factRefs?.size === 0 ? [] : input.stored) {
    const key = listKey(ref.title);
    const factsGone =
      input.factRefs !== null &&
      (ref.evidenceRefs?.length ?? 0) > 0 &&
      !ref.evidenceRefs?.some((evidence) => input.factRefs?.has(evidence));
    if (taken.has(key) || taken.has(rowKey(ref.title)) || kept.has(key)) continue;
    if (input.rejected.has(ref.id) || isOwnerTitle(ref.title) || factsGone) continue;
    if (kept.size >= MAX_CAREER_ROLES) break;
    kept.set(key, ref);
  }
  let room = MAX_CAREER_ROLES - kept.size;
  const seen = new Set<string>();
  const current = input.fresh.flatMap<ProposedRole>((role) => {
    if (isOwnerTitle(role.title)) return [];
    const key = listKey(role.title);
    const ref = kept.get(key);
    if (!ref) return room-- > 0 ? [role] : [];
    if (seen.has(key)) return [];
    seen.add(key);
    const titleRu = ref.titleRu ?? role.titleRu;
    return [{ ...role, id: ref.id, title: ref.title, ...(titleRu ? { titleRu } : {}) }];
  });
  const missing = [...kept].filter(([key]) => !seen.has(key)).map(([, ref]) => ref);
  return [...current, ...missing.map((ref) => shownAgain(ref, input))];
}

function shownAgain(
  ref: CareerRoleRef,
  input: {
    readonly listed: readonly MatchedVacancyItem[];
    readonly candidateSkills: readonly string[];
  },
): ProposedRole {
  return {
    id: ref.id,
    title: ref.title,
    ...(ref.titleRu ? { titleRu: ref.titleRu } : {}),
    origin: 'model',
    reason: null,
    evidenceRefs: [...(ref.evidenceRefs ?? [])],
    confirmation: confirmChosenTitle({
      matched: input.listed,
      title: ref.title,
      candidateSkills: input.candidateSkills,
    }),
    family: roleWorkFamily(ref.title),
  };
}
