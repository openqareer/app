/**
 * B643-8: `vacancy_company` for aggregator, hh and LinkedIn search rows. The
 * directory index is read in pages (165k companies, B644), then the live pool
 * is walked by id cursor in short transactions. A pass rewrites only rows
 * whose link changed; after the end it pauses 6 h and starts over, which also
 * covers rows taken in since the last pass. Rollback: OPENQAREER_AGGREGATOR_COMPANY_OFF=1.
 */
import type { DatabaseSync } from 'node:sqlite';
import { buildLinkageIndex, type DirectoryRow, type LinkageIndex } from './placementLinkage';
import { linkAggregatorRow } from './aggregatorLinkage';
import { PLACEMENT_TABLES } from './placementSchema';
import { recordCompanyPlacements } from './placementWriter';
import { resolveCompanyFromAggregator, updateCompanySiteFromAggregator } from './aggregatorCompanyResolve';
import { nameKey } from '../freehire/freehireImport';
import { createPassCursor, type PassCursor } from '../../maintenance/passCursor';

export interface AggregatorBackfillReport {
  readonly done: boolean;
  readonly processed: number;
  readonly linked: number;
  readonly unlinked: number;
  readonly linkedTotal: number;
  readonly changedTotal: number;
  /** B761: строк пула просмотрено за весь проход, включая до перезапусков. */
  readonly scannedTotal: number;
  readonly ms: number;
}

const DIRECTORY_PAGE = 5_000;
const DEFAULT_CHUNK = 200;
export const AGGREGATOR_TICK_BUDGET_MS = 100;
/**
 * Прод 10.12: транзакция на 200 строк держала блокировку записи до 3,6 с (245 раз за сутки, ~1000 записей
 * в каждой), потому что строка читает холодные страницы внутри блокировки. Транзакция закрывается по
 * времени; недоработанные строки читаются следующим шагом заново.
 */
export const AGGREGATOR_WRITE_BUDGET_MS = 40;
export const AGGREGATOR_PASS_PAUSE_MS = 6 * 60 * 60_000;
/** Проход идёт часами: без промежуточной строки в журнале о нём ничего не известно. */
const AGGREGATOR_PROGRESS_MS = 10 * 60_000;

interface PassState {
  readonly cursor: string;
  readonly linked: number;
  readonly changed: number;
  readonly scanned: number;
  /** Когда закончен прошлый проход; `null` — проход идёт. */
  readonly finishedAtMs: number | null;
}

function isPassState(value: unknown): value is PassState {
  const state = value as Partial<PassState> | null;
  return (
    typeof state?.cursor === 'string' &&
    [state.linked, state.changed, state.scanned].every(Number.isFinite) &&
    (state.finishedAtMs === null || Number.isFinite(state.finishedAtMs))
  );
}

interface PoolRow { id: string; source_id: string; company: string | null; person: number | null; employer: string | number | null; site: string | null }

export interface AggregatorBackfillOptions {
  chunk?: number;
  now?: () => number;
  autoResolve?: boolean;
}

export class AggregatorCompanyBackfill {
  private directory: DirectoryRow[] = [];
  private directoryCursor: string | undefined = '';
  private index: LinkageIndex | undefined;
  private names = new Map<string, string>();
  private hhEmployers = new Map<string, string>();
  private cursor = '';
  private linkedTotal = 0;
  private changedTotal = 0;
  private scannedTotal = 0;
  private finishedAtMs: number | null = null;
  private readonly state: PassCursor<PassState>;
  private readonly chunk: number;
  private readonly now: () => number;
  private readonly autoResolve: boolean;

  constructor(private readonly db: DatabaseSync, options: AggregatorBackfillOptions = {}) {
    this.chunk = options.chunk ?? DEFAULT_CHUNK;
    this.now = options.now ?? Date.now;
    this.autoResolve = options.autoResolve ?? (process.env.OPENQAREER_AGGREGATOR_AUTO_RESOLVE === '1');
    db.exec(PLACEMENT_TABLES);
    this.state = createPassCursor(db, { name: 'aggregator-company', version: '1', accepts: isPassState });
    const saved = this.state.load();
    if (!saved) return;
    this.cursor = saved.cursor;
    this.linkedTotal = saved.linked;
    this.changedTotal = saved.changed;
    this.scannedTotal = saved.scanned;
    this.finishedAtMs = saved.finishedAtMs;
  }

