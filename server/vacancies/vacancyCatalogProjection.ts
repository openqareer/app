import type { WorkFormat } from '../../shared/workFormat';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { catalogPlaceOf, catalogRoleOf } from './vacancyCatalogFacets';
import { toCatalogEntry, type CatalogEntry, type CatalogEntryOptions } from './vacancyCatalogPage';

/**
 * A row that is safe to serve from the materialized public catalog.
 *
 * `clusterId` is deliberately kept beside the public fields: a detail request
 * may still fetch one cluster (and one full vacancy) after the list itself has
 * stayed entirely inside the narrow projection.
 */
export interface CatalogEntryRow extends CatalogEntry {
  readonly clusterId: string;
  readonly status: VacancyCluster['status'];
  readonly placeSlug?: string;
  readonly placeLabel?: string;
  readonly roleSlug?: string;
  readonly roleLabel?: string;
}

/** Convert a persisted cluster into the fields used by public catalog pages. */
export function catalogEntryRowOfCluster(
  cluster: VacancyCluster,
  options: CatalogEntryOptions = {},
): CatalogEntryRow | null {
  const entry = toCatalogEntry(cluster, options);
  if (!entry) return null;
  const place = catalogPlaceOf(entry);
  const role = catalogRoleOf(entry);
  return {
    ...entry,
    clusterId: cluster.id,
    status: cluster.status,
    ...(place ? { placeSlug: place.slug, placeLabel: place.label } : {}),
    ...(role ? { roleSlug: role.slug, roleLabel: role.label } : {}),
  };
}

/** A cursor is the complete ordering key, never an OFFSET disguised as a page. */
/** B918: чем было последнее слово поиска по названию — целым словом или его началом. */
export type LastWord = 'whole' | 'start';

export const asLastWord = (value: unknown): LastWord | undefined =>
  value === 'whole' || value === 'start' ? value : undefined;

export interface CatalogCursor {
  readonly publishedMs: number;
  readonly key: string;
  /** Только у поиска по названию: следующая страница ищет так же. */
  readonly lastWord?: LastWord;
  /**
   * B889: the first pages are mixed by employer inside a fixed window of the list;
   * this names the window (where it starts) and the page of it that comes next.
   */
  readonly mix?: { readonly startMs: number; readonly page: number };
  /** B889: страница начала списка (русские вакансии с зарплатой), которая идёт следующей. */
  readonly head?: number;
}

export interface CatalogEntriesQuery {
  readonly limit: number;
  readonly after?: CatalogCursor;
  readonly place?: string;
  readonly role?: string;
  /** B889: «Формат работы»; без него формат любой. */
  readonly format?: WorkFormat;
  /** B889: «Зарплата от», рублей в месяц; вакансии без зарплаты не показываются. */
  readonly salaryFrom?: number;
  /** B889: поле «Компания» в поиске: работодатель точно по названию, без учёта регистра. */
  readonly company?: string;
  /** B918: поле «Должность» вне подсказок: все эти слова есть в названии вакансии. */
  readonly title?: string;
  /** B918: города языка для поиска по названию: читаются все сразу, по дате. */
  readonly places?: readonly string[];
  /** B889: только русские вакансии с названной зарплатой — начало русского списка. */
  readonly ruSalaried?: boolean;
  /** B889: сколько строк просматривает страница с фильтром; без значения — `FACET_SCAN_CAP`. */
  readonly scanCap?: number;
  /** A total the caller already holds (bounded-stale); the store skips its count scan. */
  readonly knownTotal?: number;
}

export interface CatalogEntriesPage {
  readonly items: readonly CatalogEntryRow[];
  readonly total: number;
  readonly nextCursor?: CatalogCursor;
}

/** Opaque URL-safe representation used by public `?after=` links. */
export function encodeCatalogCursor(cursor: CatalogCursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url');
}

function mixOf(raw: unknown): CatalogCursor['mix'] {
  if (!raw || typeof raw !== 'object') return undefined;
  const { startMs, page } = raw as Record<string, unknown>;
  if (!Number.isSafeInteger(startMs) || !Number.isSafeInteger(page)) return undefined;
  if ((startMs as number) < 0 || (page as number) < 1 || (page as number) > 16) return undefined;
  return { startMs: startMs as number, page: page as number };
}

export function decodeCatalogCursor(raw: unknown): CatalogCursor | undefined {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 512) return undefined;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return undefined;
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.publishedMs !== 'number' ||
      !Number.isSafeInteger(candidate.publishedMs) ||
      candidate.publishedMs < 0 ||
      typeof candidate.key !== 'string' ||
      candidate.key.length === 0 ||
      candidate.key.length > 128
    ) {
      return undefined;
    }
    const mix = mixOf(candidate.mix);
    const head = Number.isSafeInteger(candidate.head) ? (candidate.head as number) : undefined;
    const lastWord = asLastWord(candidate.lastWord);
    return {
      publishedMs: candidate.publishedMs,
      key: candidate.key,
      ...(lastWord ? { lastWord } : {}),
      ...(mix ? { mix } : {}),
      ...(head !== undefined && head >= 0 && head <= 4 ? { head } : {}),
    };
  } catch {
    return undefined;
  }
}
