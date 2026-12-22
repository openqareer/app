/**
 * «Смежные профессии» under a salary page. The first portion of `/salaries` links 20 roles; the
 * others had a link only behind «Показать ещё», and search robots never reached 26 of them (B904).
 * The block keeps its three places and its meaning, but a role nobody links to goes first:
 * by ontology adjacency either way, then inside the same function.
 */
import { ontology } from '../../shared/roleOntology';
import { SALARY_DIRECTORY_PORTION, salaryRolePath } from '../../shared/salaryMarketPublic';
import type { SalaryMarketIndexEntry } from '../../shared/salaryMarketSnapshot';

export const RELATED_SALARY_LIMIT = 3;

interface RoleRow {
  readonly entry: SalaryMarketIndexEntry;
  readonly roleId: string;
}

type Closeness = (target: RoleRow, host: RoleRow) => boolean;

function lists(from: string, to: string): boolean {
  return Boolean(ontology.rolesById.get(from)?.adjacent.some((row) => row.roleId === to));
}

/** Functions with a single published role have no neighbour of their own. */
const NEAR_FUNCTIONS: Readonly<Record<string, readonly string[]>> = {
  qa: ['eng'],
  security: ['it-ops'],
  research: ['education'],
};

function functionOf(roleId: string): string | undefined {
  return ontology.rolesById.get(roleId)?.function;
}

const CLOSENESS: readonly Closeness[] = [
  (target, host) => lists(host.roleId, target.roleId),
  (target, host) => lists(target.roleId, host.roleId),
  (target, host) => {
    const own = functionOf(target.roleId);
    return own !== undefined && own === functionOf(host.roleId);
  },
  (target, host) =>
    (NEAR_FUNCTIONS[functionOf(target.roleId) ?? ''] ?? []).includes(functionOf(host.roleId) ?? ''),
];

function publishedRows(index: readonly SalaryMarketIndexEntry[]): readonly RoleRow[] {
  return index.flatMap((entry) =>
    entry.indexable && entry.profession?.kind === 'b267' && salaryRolePath(entry.role)
      ? [{ entry, roleId: entry.profession.roleId }]
      : [],
  );
}

type Places = ReadonlyMap<string, readonly RoleRow[]>;

/** Role → the roles its block must show so that each of them has a link. */
function reservePlaces(index: readonly SalaryMarketIndexEntry[]): Places {
  const rows = publishedRows(index);
  // The directory's first portion already has a plain link.
  const listed = new Set(index.slice(0, SALARY_DIRECTORY_PORTION).map((entry) => entry.role));
  const reachable = new Set(listed);
  const places = new Map<string, readonly RoleRow[]>();
  const waiting = new Set(rows.filter((row) => !listed.has(row.entry.role)));

  const place = (target: RoleRow, hosts: readonly RoleRow[]): boolean => {
    const free = hosts.filter(
      ({ entry }) =>
        entry.role !== target.entry.role &&
        !entry.cityPage &&
        (places.get(entry.role)?.length ?? 0) < RELATED_SALARY_LIMIT,
    );
    for (const close of CLOSENESS) {
      const host = free.find((row) => close(target, row));
      if (!host) continue;
      places.set(host.entry.role, [...(places.get(host.entry.role) ?? []), target]);
      reachable.add(target.entry.role);
      waiting.delete(target);
      return true;
    }
    return false;
  };

  // A host must itself be reachable, so pages are attached outwards from the directory.
  let moved = true;
  while (moved) {
    moved = false;
    for (const target of waiting)
      moved =
        place(
          target,
          rows.filter((row) => reachable.has(row.entry.role)),
        ) || moved;
  }
  // A function with no page in the directory's first portion: its pages link to each other.
  for (const target of waiting) place(target, rows);
  return places;
}

/** The prepared index is one object until the next calculation, so it is laid out once. */
const placesByIndex = new WeakMap<readonly SalaryMarketIndexEntry[], Places>();

function reservedPlaces(index: readonly SalaryMarketIndexEntry[]): Places {
  const known = placesByIndex.get(index);
  if (known) return known;
  const places = reservePlaces(index);
  placesByIndex.set(index, places);
  return places;
}

export function relatedSalaryMarkets(
  source: Pick<SalaryMarketIndexEntry, 'role' | 'profession'>,
  index: readonly SalaryMarketIndexEntry[],
): readonly SalaryMarketIndexEntry[] {
  if (source.profession?.kind !== 'b267') return [];
  const { roleId } = source.profession;
  const reserved = reservedPlaces(index).get(source.role) ?? [];
  const adjacent = publishedRows(index).filter(
    (row) => row.entry.role !== source.role && lists(roleId, row.roleId),
  );
  return [...new Set([...reserved, ...adjacent].map((row) => row.entry))].slice(
    0,
    RELATED_SALARY_LIMIT,
  );
}