  /** Раньше этого времени новый проход не начинать: пауза после прошлого. */
  get resumeAtMs(): number {
    return this.finishedAtMs === null ? 0 : this.finishedAtMs + AGGREGATOR_PASS_PAUSE_MS;
  }

  /** One page of the directory or one chunk of the pool. */
  step(): AggregatorBackfillReport {
    const startedAt = this.now();
    if (!this.index) return this.readDirectoryPage(startedAt);
    const rows = this.db
      .prepare(
        `SELECT i.id, i.source_id, json_extract(c.cluster_json,'$.company') AS company,
                json_extract(c.cluster_json,'$.employerIsPerson') AS person,
                json_extract(c.cluster_json,'$.employerId') AS employer,
                json_extract(c.cluster_json,'$.employerSite') AS site
           FROM vacancy_pool_index i JOIN vacancy_cluster_input c ON c.id = i.id
          WHERE i.id > ? AND i.expired = 0 ORDER BY i.id LIMIT ?`,
      )
      .all(this.cursor, this.chunk) as unknown as PoolRow[];
    const { linked, unlinked, processed, done } = this.write(rows, rows.length < this.chunk);
    const report = { done, processed, linked, unlinked, linkedTotal: this.linkedTotal, changedTotal: this.changedTotal, scannedTotal: this.scannedTotal, ms: this.now() - startedAt };
    if (done) this.reset();
    return report;
  }

  private readDirectoryPage(startedAt: number): AggregatorBackfillReport {
    const page = this.db
      .prepare(
        `SELECT company_key AS companyKey, company_name AS companyName, website_url AS websiteUrl,
                ats_provider AS atsProvider, ats_slug AS atsSlug
           FROM company_directory WHERE company_key > ? ORDER BY company_key LIMIT ?`,
      )
      .all(this.directoryCursor ?? '', DIRECTORY_PAGE) as unknown as DirectoryRow[];
    this.directory.push(...page);
    this.directoryCursor = page.at(-1)?.companyKey ?? this.directoryCursor;
    if (page.length < DIRECTORY_PAGE) {
      this.index = buildLinkageIndex(this.directory);
      this.names = new Map(this.directory.map((row) => [row.companyKey, row.companyName]));
      this.hhEmployers = this.readHhEmployers();
      this.directory = [];
    }
    return { done: false, processed: 0, linked: 0, unlinked: 0, linkedTotal: this.linkedTotal, changedTotal: this.changedTotal, scannedTotal: this.scannedTotal, ms: this.now() - startedAt };
  }

  /** B643: hh employer id → company, from links on company sites (`hh:<id>` placements). */
  private readHhEmployers(): Map<string, string> {
    const rows = this.db
      .prepare(`SELECT substr(placement_id, 4) AS employerId, company_key AS companyKey FROM company_placement
                 WHERE placement_id LIKE 'hh:%' AND company_key IS NOT NULL`)
      .all() as unknown as { employerId: string; companyKey: string }[];
    return new Map(rows.map((row) => [row.employerId, row.companyKey]));
  }

  private handleLinkedRow(
    row: PoolRow,
    link: { companyKey: string; how: import('./aggregatorLinkage').LinkHow },
    nowMs: number,
  ): void {
    if (row.site && link.how === 'exact_name') {
      if (this.autoResolve) {
        updateCompanySiteFromAggregator(this.db, link.companyKey, row.site, nowMs);
      } else {
        recordCompanyPlacements(this.db, link.companyKey, { boards: [], siteUrl: row.site, discoveredBy: 'aggregator_site' }, nowMs);
      }
    }
    if (row.employer !== null && row.employer !== undefined && this.autoResolve) {
      recordCompanyPlacements(this.db, link.companyKey, {
        boards: [],
        hhEmployerIds: [String(row.employer)],
        discoveredBy: 'aggregator_site',
      }, nowMs);
      this.hhEmployers.set(String(row.employer), link.companyKey);
    }
  }

  private handleUnlinkedRow(
    row: PoolRow,
    index: LinkageIndex,
    nowMs: number,
  ): import('./aggregatorCompanyResolve').AutoResolvedCompany | null {
    if (!this.autoResolve) return null;
    const auto = resolveCompanyFromAggregator(
      this.db,
      {
        company: row.company ?? '',
        site: row.site,
        employerId: row.employer,
        sourceId: row.source_id,
        sampleVacancyId: row.id,
        employerIsPerson: row.person === 1,
      },
      nowMs,
    );
    if (!auto) return null;
    this.names.set(auto.companyKey, row.company!);
    (index.byKey as Set<string>).add(auto.companyKey);
    (index.byName as Map<string, string | null>).set(nameKey(row.company!), auto.companyKey);
    if (row.employer !== null && row.employer !== undefined) {
      this.hhEmployers.set(String(row.employer), auto.companyKey);
    }
    return auto;
  }

