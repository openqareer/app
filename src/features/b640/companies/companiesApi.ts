import type {
  B640CompanyCard,
  B640CompanyPage,
  B640CompanyPeoplePage,
} from '../../../../shared/b640Companies';
import type { CandidateCompanyFilter, CandidateCompanySort } from '../../../../shared/candidateCompany';
import type { MatchedVacancyItem } from '../../coach/cabinetTypes';
import { API_READ_TIMEOUT_MS, apiFetch, apiRequestSignal, readData } from '../../coach/apiClient';
import { untilListBuilt } from '../vacancies/listBuilding';

const BASE = '/api/v1/candidate/b640/companies';

/** Свой срок на каждый запрос: с переданным сигналом клиент API срок не ставит. */
const ask = (url: string, signal: AbortSignal | undefined): Promise<Response> =>
  untilListBuilt(
    () => apiFetch(url, signal ? { signal: apiRequestSignal(signal, API_READ_TIMEOUT_MS) } : {}),
    signal,
  );

export interface B640CompanyQuery {
  readonly offset?: number;
  readonly sort?: CandidateCompanySort;
  readonly filter?: CandidateCompanyFilter;
  readonly search?: string;
  readonly relocation?: boolean;
  readonly city?: string | null;
}

export type CompanyCard = B640CompanyCard<MatchedVacancyItem>;

/** B677: компании подборки порциями по 20, с релокацией и городами. */
export async function getB640CompanyPage(
  query: B640CompanyQuery = {},
  signal?: AbortSignal,
): Promise<B640CompanyPage> {
  const params = new URLSearchParams({
    offset: String(query.offset ?? 0),
    limit: '20',
    sort: query.sort ?? 'default',
    filter: query.filter ?? 'all',
  });
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.relocation) params.set('relocation', '1');
  if (query.city) params.set('city', query.city);
  const url = `${BASE}?${params.toString()}`;
  return readData<B640CompanyPage>(await ask(url, signal));
}

/** Порция страницы компании; `vacancy` — открытая вакансия, с которой пришли. */
const pageParams = (offset: number, vacancyId: string | undefined): URLSearchParams =>
  new URLSearchParams({
    offset: String(offset),
    limit: '20',
    ...(vacancyId ? { vacancy: vacancyId } : {}),
  });

/** Карточка компании по хеш-ключу списка или по названию из карточки вакансии. */
export async function getB640Company(
  companyId: string,
  offset = 0,
  signal?: AbortSignal,
  vacancyId?: string,
): Promise<CompanyCard> {
  const params = pageParams(offset, vacancyId);
  const url = `${BASE}/${encodeURIComponent(companyId)}?${params.toString()}`;
  return readData<CompanyCard>(await ask(url, signal));
}

export async function getB640CompanyPeople(
  companyId: string,
  offset = 0,
  signal?: AbortSignal,
  vacancyId?: string,
): Promise<B640CompanyPeoplePage> {
  const params = pageParams(offset, vacancyId);
  const url = `${BASE}/${encodeURIComponent(companyId)}/people?${params.toString()}`;
  return readData<B640CompanyPeoplePage>(await ask(url, signal));
}
