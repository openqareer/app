import { heldFactIds, isProfileRecord } from '../server/domain/detachedProfileFacts';
import type { ResumeDraft } from '../server/domain/resumeDraft';

export interface CensusFact {
  readonly id: string;
  readonly statement: string;
}

export interface FactDiscrepancies {
  /** Записи «Место работы», за которые профиль не держится, и другие такие же записи. */
  readonly places: number;
  readonly otherRecords: number;
  /** Записи о работодателе, которого в профиле нет вовсе: удалённое место, а не прежняя редакция. */
  readonly absentEmployers: number;
  /** Строки результата удалённых мест: их id помнит «История». */
  readonly orphanLines: number;
}

const nameOf = (value: string | undefined) => (value ?? '').trim().toLocaleLowerCase('ru');

/** Чем память кандидата расходится с его профилем. */
export function discrepanciesOf(
  draft: ResumeDraft,
  facts: readonly CensusFact[],
  removedLineIds: ReadonlySet<string>,
): FactDiscrepancies {
  const held = heldFactIds(draft);
  const employers = new Set(draft.experience.map((place) => nameOf(place.employer)));
  const loose = facts.filter((fact) => !held.has(fact.id));
  const records = loose.filter((fact) => isProfileRecord(fact));
  const places = records.filter(
    (fact) => fact.statement.startsWith('Место работы\n') || /-exp-\d+$/u.test(fact.id),
  );
  const absent = places.filter((fact) => {
    const said = nameOf(fact.statement);
    return ![...employers].some((employer) => employer && said.includes(employer));
  });
  return {
    places: places.length,
    otherRecords: records.length - places.length,
    absentEmployers: absent.length,
    orphanLines: loose.filter((fact) => removedLineIds.has(fact.id)).length,
  };
}

export interface CensusTotals extends Record<keyof FactDiscrepancies, number> {
  readonly profiles: number;
  readonly candidates: number;
}

const EMPTY: CensusTotals = {
  profiles: 0,
  candidates: 0,
  places: 0,
  otherRecords: 0,
  absentEmployers: 0,
  orphanLines: 0,
};

export function totalsOf(found: Iterable<FactDiscrepancies>): CensusTotals {
  return [...found].reduce<CensusTotals>(
    (sum, item) => ({
      profiles: sum.profiles + 1,
      candidates: sum.candidates + (item.places + item.otherRecords + item.orphanLines > 0 ? 1 : 0),
      places: sum.places + item.places,
      otherRecords: sum.otherRecords + item.otherRecords,
      absentEmployers: sum.absentEmployers + item.absentEmployers,
      orphanLines: sum.orphanLines + item.orphanLines,
    }),
    EMPTY,
  );
}
