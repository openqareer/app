import { ontology, type OntologyLevel } from '../../shared/roleOntology';
import type { NamedRole } from '../../shared/roleProposals';
import type { StoredMemory } from '../data/candidateStore';
import type { RoleNameLanguage } from '../domain/roleNameLanguage';
import { careerRoleFunctions } from './careerRoleKey';
import { LEVEL_RANK } from './levelMatcher';
import { rulesParse } from './titleParse/rulesParse';

/** Больше ролей код не добавляет: список остаётся выбором, а не перечнем функций. */
const MAX_ADDED_ROLES = 3;

/** `resumeImport` называет место работы `<префикс>-exp-<n>`. */
const IMPORTED_POSITION_ID = /-exp-\d+$/u;

const rankOf = (title: string): number => rulesParse(title).levelRank ?? LEVEL_RANK.ic;
const isLeading = (title: string): boolean => rankOf(title) >= LEVEL_RANK.head;
const isHead = (title: string): boolean => rankOf(title) === LEVEL_RANK.head;

/**
 * Инструкция подбора ролей просит руководящую роль по направлению, а модель руководителю называла
 * «AI Consultant» вместо Head of AI (B941, прод 24.12). Уровень проверяет код: у кандидата уровня
 * head и выше направление, названное только ролью специалиста, получает и роль руководителя.
 */
export function withLeadershipRoles(input: {
  readonly named: readonly NamedRole[];
  readonly candidateLevel: OntologyLevel | undefined;
  readonly chosenTitles: readonly string[];
  readonly language: RoleNameLanguage;
}): NamedRole[] {
  const { named, candidateLevel } = input;
  if (!candidateLevel || LEVEL_RANK[candidateLevel] < LEVEL_RANK.head) return [...named];
  // Именно ступень head: «VP of AI» в списке не заменяет кандидату Head of AI.
  const covered = new Set(
    [...input.chosenTitles, ...named.map((role) => role.title)]
      .filter(isHead)
      .flatMap(careerRoleFunctions),
  );
  const added: NamedRole[] = [];
  for (const role of named.filter((item) => !isLeading(item.title))) {
    const [code] = careerRoleFunctions(role.title);
    if (!code || covered.has(code) || role.evidenceRefs.length === 0) continue;
    const head = ontology.rolesById.get(`${code}.head`);
    if (!head || added.length >= MAX_ADDED_ROLES) continue;
    covered.add(code);
    added.push({
      title: input.language === 'ru' ? head.titleRu : head.titleEn,
      titleRu: head.titleRu,
      reason: role.reason,
      evidenceRefs: [...role.evidenceRefs],
    });
  }
  return [...named, ...added];
}

/**
 * Подбор названий читает первые 120 фактов. По порядку записи это были самые старые: всё, что
 * кандидат дополнил позже, в роли не попадало (B941: 120 из 406). Места работы идут первыми,
 * дальше — свежее раньше старого.
 */
export function factsForNaming(memory: readonly StoredMemory[]): StoredMemory[] {
  const position = (fact: StoredMemory): number => (IMPORTED_POSITION_ID.test(fact.id) ? 0 : 1);
  // B993: поправленный кандидатом факт — такой же факт, как подтверждённый.
  return [...memory].sort(
    (left, right) =>
      position(left) - position(right) || right.updatedAt.localeCompare(left.updatedAt),
  );
}
