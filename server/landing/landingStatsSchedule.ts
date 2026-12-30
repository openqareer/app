/**
 * B535: timers for the landing's pool numbers.
 * - Maintenance process: compute and write `landing_stats` every 3 hours.
 * - Web server: read that one row every 5 minutes into the in-memory cache.
 */
import { setUsRoles, type CountryRole } from '../salaryMarket/countryRoles';
import { DatabaseSync } from 'node:sqlite';
import { labelledTimer } from '../observability/backgroundSteps';
import { schedulePersistedJob } from '../maintenance/persistedJobSchedule';
import { landingStatsRowIsCurrent } from './landingStatsRow';
import { writeFreshLanding } from './landingFreshRefresh';
import { setLandingStats } from './landingStatsCache';
import { heavyRead } from '../maintenance/heavyReads/runHeavyRead';
import { setCatalogSources, type CatalogSourceCount } from '../vacancies/catalogSources';
import { setPublicSalaryCache, type PublicSnapshot } from '../salaryMarket/publicSalaryCache';
import { cachedCountryCatalog, setCountryCatalog } from '../salaryMarket/countryCatalogCache';
import { foreignCatalogCodes } from '../salaryMarket/countryCatalog';
import { runWebRefresh, type RunWebRefreshOptions } from '../webRefresh/runWebRefresh';
import type { WebRefreshJob } from '../webRefresh/refreshParts';
import { REPORT_MARKETS } from '../../shared/foreignReport';
import { cachedCountryReport, setCountryReport } from '../salaryMarket/countryReportCache';

interface StatsLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

const JOB_FIRST_RUN_MS = 60_000;
/**
 * Прод 10.12: расчёт читает пул целиком (≈10 ГБ за запуск, 34 запуска за сутки, 325 с каждый) при 7,9 ГБ ОЗУ
 * и вытесняет горячий кеш. Страница лендинга терпит трёхчасовую давность: веб читает готовую строку.
 */
export const LANDING_JOB_INTERVAL_MS = 3 * 60 * 60_000;
const REFRESH_INTERVAL_MS = 5 * 60_000;
/** B702: счёт по городам шести стран читает много страниц базы, а цифры за полчаса почти не меняются. */
const COUNTRY_REFRESH_INTERVAL_MS = 30 * 60_000;
/** B927: полный пересчёт ждёт своей очереди и переживает не каждую выкатку, быстрая часть — нет. */
const FRESH_FIRST_RUN_MS = 2 * 60_000;
const FRESH_INTERVAL_MS = 30 * 60_000;
const MESSAGE_CHARS = 300;

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : 'UnknownError';
}

/** B927: без текста причина падения не видна. Тексты расчёта и SQLite данных людей не несут. */
function failure(error: unknown): { errorName: string; errorMessage: string } {
  const text = error instanceof Error ? error.message : String(error);
  return { errorName: errorName(error), errorMessage: text.slice(0, MESSAGE_CHARS) };
}

/** Число за 24 часа и ленты главной: читаются за секунды и пишутся в готовую строку. */
function scheduleFreshLanding(database: DatabaseSync, log: StatsLog): () => void {
  let running = false;
  const read = async () => {
    if (running) return;
    running = true;
    try {
      const fresh = await heavyRead(database, 'landingFresh', { nowMs: Date.now() }, log);
      if (fresh && writeFreshLanding(database, fresh)) {
        log.info({ newToday: fresh.newToday }, 'landing-fresh-written');
      }
    } catch (error: unknown) {
      log.error(failure(error), 'landing-fresh-failed');
    } finally {
      running = false;
    }
  };
  const refresh = labelledTimer('landing-fresh', read, (error) =>
    log.error(failure(error), 'landing-fresh-failed'),
  );
  const first = setTimeout(refresh, FRESH_FIRST_RUN_MS);
  const every = setInterval(refresh, FRESH_INTERVAL_MS);
  first.unref();
  every.unref();
  return () => {
    clearTimeout(first);
    clearInterval(every);
  };
}

/**
 * B890: a stored row in the format before B890 serves the site with fewer fields; the saved term of the
 * job (three hours) would leave it so. Forgetting the last run makes the job start after `JOB_FIRST_RUN_MS`.
 */