  /** Порция и курсор за ней пишутся одной транзакцией. */
  private write(rows: readonly PoolRow[], lastPage: boolean): { linked: number; unlinked: number; processed: number; done: boolean } {
    const writeRow = this.rowWriter();
    const nowMs = this.now();
    let linked = 0;
    let processed = 0;
    let done = false;
    let cursor = this.cursor;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const row of rows) {
        if (processed > 0 && this.now() - nowMs >= AGGREGATOR_WRITE_BUDGET_MS) break;
        processed += 1;
        if (writeRow(row, nowMs)) linked += 1;
      }
      cursor = processed > 0 ? rows[processed - 1]!.id : cursor;
      done = lastPage && processed === rows.length;
      this.state.save(
        done
          ? { cursor: '', linked: 0, changed: 0, scanned: 0, finishedAtMs: nowMs }
          : { cursor, linked: this.linkedTotal + linked, changed: this.changedTotal, scanned: this.scannedTotal + processed, finishedAtMs: null },
      );
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    this.cursor = cursor;
    this.linkedTotal += linked;
    this.scannedTotal += processed;
    return { linked, unlinked: processed - linked, processed, done };
  }

  /** Связывает одну строку пула; `true` — у неё есть компания. */
  private rowWriter(): (row: PoolRow, nowMs: number) => boolean {
    const index = this.index!;
    const upsert = this.db.prepare(
      `INSERT INTO vacancy_company (vacancy_id, company_key, match_how, linked_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(vacancy_id) DO UPDATE SET company_key = excluded.company_key, match_how = excluded.match_how, linked_at = excluded.linked_at
       WHERE vacancy_company.company_key <> excluded.company_key OR vacancy_company.match_how <> excluded.match_how`,
    );
    const drop = this.db.prepare(`DELETE FROM vacancy_company WHERE vacancy_id = ?`);
    return (row, nowMs) => {
      const employerCompanyKey = row.employer === null ? undefined : this.hhEmployers.get(String(row.employer));
      const link = linkAggregatorRow(
        { sourceId: row.source_id, company: row.company, employerIsPerson: row.person === 1, employerCompanyKey },
        index,
        (key) => this.names.get(key),
      );
      if (link.status === 'linked') {
        this.changedTotal += Number(upsert.run(row.id, link.companyKey, link.how, nowMs).changes);
        this.handleLinkedRow(row, link, nowMs);
        return true;
      }
      const auto = this.handleUnlinkedRow(row, index, nowMs);
      this.changedTotal += Number(
        (auto ? upsert.run(row.id, auto.companyKey, auto.how, nowMs) : drop.run(row.id)).changes,
      );
      return Boolean(auto);
    };
  }

  /** The next pass rereads the directory: companies added meanwhile take part. */
  private reset(): void {
    this.cursor = '';
    this.directoryCursor = '';
    this.index = undefined;
    this.names = new Map();
    this.hhEmployers = new Map();
    this.linkedTotal = 0;
    this.changedTotal = 0;
    this.scannedTotal = 0;
  }
}

export class AggregatorCompanyTicker {
  private nextPassAt: number;
  private reportedAt: number;

  constructor(
    private readonly backfill: Pick<AggregatorCompanyBackfill, 'step'> & { readonly resumeAtMs?: number },
    private readonly now: () => number = Date.now,
  ) {
    this.nextPassAt = backfill.resumeAtMs ?? 0;
    this.reportedAt = now();
  }

  tick(): AggregatorBackfillReport | undefined {
    const startedAt = this.now();
    if (startedAt < this.nextPassAt) return undefined;
    let report: AggregatorBackfillReport | undefined;
    while (this.now() - startedAt < AGGREGATOR_TICK_BUDGET_MS) {
      report = this.backfill.step();
      if (report.done) {
        this.nextPassAt = this.now() + AGGREGATOR_PASS_PAUSE_MS;
        this.reportedAt = this.now();
        return report;
      }
    }
    if (this.now() - this.reportedAt < AGGREGATOR_PROGRESS_MS) return undefined;
    this.reportedAt = this.now();
    return report;
  }
}
