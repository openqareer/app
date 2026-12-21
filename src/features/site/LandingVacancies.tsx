import React from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import {
  HOME_VACANCY_CITIES,
  HOME_VACANCY_ROLES,
  HOME_VACANCY_ROLE_PLACE,
  homePairKey,
  type HomeVacancyCounts,
} from '../../../shared/landingVacancyLinks';

type SearchEntry = readonly [string, string, number, string?];

interface SearchIndex {
  readonly cities: readonly SearchEntry[];
  readonly roles: readonly SearchEntry[];
}

const INDEX_PATH = '/vacancies/search-index.json';

function isIndex(value: unknown): value is SearchIndex {
  const candidate = value as Partial<SearchIndex> | null;
  return Array.isArray(candidate?.cities) && Array.isArray(candidate?.roles);
}

async function loadIndex(): Promise<SearchIndex | null> {
  try {
    const response = await fetch(INDEX_PATH);
    if (!response.ok) return null;
    const body: unknown = await response.json();
    return isIndex(body) ? body : null;
  } catch {
    return null;
  }
}

function findEntry(entries: readonly SearchEntry[], text: string): SearchEntry | undefined {
  const needle = text.trim().toLowerCase();
  if (!needle) return undefined;
  const hits = entries.filter((entry) => entry[1].toLowerCase().includes(needle));
  const exact = hits.find((entry) => entry[1].toLowerCase() === needle);
  return exact ?? hits.sort((a, b) => b[2] - a[2])[0];
}

/** Path of the public list that answers the two fields; the catalog when nothing is known. */
export function vacancySearchPath(index: SearchIndex | null, role: string, city: string): string {
  if (!index) return '/vacancies';
  const place = findEntry(index.cities, city);
  const kind = findEntry(index.roles, role);
  if (kind) return `/vacancies/${place?.[0] ?? kind[3] ?? ''}/${kind[0]}`.replace('//', '/');
  return place ? `/vacancies/${place[0]}` : '/vacancies';
}

function formatCount(value: number): string {
  return value.toLocaleString('ru-RU');
}

const NO_COUNTS: HomeVacancyCounts = { cities: {}, pairs: {} };

async function loadCounts(): Promise<HomeVacancyCounts> {
  try {
    const response = await fetch('/vacancies/home-counts.json');
    if (!response.ok) return NO_COUNTS;
    const body = (await response.json()) as Partial<HomeVacancyCounts> | null;
    return { cities: body?.cities ?? {}, pairs: body?.pairs ?? {} };
  } catch {
    return NO_COUNTS;
  }
}

/** Counts arrive after the page is loaded, so the markup carries no number. */
function useCounts(): HomeVacancyCounts {
  const [counts, setCounts] = React.useState<HomeVacancyCounts>(NO_COUNTS);
  React.useEffect(() => {
    let alive = true;
    void loadCounts().then((next) => {
      if (alive) setCounts(next);
    });
    return () => {
      alive = false;
    };
  }, []);
  return counts;
}

function Count({ value }: { readonly value: number | undefined }) {
  return value ? <span>{formatCount(value)}</span> : null;
}

function SearchForm({ onNavigate }: { readonly onNavigate: (path: string) => void }) {
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const role = String(data.get('role') ?? '');
    const city = String(data.get('city') ?? '');
    void loadIndex().then((index) => onNavigate(vacancySearchPath(index, role, city)));
  };
  return (
    <form className="vs" action="/vacancies" onSubmit={submit}>
      <div>
        <label htmlFor="vs-role">Должность</label>
        <input id="vs-role" name="role" placeholder="Например, бухгалтер" autoComplete="off" />
      </div>
      <div>
        <label htmlFor="vs-city">Город</label>
        <input id="vs-city" name="city" placeholder="Например, Москва" autoComplete="off" />
      </div>
      <button className="btn primary lg" type="submit">
        Найти
      </button>
    </form>
  );
}

function Lists({
  counts,
  signupLabel,
}: {
  readonly counts: HomeVacancyCounts;
  readonly signupLabel: React.ReactNode;
}) {
  return (
    <div className="v3">
      <div>
        <h3>По городам</h3>
        <ul>
          {HOME_VACANCY_CITIES.map(([slug, label]) => (
            <li key={slug}>
              <a href={`/vacancies/${slug}`}>
                {label}
                <Count value={counts.cities[slug]} />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3>По профессиям в Москве</h3>
        <ul>
          {HOME_VACANCY_ROLES.map(([slug, label]) => (
            <li key={slug}>
              <a href={`/vacancies/${HOME_VACANCY_ROLE_PLACE}/${slug}`}>
                {label}
                <Count value={counts.pairs[homePairKey(HOME_VACANCY_ROLE_PLACE, slug)]} />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="me">
        <h3>На какие вакансии вы подходите?</h3>
        <p>Загрузите резюме: у каждой вакансии появится процент совпадения с вашим опытом.</p>
        {signupLabel}
      </div>
    </div>
  );
}

export function LandingVacancies({
  onNavigate,
  signupLabel,
}: {
  readonly onNavigate: (path: string) => void;
  readonly signupLabel: React.ReactNode;
}) {
  const counts = useCounts();
  return (
    <section className="scr" id="vacancies" aria-labelledby="vacancies-heading">
      <div className="wrap">
        <div className="sh">
          <div>
            <span className="label">Вакансии</span>
            <h2 id="vacancies-heading">Найдите свою вакансию</h2>
          </div>
          <p>
            <a className="link" href="/vacancies">
              Все вакансии <ArrowRight className="ic" aria-hidden="true" />
            </a>
          </p>
        </div>
        <SearchForm onNavigate={onNavigate} />
        <Lists counts={counts} signupLabel={signupLabel} />
      </div>
    </section>
  );
}
