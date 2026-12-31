import { z } from 'zod';
import { candidateCompanyKey } from '../domain/candidateCompanies';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import { matchCandidateWithVacancy } from '../vacancies/vacancyMatcher';
import { findCompanyRow } from './b640CompanyModel';
import { readB640ListContext } from './b640VacancyContext';
import type { RouteDeps } from './deps';

/** `vacancy` — открытая вакансия, с которой человек перешёл к компании. */
export const originQuery = { vacancy: z.string().trim().min(1).max(200).optional() };

/**
 * Прод 31.12 (Endava): вакансии нет в подборке, и компания отвечала «Подходящих вакансий нет»
 * тому, кто только что смотрел её вакансию. Чужая для этой компании или снятая не берётся.
 */
export function readOriginVacancy(
  deps: RouteDeps,
  candidateId: string,
  companyId: string,
  vacancyId: string | undefined,
): MatchedVacancyItem | undefined {
  const cluster = vacancyId && resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId);
  if (!cluster) return undefined;
  const name = cluster.canonicalCompany;
  if (!findCompanyRow([{ key: candidateCompanyKey(name), name }], companyId)) return undefined;
  const { targetRoles, confirmedSkills, targetLevel } = readB640ListContext(deps, candidateId);
  const explanation = matchCandidateWithVacancy(
    {
      candidateId,
      targetRoles,
      confirmedSkills,
      confirmedFacts: [],
      ...(targetLevel ? { targetLevel } : {}),
    },
    cluster,
  );
  return { cluster, explanation };
}

/** Подборка с открытой вакансией впереди; строка подборки не повторяется. */
export function withOriginFirst(
  pool: readonly MatchedVacancyItem[],
  origin: MatchedVacancyItem | undefined,
): readonly MatchedVacancyItem[] {
  if (!origin) return pool;
  const { id } = origin.cluster;
  const known = pool.find((item) => item.cluster.id === id);
  return [known ?? origin, ...pool.filter((item) => item.cluster.id !== id)];
}
