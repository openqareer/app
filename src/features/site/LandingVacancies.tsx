import React from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { t, interfaceLocale } from '../../../shared/i18n/t';
import { pageSiteCode } from '../../../shared/publicSiteChrome';
import {
  HOME_VACANCY_CITIES,
  HOME_VACANCY_ROLES,
  HOME_VACANCY_ROLE_PLACE,
  LANGUAGE_HOME_CITIES,
  homePairKey,
  type HomeVacancyCounts,
} from '../../../shared/landingVacancyLinks';
import { pageHref } from './pageHref';

type SearchEntry = readonly [string, string, number, string?];

interface SearchIndex {
  readonly cities: readonly SearchEntry[];
  readonly roles: readonly SearchEntry[];
}

/** Корень каталога на языке страницы; `null` — каталога на этом языке ещё нет (B918). */
export function catalogRoot(): string | null {
  return pageHref('/vacancies');
}

function isIndex(value: unknown): value is SearchIndex {
  const candidate = value as Partial<SearchIndex> | null;
  return Array.isArray(candidate?.cities) && Array.isArray(candidate?.roles);
}

async function loadIndex(root: string): Promise<SearchIndex | null> {
  try {
    const response = await fetch(`${root}/search-index.json`);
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
export function vacancySearchPath(
  index: SearchIndex | null,
  role: string,
  city: string,
  root = '/vacancies',
): string {
  if (!index) return root;
  const place = findEntry(index.cities, city);
  const kind = findEntry(index.roles, role);
  if (kind) return `${root}/${place?.[0] ?? kind[3] ?? ''}/${kind[0]}`.replace('//', '/');
  return place ? `${root}/${place[0]}` : root;
}

function formatCount(value: number): string {
  return value.toLocaleString(interfaceLocale());
}

const NO_COUNTS: HomeVacancyCounts = { cities: {}, pairs: {} };

async function loadCounts(root: string): Promise<HomeVacancyCounts> {
  try {
    const response = await fetch(`${root}/home-counts.json`);
    if (!response.ok) return NO_COUNTS;
    const body = (await response.json()) as Partial<HomeVacancyCounts> | null;
    return { cities: body?.cities ?? {}, pairs: body?.pairs ?? {} };
  } catch {
    return NO_COUNTS;
  }
}

/** Counts arrive after the page is loaded, so the markup carries no number. */
function useCounts(root: string | null): HomeVacancyCounts {
  const [counts, setCounts] = React.useState<HomeVacancyCounts>(NO_COUNTS);
  React.useEffect(() => {
    let alive = true;
    if (!root) return undefined;
    void loadCounts(root).then((next) => {
      if (alive) setCounts(next);
    });
    return () => {
      alive = false;
    };
  }, [root]);
  return counts;
}

function Count({ value }: { readonly value: number | undefined }) {
  return value ? <span>{formatCount(value)}</span> : null;
}

function SearchForm({
  root,
  onNavigate,
}: {
  readonly root: string;
  readonly onNavigate: (path: string) => void;
}) {
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const role = String(data.get('role') ?? '');
    const city = String(data.get('city') ?? '');
    void loadIndex(root).then((index) => {
      const path = vacancySearchPath(index, role, city, root);
      // Каталог на другом языке — серверная страница, маршрутизатор приложения её не знает.
      if (pageSiteCode() === 'ru') onNavigate(path);
      else window.location.assign(path);
    });
  };
  return (
    <form className="vs" action={root} onSubmit={submit}>
      <div>
        <label htmlFor="vs-role">{t('Должность')}</label>
        <input id="vs-role" name="role" placeholder={t('Например, бухгалтер')} autoComplete="off" />
      </div>
      <div>
        <label htmlFor="vs-city">{t('Город')}</label>
        <input id="vs-city" name="city" placeholder={t('Например, Москва')} autoComplete="off" />
      </div>
      <button className="btn primary lg" type="submit">
        {t('Найти')}
      </button>
    </form>
  );
}

interface LinkRow {
  readonly href: string;
  readonly label: string;
  readonly count: number | undefined;
}

function LinkColumn({
  title,
  rows,
}: {
  readonly title: string;
  readonly rows: readonly LinkRow[];
}) {
  return (
    <div>
      <h3>{title}</h3>
      <ul>
        {rows.map((row) => (
          <li key={row.href}>
            <a href={row.href}>
              {row.label}
              <Count value={row.count} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Колонки ссылок: у русской города и профессии Москвы, у других языков два столбца городов. */
function linkColumns(root: string, counts: HomeVacancyCounts) {
  const code = pageSiteCode();
  const cityRow = ([slug, label]: readonly [string, string]): LinkRow => ({
    href: `${root}/${slug}`,
    label,
    count: counts.cities[slug],
  });
  if (code !== 'ru') {
    const cities = LANGUAGE_HOME_CITIES[code];
    return [
      { title: t('По городам'), rows: cities.slice(0, 5).map(cityRow) },
      { title: t('Ещё города'), rows: cities.slice(5).map(cityRow) },
    ];
  }
  return [
    { title: t('По городам'), rows: HOME_VACANCY_CITIES.map(cityRow) },
    {
      title: t('По профессиям в Москве'),
      rows: HOME_VACANCY_ROLES.map(([slug, label]) => ({
        href: `${root}/${HOME_VACANCY_ROLE_PLACE}/${slug}`,
        label,
        count: counts.pairs[homePairKey(HOME_VACANCY_ROLE_PLACE, slug)],
      })),
    },
  ];
}

/**
 * B874: пока каталога на языке страницы нет, блок называет, что человек получит с резюме:
 * ссылок на русский каталог здесь не бывает.
 */
function factColumns() {
  return [
    {
      title: t('Один список без дублей'),
      text: t('Вакансии из разных источников собраны вместе, повторы убраны.'),
    },
    {
      title: t('Процент совпадения'),
      text: t('У каждой вакансии видно, насколько она совпадает с вашим опытом.'),
    },
  ];
}

function Lists({
  root,
  counts,
  signupLabel,
}: {
  readonly root: string | null;
  readonly counts: HomeVacancyCounts;
  readonly signupLabel: React.ReactNode;
}) {
  return (
    <div className="v3">
      {root
        ? linkColumns(root, counts).map((column) => (
            <LinkColumn key={column.title} title={column.title} rows={column.rows} />
          ))
        : factColumns().map((column) => (
            <div key={column.title}>
              <h3>{column.title}</h3>
              <p>{column.text}</p>
            </div>
          ))}
      <div className="me">
        <h3>{t('На какие вакансии вы подходите?')}</h3>
        <p>
          {t('Загрузите резюме: у каждой вакансии появится процент совпадения с вашим опытом.')}
        </p>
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
  const root = catalogRoot();
  const counts = useCounts(root);
  return (
    <section className="scr" id="vacancies" aria-labelledby="vacancies-heading">
      <div className="wrap">
        <div className="sh">
          <div>
            <span className="label">{t('Вакансии')}</span>
            <h2 id="vacancies-heading">{t('Найдите свою вакансию')}</h2>
          </div>
          {root ? (
            <p>
              <a className="link" href={root}>
                {t('Все вакансии')} <ArrowRight className="ic" aria-hidden="true" />
              </a>
            </p>
          ) : null}
        </div>
        {root ? <SearchForm root={root} onNavigate={onNavigate} /> : null}
        <Lists root={root} counts={counts} signupLabel={signupLabel} />
      </div>
    </section>
  );
}
