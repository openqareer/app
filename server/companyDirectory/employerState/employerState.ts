import type { DatabaseSync } from 'node:sqlite';
import {
  EMPLOYER_STATES,
  type EmployerState,
  type EmployerStateInfo,
  type SourceState,
} from './employerStates';
import { COMPANY_SOURCES_SQL, EMPLOYER_STATE_SQL } from './employerStateSql';

export interface CompanySource {
  /** Label of a job site or `source_id` of a board. */
  readonly source: string;
  readonly kind: 'own' | 'platform' | 'board' | 'same_company' | 'network';
  /** Vacancies FreeHire counted there; null when it does not tell. */
  readonly jobs: number | null;
  readonly example: string | null;
  readonly state: SourceState;
}

export interface EmployerStateAnswer extends EmployerStateInfo {
  readonly state: EmployerState;
  readonly sources: readonly CompanySource[];
}

/** State, reason, next step and every source of one company; undefined for an unknown key. */
export function readEmployerState(
  database: DatabaseSync,
  companyKey: string,
): EmployerStateAnswer | undefined {
  const one = EMPLOYER_STATE_SQL.replace(
    'company_key > :from AND company_key <= :to',
    'company_key = :key',
  );
  const row = database.prepare(one).get({ key: companyKey }) as
    { state: EmployerState } | undefined;
  if (!row) return undefined;
  const sources = database
    .prepare(COMPANY_SOURCES_SQL)
    .all({ key: companyKey }) as unknown as CompanySource[];
  return {
    state: row.state,
    ...EMPLOYER_STATES[row.state],
    sources: sources.map((source) => ({ ...source })),
  };
}