function forgetLastRunWhenRowIsOld(database: DatabaseSync, log: StatsLog): void {
  try {
    if (landingStatsRowIsCurrent(database)) return;
    database.exec(
      'CREATE TABLE IF NOT EXISTS maintenance_job_runs (job TEXT PRIMARY KEY, finished_ms INTEGER NOT NULL)',
    );
    database.prepare('DELETE FROM maintenance_job_runs WHERE job = ?').run('landing-stats');
  } catch (error: unknown) {
    log.error({ errorName: errorName(error) }, 'landing-stats-row-check-failed');
  }
}

/** Maintenance process only: the counts scan the whole pool index. */
export function scheduleLandingStatsJob(database: DatabaseSync, log: StatsLog): () => void {
  // B649-3: the counts read in their own thread (117–160 s on the loop, 12.11).
  const run = async (): Promise<boolean> => {
    const started = Date.now();
    try {
      // B649-5: поток сам пишет итоги порциями; в главный поток — только сводка.
      const summary = await heavyRead(database, 'landingWrite', { nowMs: Date.now() }, log);
      log.info({ ...summary.chips }, 'catalog-chips-written');
      log.info(
        {
          ms: Date.now() - started,
          active: summary.active,
          rows: summary.rows,
          sourcesRows: summary.sources.written,
          sourcesTransactions: summary.sources.transactions,
          salaryRows: summary.salaryStats.written,
          salaryTransactions: summary.salaryStats.transactions,
          ...Object.fromEntries(
            Object.entries(summary.phasesMs).map(([phase, ms]) => [`${phase}Ms`, ms]),
          ),
          windows: summary.windows,
        },
        'landing-stats-written',
      );
      return true;
    } catch (error: unknown) {
      log.error({ ...failure(error), ms: Date.now() - started }, 'landing-stats-failed');
      return false;
    }
  };
  forgetLastRunWhenRowIsOld(database, log);
  const stopFull = schedulePersistedJob(database, log, {
    job: 'landing-stats',
    heavy: 'short',
    firstRunMs: JOB_FIRST_RUN_MS,
    intervalMs: LANDING_JOB_INTERVAL_MS,
    run,
  });
  const stopFresh = scheduleFreshLanding(database, log);
  return () => {
    stopFull();
    stopFresh();
  };
}

/**
 * Web server: one row and the sources list (57 thousand rows). Прод 10.12: чтение — в потоке
 * (`web-refresh-worker.mjs`), главный поток принимает готовые части по 2 тысячи строк.
 */
export function scheduleLandingStatsRefresh(
  databasePath: string,
  log: StatsLog,
  options: RunWebRefreshOptions = {},
): () => void {
  let running = false;
  const read = async () => {
    if (running) return;
    running = true;
    try {
      const sources: CatalogSourceCount[] = [];
      await runWebRefresh(
        { path: databasePath, job: 'landing', sitemapSeen: null },
        (part) => {
          if (part.kind === 'landing' && part.stats) setLandingStats(part.stats);
          else if (part.kind === 'sources') sources.push(...part.rows);
        },
        options,
      );
      setCatalogSources(sources);
    } catch (error: unknown) {
      log.error({ errorName: errorName(error) }, 'landing-stats-refresh-failed');
    } finally {
      running = false;
    }
  };
  const refresh = labelledTimer('web:landing-refresh', read, (error) =>
    log.error({ errorName: errorName(error) }, 'landing-stats-refresh-failed'),
  );
  refresh();
  const every = setInterval(refresh, REFRESH_INTERVAL_MS);
  every.unref();
  return () => clearInterval(every);
}

/** Web server: срезы зарплат для страницы `/salaries/:role` — в память раз в 5 минут, чтение в потоке. */
export function scheduleSalaryMarketRefresh(
  databasePath: string,
  log: StatsLog,
  options: RunWebRefreshOptions = {},
): () => void {
  let running = false;
  const read = async () => {
    if (running) return;
    running = true;
    try {
      const snapshots = new Map<string, PublicSnapshot>();
      let index: Parameters<typeof setPublicSalaryCache>[1] = [];
      const usRoles: CountryRole[] = [];
      await runWebRefresh(
        { path: databasePath, job: 'salary', sitemapSeen: null },
        (part) => {
          if (part.kind === 'salary-index') index = part.index;
          else if (part.kind === 'salary-snapshot') snapshots.set(part.role, part.snapshot);
          else if (part.kind === 'salary-us-role') usRoles.push(part.role);
        },
        options,
      );
      setPublicSalaryCache(snapshots, index);
      if (snapshots.size > 0) setUsRoles(usRoles);
    } catch (error: unknown) {
      log.error({ errorName: errorName(error) }, 'salary-market-refresh-failed');
    } finally {
      running = false;
    }
  };
  const refresh = labelledTimer('web:salary-refresh', read, (error) =>
    log.error({ errorName: errorName(error) }, 'salary-market-refresh-failed'),
  );
  refresh();
  const every = setInterval(refresh, REFRESH_INTERVAL_MS);
  every.unref();
  return () => clearInterval(every);
}

