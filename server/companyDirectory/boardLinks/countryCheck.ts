import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { countryCodeFromNameOrCode } from '../../domain/geoCoordinates';
import { applicantCountries } from '../../vacancies/applicantLocations';
import { marketSalaryCountry } from '../../vacancies/marketSalary/marketSalaryCountry';
import { matchField, matchSource } from '../../vacancies/matchRowTable';

/**
 * B910: the same name in another country is a namesake. The company's countries come from its `geo` and
 * the national domain of its site, the board's from its open vacancies. Only two known sets without a
 * common country speak against a link; anything unknown is silent.
 */
const VACANCIES_MAX = 200;
/** National domains the whole world uses. */
const WORLD_DOMAINS = new Set([
  ...[
    'ai',
    'cc',
    'co',
    'eu',
    'fm',
    'gg',
    'gl',
    'io',
    'is',
    'ly',
    'me',
    'sh',
    'so',
    'su',
    'to',
    'tv',
  ],
  ...['vc', 'ws'],
]);

function countryOfSite(url: string | null): string | undefined {
  const host = url && URL.canParse(url) ? new URL(url).hostname : '';
  const zone = /\.([a-z]{2})$/.exec(host)?.[1];
  if (!zone || WORLD_DOMAINS.has(zone)) return undefined;
  return zone === 'uk' ? 'GB' : countryCodeFromNameOrCode(zone);
}

const countriesOfPlace = (place: string): readonly string[] => {
  const one = marketSalaryCountry(place);
  return [...applicantCountries(place), ...(one ? [one] : [])];
};

const hasPool = (database: DatabaseSync): boolean =>
  (
    database
      .prepare(
        `SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table'
          AND name IN ('vacancy_pool_index', 'vacancy_cluster_input', 'vacancy_match_row')`,
      )
      .get() as unknown as { n: number }
  ).n === 3;

export class CountryCheck {
  private readonly company: StatementSync;
  private places: StatementSync | undefined;

  constructor(private readonly database: DatabaseSync) {
    this.company = database.prepare(
      'SELECT geo, website_url AS site, careers_url AS careers FROM company_directory WHERE company_key = ?',
    );
  }

  /** The board is read only for a company whose country is known. */
  differ(companyKey: string, sourceId: string): boolean {
    const own = this.companyCountries(companyKey);
    if (own.length === 0) return false;
    const board = this.boardCountries(sourceId);
    return board.size > 0 && !own.some((code) => board.has(code));
  }

  private companyCountries(companyKey: string): readonly string[] {
    const row = this.company.get(companyKey) as
      { geo: string | null; site: string | null; careers: string | null } | undefined;
    if (!row) return [];
    const named = (row.geo ?? '')
      .split(/[,;|/]+/)
      .map((part) => countryCodeFromNameOrCode(part.trim()));
    return [...named, countryOfSite(row.site), countryOfSite(row.careers)].filter(
      (code) => code !== undefined,
    );
  }

  private boardCountries(sourceId: string): ReadonlySet<string> {
    if (!this.places && !hasPool(this.database)) return new Set();
    this.places ??= this.database
      .prepare(`SELECT DISTINCT ${matchField('c.projection', 'location')} AS place
      FROM (SELECT ${matchSource('i.id')} AS projection FROM vacancy_pool_index i
        WHERE i.source_id = ? AND i.expired = 0 LIMIT ${VACANCIES_MAX}) c WHERE c.projection IS NOT NULL`);
    const rows = this.places.all(sourceId) as unknown as { place: string | null }[];
    return new Set(rows.flatMap(({ place }) => (place ? countriesOfPlace(place) : [])));
  }
}
