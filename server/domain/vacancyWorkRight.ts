import '../../shared/geo/serverGeoDirectory';
import { parseVacancyLocation } from '../../shared/locationTree';
import { parseRemoteScope, remoteScopeRegions } from '../../shared/remoteScope';
import type { CandidateDecisionProfile } from '../../shared/workPreferences';
import { areasIn } from '../vacancies/placeNames';
import { extractRemoteScope } from '../vacancies/remoteScopeExtraction';
import { locationAreas } from '../vacancies/vacancyPlace';
import { countryCodeFromNameOrCode } from './geoCoordinates';
import { isRussianRegion } from './russianRegions';
import { asksUnnamedRight, countryDemands, type CountryDemand } from './vacancyCountryDemands';
import { titleAreas } from './vacancyTitlePlace';
import { EU, EU_MEMBERS } from './workRightAnswers';

/**
 * B922: автоотклик сам уходит только туда, где кандидат вправе работать. Правом считается лишь то,
 * что он указал сам: гражданство и страны в профиле. Место жительства правом не считается.
 */
export { countryDemands } from './vacancyCountryDemands';

export interface WorkRightTarget {
  readonly title?: string;
  readonly location?: string;
  readonly isRemote: boolean;
  /** Область удалёнки, посчитанная при записи вакансии; нет её — читается из текста. */
  readonly remoteScope?: string;
  readonly description: string;
  /** Валюта зарплаты: по рублям видно Россию, когда посёлка нет в справочнике. */
  readonly currency?: string;
}
export type WorkRightFacts = Pick<CandidateDecisionProfile, 'citizenship' | 'workRights'> | null | undefined;

/** `missing` — кандидат сам указал, что права нет; `unknown` — о праве в этой стране ничего не сказано. */
export type WorkRightProblem = 'missing' | 'unknown';

const HOME = 'RU';
const ROUBLES = /^RU[BR]$/iu;

interface Rights {
  readonly citizenship: ReadonlySet<string>;
  readonly confirmed: ReadonlySet<string>;
  readonly needsVisa: ReadonlySet<string>;
}

const countryCodes = (name: string): readonly string[] => {
  const code = countryCodeFromNameOrCode(name);
  return code ? [code] : areasIn(` ${name} `);
};

function rightsOf(facts: WorkRightFacts): Rights {
  const rights = facts?.workRights ?? [];
  const withStatus = (status: 'authorized' | 'needs_visa') =>
    rights.filter((item) => item.status === status).map((item) => item.country);
  const citizenship = new Set((facts?.citizenship ?? []).flatMap(countryCodes));
  return {
    citizenship,
    confirmed: new Set([...citizenship, ...withStatus('authorized')]),
    needsVisa: new Set(withStatus('needs_visa')),
  };
}

/** Кандидат назвал хотя бы одну страну, где вправе работать. */
export const hasWorkRightFacts = (facts: WorkRightFacts): boolean => rightsOf(facts).confirmed.size > 0;

const regionsOf = (area: string) => remoteScopeRegions({ kind: 'restricted', areas: [area] }) ?? new Set();

/** Страна или блок стран открыты тому, кто вправе работать в одной из `countries`. */
function covers(countries: ReadonlySet<string>, area: string): boolean {
  if (countries.has(area)) return true;
  if (area === EU) return [...countries].some((country) => EU_MEMBERS.has(country));
  if (/^[A-Z]{2}$/u.test(area)) return countries.has(EU) && EU_MEMBERS.has(area);
  const open = regionsOf(area);
  return [...countries].some((country) => [...regionsOf(country)].some((region) => open.has(region)));
}

function demandProblem({ areas, citizenship }: CountryDemand, rights: Rights): WorkRightProblem | null {
  if (citizenship) {
    if (areas.some((area) => covers(rights.citizenship, area))) return null;
    if (rights.citizenship.size > 0) return 'missing';
    // Россия: без данных о гражданстве не держим.
    return areas.includes(HOME) ? null : 'unknown';
  }
  const open = areas.filter((area) => !rights.needsVisa.has(area));
  if (open.length === 0) return 'missing';
  return open.some((area) => area === HOME || covers(rights.confirmed, area)) ? null : 'unknown';
}

const CYRILLIC = /\p{Script=Cyrillic}/u;
const treeCountry = (location: string): readonly string[] => {
  const country = parseVacancyLocation({ location })?.country;
  return country ? countryCodes(country) : [];
};

/**
 * Страны места. Русские названия площадок (hh.ru) читает дерево мест: по нему же кандидат видит город.
 * Остальные — общий словарь: он различает «Moscow, ID» и строки из нескольких стран.
 */
function countriesOf(location: string, currency = ''): readonly string[] {
  if (isRussianRegion(location)) return [HOME];
  const tree = treeCountry(location);
  const known = locationAreas(location);
  if (CYRILLIC.test(location)) {
    const areas = tree.length > 0 ? tree : known;
    return areas.length === 0 && ROUBLES.test(currency) ? [HOME] : areas;
  }
  if (known.length === 0) return tree;
  // «St. Petersburg, FL»: словарь видит и Россию, и США. Дерево Россию не подтвердило — это город-тёзка.
  const abroad = known.filter((area) => area !== HOME);
  return abroad.length > 0 && !tree.includes(HOME) ? abroad : known;
}

/** Где работают: страны места или области удалёнки; `null` — откуда угодно. */
function placeDemand(target: WorkRightTarget): CountryDemand | null {
  const { title, location, isRemote, description, remoteScope, currency } = target;
  if (!isRemote) return { areas: countriesOf(location ?? '', currency), citizenship: false };
  const scope = parseRemoteScope(remoteScope ?? extractRemoteScope({ title, location, description }));
  if (scope?.kind !== 'restricted') return null;
  // Область взята из самого места, а не из текста: место читаем так же, как у работы на месте.
  const isFromPlace = String(scope.areas) === String([...new Set(locationAreas(location ?? ''))]);
  const areas = isFromPlace ? countriesOf(location ?? '', currency) : scope.areas;
  return { areas, citizenship: false };
}

/** У удалённой вакансии страна из названия сильнее записанного «откуда угодно». */
function titleDemands({ title = '', isRemote }: WorkRightTarget): readonly CountryDemand[] {
  const areas = isRemote ? titleAreas(title) : [];
  const named = countryDemands(title);
  if (areas.length === 0) return named;
  return [{ areas, citizenship: false }, ...named.filter(({ citizenship }) => citizenship)];
}

/** Почему отклик на эту вакансию сам не уходит; `null` — право на работу подтверждено или не нужно. */
export function workRightProblem(target: WorkRightTarget, facts: WorkRightFacts): WorkRightProblem | null {
  const rights = rightsOf(facts);
  const place = placeDemand(target);
  if (place?.areas.length === 0) return 'unknown';
  const demands = [...titleDemands(target), ...countryDemands(target.description)];
  if (!place && demands.length === 0 && asksUnnamedRight(target.description)) return 'unknown';
  const problems = [...(place ? [place] : []), ...demands].map((one) => demandProblem(one, rights));
  return problems.includes('missing') ? 'missing' : (problems.find((one) => one !== null) ?? null);
}