/** B921: вилки GB, ES, FR меняются медленно, отдельный расчёт раз в 6 часов. */
const FOREIGN_COUNTRY_REFRESH_INTERVAL_MS = 6 * 60 * 60_000;

export interface CountryRefreshOptions extends RunWebRefreshOptions {
  /** `false` выключает расчёт GB, ES, FR. */
  readonly foreign?: boolean;
  /** `false` выключает отчёты стран на других языках. */
  readonly reports?: boolean;
}

/** Пока у страны нет цифр — каждые полчаса, потом раз в 6 часов. */
function refreshDue(anyMissing: () => boolean): () => boolean {
  let last = Number.NEGATIVE_INFINITY;
  return () => {
    if (!anyMissing() && Date.now() - last < FOREIGN_COUNTRY_REFRESH_INTERVAL_MS) return false;
    last = Date.now();
    return true;
  };
}

/** Один расчёт стран: готовые части — в память, ошибки — в журнал, прежние цифры остаются. */
function countryReader(databasePath: string, log: StatsLog, options: CountryRefreshOptions) {
  return async (job: WebRefreshJob): Promise<void> => {
    try {
      await runWebRefresh(
        { path: databasePath, job, sitemapSeen: null },
        (part) => {
          if (part.kind === 'country-catalog') setCountryCatalog(part.code, part.catalog);
          else if (part.kind === 'country-report') setCountryReport(part.code, part.report);
          else if (part.kind === 'country-failed')
            log.error(
              { code: part.code, errorMessage: part.message.slice(0, MESSAGE_CHARS) },
              'country-catalog-refresh-failed',
            );
        },
        options,
      );
    } catch (error: unknown) {
      log.error(failure(error), 'country-catalog-refresh-failed');
    }
  };
}

/**
 * Web server: каталог стран для `/salaries/:country` — в память, чтение в потоке. Расчёты идут
 * по одному: оба читают те же таблицы. Ошибка оставляет в памяти прежние цифры.
 */
export function scheduleCountryCatalogRefresh(
  databasePath: string,
  log: StatsLog,
  options: CountryRefreshOptions = {},
): () => void {
  const pending = new Set<WebRefreshJob>();
  let queue = Promise.resolve();
  const failed = (error: unknown) => log.error(failure(error), 'country-catalog-refresh-failed');
  const read = countryReader(databasePath, log, options);
  const every = (
    job: WebRefreshJob,
    label: string,
    intervalMs: number,
    due: () => boolean = () => true,
  ) => {
    const enqueue = async () => {
      if (pending.has(job) || !due()) return;
      pending.add(job);
      queue = queue.then(() => read(job).finally(() => pending.delete(job)));
      await queue;
    };
    const refresh = labelledTimer(label, enqueue, failed);
    refresh();
    const timer = setInterval(refresh, intervalMs);
    timer.unref();
    return timer;
  };
  const timers = [every('countries', 'web:country-refresh', COUNTRY_REFRESH_INTERVAL_MS)];
  if (options.foreign !== false)
    timers.push(
      every(
        'foreign-countries',
        'web:foreign-country-refresh',
        COUNTRY_REFRESH_INTERVAL_MS,
        refreshDue(() => foreignCatalogCodes().some((code) => !cachedCountryCatalog(code))),
      ),
    );
  if (options.reports !== false)
    timers.push(
      every(
        'country-reports',
        'web:country-report-refresh',
        COUNTRY_REFRESH_INTERVAL_MS,
        refreshDue(() => REPORT_MARKETS.some((market) => !cachedCountryReport(market.code))),
      ),
    );
  return () => timers.forEach(clearInterval);
}
