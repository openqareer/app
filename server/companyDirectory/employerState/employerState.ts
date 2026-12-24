import type { DatabaseSync } from 'node:sqlite';
import { hasFreehireCards } from '../boardLinks/sharedBoards';
import {
  EMPLOYER_STATES,
  employerStateSql,
  type EmployerState,
  type EmployerStateInfo,
} from './employerStateSql';

export interface EmployerStateAnswer extends EmployerStateInfo {
  readonly state: EmployerState;
}

/** State, reason and next step of one company; undefined for a key the directory does not have. */
export function readEmployerState(
  database: DatabaseSync,
  companyKey: string,
): EmployerStateAnswer | undefined {
  const sql = employerStateSql({ cards: hasFreehireCards(database) });
  const row = database
    .prepare(sql.replace('company_key > :from AND company_key <= :to', 'company_key = :key'))
    .get({ key: companyKey }) as { state: EmployerState } | undefined;
  return row && { state: row.state, ...EMPLOYER_STATES[row.state] };
}
