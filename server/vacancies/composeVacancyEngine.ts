import { AGED_BOARDS_PER_TICK, AGED_BOARD_MIN_FREE_MB, type AgedBoardOptions } from './agedBoards';
import { readDiskCapacity } from './diskCapacity';
import type { AbsorbRedirectOptions } from './absorbRedirects/absorbRedirects';
import { useCursorFile, useHeldCount } from './platforms/platformSources';
import { useReadingPositions } from './readingPosition';
import type { VacancyPoolStore } from './vacancyPoolStore';
import { DatabaseRuleRuntime } from '../companyDirectory/readingRules/ruleRuntime';
import { NEW_BOARDS_PER_DAY_ENV, readRolloutPlacementBoards } from './placementBoardRollout';
import { registryFingerprintNow } from './registryFingerprint';
import { abortableSleep } from './abortableSleep';
import {
  MAINTENANCE_SNAPSHOT_MAX_AGE_MS,
  REGISTRY_SNAPSHOT_MAX_AGE_MS,
  type RegistryInputs,
  readRegistrySnapshot,
  registrySnapshotPath,
  writeRegistrySnapshot,
} from './registrySnapshot';
import { readVerifiedRequestedAts } from './verifiedRequestedAts';
import { readAdminRequestedSource, readAdminSources } from './adminLinkSources';
import { collectorPath, openCollectorIntake, type CollectorIntake } from './collectorIntake';
import type { CollectorLog } from './collectorBuffer';
import { SwitchedOffCache, readSwitchedOffSources } from './switchedOffSources';
import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { readLinkedinPoolJobs } from './linkedinPoolSource';
import type { SourceReading } from './multiSourceVacancyEngine';
import { currentFanDemand } from './jobspyFan';
import { searchHhVacancies } from '../connectors/hhVacancySearch';
import { searchRemotiveVacancies } from '../connectors/remotiveVacancySearch';
import { HhCrawlCoordinator } from './hhCrawlCoordinator';
import { createHhCrawlSettings, type SqliteHhCrawlSettings } from './hhCrawlSettings';
import { buildHhPageFetcher, type HhFetchEvent } from './hhSearchTransport';
import type { HhSearchTransport } from './hhSearchFetcher';
import { createHhTextPauseStore } from './hhTextPause';
import { HhTextRateController } from './hhTextRate';
import { parseRereadSince } from './onceReread';
import type { LaneSeats } from './laneSeats';
import type { ReadingDayLog } from './readingDay';
import { sourceQueueOn } from './sourceQueueFlag';
import { createLinkedinLivenessProbe } from './linkedinGuestLiveness';
import { HostPace } from './hostPace';
import { HhVacancyDescriptionLoader } from './hhVacancyDescription';
import { createHttpLinkProbe } from './linkLivenessProbe';
import {
  buildMultiSourceFetcher,
  fetchRobotsTxt,
  type MultiSourceFetcherDeps,
} from './multiSourceFetcher';
import type { LinkProbe } from './linkLivenessProbe';
import {
  MultiSourceVacancyEngine,
  type ReclusterMode,
  type SourceFetcher,
} from './multiSourceVacancyEngine';
import type { LinkedinGuestBudget } from './linkedinGuestBudget';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import {
  planCompanyChannels,
  readDirectoryCompanies,
  VERIFIED_COMPANY_SOURCES_ENV,
} from './companyDirectorySources';
import { DEFAULT_VACANCY_SOURCES, type RegisteredVacancySource } from './defaultVacancySources';
import { RobotsPolicyLoader, type RobotsFetcher } from './robotsPolicyLoader';
import { SqliteVacancyPoolStore, type PoolWriteEvent } from './sqliteVacancyPoolStore';
import type { RenderScriptPage } from './scriptPageRenderer';
import type { TextFetchThread } from './textFetchInWorker';
import { withBoardThread, type BoardFetchThread } from './boardFetchThread';

export interface ComposedVacancyEngine {
  readonly engine: MultiSourceVacancyEngine;
  readonly pool: SqliteVacancyPoolStore;
  readonly hhCrawlSettings: SqliteHhCrawlSettings;
  /** B934: приём из буфера; есть, когда буфер включён или в нём что-то осталось. */
  readonly collector?: CollectorIntake;
  readonly hhCrawlCoordinator: HhCrawlCoordinator;
  close(): void;
}

export interface ComposeVacancyEngineOptions {
  readonly databasePath: string;
  readonly registerRequestedAts?: boolean;
  /** B901: `'write'` — обслуживание кладёт снимок реестра, `'read'` — веб берёт его вместо пересчёта. */
  readonly registry?: 'read' | 'write';
  readonly registryLog?: {
    info(fields: Record<string, unknown>, message: string): void;
    warn(fields: Record<string, unknown>, message: string): void;
  };
  /** Подмена сети в тестах: по умолчанию — настоящие площадки, robots и ссылки. */
  readonly fetcher?: SourceFetcher;
  readonly fetchRobots?: RobotsFetcher;
  readonly linkProbe?: LinkProbe;
  readonly recluster?: ReclusterMode;
  /** Свидетель транзакций записи пула — журнал обслуживателя (PRB-043 срез 2). */
  readonly onPoolWrite?: (event: PoolWriteEvent) => void;
  /** B886: суточный журнал чтения; только у процесса обслуживания. */
  readonly readingDay?: ReadingDayLog;
  readonly laneSeats?: LaneSeats;
  /** Каждая прямая выборка hh.ru: время до заголовков, тело, задержка цикла (B756). */
  readonly onHhFetch?: (event: HhFetchEvent) => void;
  /** Прямая выборка hh.ru в своём потоке (B756): строка и замеры приходят сообщением. */
  readonly hhDirect?: HhSearchTransport;
  /** B886: запрос и разбор текста вакансий в своём потоке; без него — прежний путь. */
  readonly textFetchThread?: TextFetchThread;
  /** B903: доски ATS читает поток. */
  readonly boardFetchThread?: BoardFetchThread;
  /** B901: процесс сразу зовёт `restoreAsync` — конструктору состояния не нужны. */
  readonly deferSourceStates?: boolean;
  /** Остановка процесса (B759): обход hh сохраняет курсор по прочитанному и выходит. */
  readonly signal?: AbortSignal;
  /** Ожидание между транзакциями записи кластеров: только у фонового процесса. */
  readonly clusterWritePause?: () => void;
  readonly absorbRedirects?: AbsorbRedirectOptions;
  /** B934: буфер прочитанного; только у процесса обслуживания. */
  readonly collectorBuffer?: { readonly enabled: boolean; readonly log: CollectorLog };
  /** Подбор по смыслу вместо LIKE (B267 S3); по умолчанию старое поведение. */
  readonly matchMode?: 'legacy' | 'semantic';
  /** B702: `false` — прежний запрос и при полной таблице руководящих вакансий. */
  readonly matchLead?: boolean;
  /** Общий бюджет гостевого LinkedIn процесса (B622): тот же отдаётся резолверу B621. */
  readonly linkedinBudget?: LinkedinGuestBudget;
  /** B626: fetch для linkedin.com через ротацию Webshare. */
  readonly linkedinFetch?: typeof fetch;
  /** B643: рендер страниц карьеры, нарисованных скриптом; только у фонового процесса. */
  readonly renderScriptPage?: RenderScriptPage;
}

function openPoolJobsDatabase(databasePath: string): DatabaseSync {
  const database = new DatabaseSync(databasePath);
  applySqliteBusyTimeout(database);
  return database;
}

function createPoolJobsReader(databasePath: string, hasVacancy: (id: string) => boolean) {
  let database: DatabaseSync | undefined;
  return {
    read: (): SourceReading => {
      database ??= openPoolJobsDatabase(databasePath);
      return readLinkedinPoolJobs(database, {
        now: new Date(),
        observedAt: new Date().toISOString(),
        hasVacancy,
      });
    },
    close: (): void => database?.close(),
  };
}

function verifiedCompanySourceEnvironment(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return {
    ...env,
    [VERIFIED_COMPANY_SOURCES_ENV]: env[VERIFIED_COMPANY_SOURCES_ENV]?.trim() || '1',
    [NEW_BOARDS_PER_DAY_ENV]: env[NEW_BOARDS_PER_DAY_ENV]?.trim() || '20000',
  };
}

/** Читает из базы то, от чего зависит реестр: компании справочника, допущенные доски и админские источники. */
export function readRegistryInputs(databasePath: string): RegistryInputs {
  const sourceEnvironment = verifiedCompanySourceEnvironment();
  try {
    const database = new DatabaseSync(databasePath, { readOnly: true });
    try {
      return {
        companies: [
          ...readDirectoryCompanies(database),
          ...readRolloutPlacementBoards(database, Date.now(), sourceEnvironment),
        ],
        adminSources: readAdminSources(database),
      };
    } finally {
      database.close();
    }
  } catch {
    return { companies: [], adminSources: [] };
  }
}

function readAdminInputs(
  databasePath: string,
  fallback: readonly RegisteredVacancySource[],
): readonly RegisteredVacancySource[] {
  try {
    const database = new DatabaseSync(databasePath, { readOnly: true });
    try {
      return readAdminSources(database);
    } finally {
      database.close();
    }
  } catch {
    return fallback;
  }
}

/** Реестр из кода выпуска (`defaults`) и прочитанного из базы. */
export function buildRegistry(
  inputs: RegistryInputs,
  defaults: readonly RegisteredVacancySource[] = DEFAULT_VACANCY_SOURCES,
): RegisteredVacancySource[] {
  const planned = planCompanyChannels(
    defaults,
    inputs.companies,
    verifiedCompanySourceEnvironment(),
  ).sources;
  const known = new Set(planned.map((source) => source.id));
  return [...planned, ...inputs.adminSources.filter((source) => !known.has(source.id))];
}

/**
 * Registry of company-owned direct sources (B622). Exact company evidence is
 * admitted by default; board placements enter through the bounded daily ramp.
 */
export function registryWithCompanyChannels(databasePath: string): RegisteredVacancySource[] {
  return buildRegistry(readRegistryInputs(databasePath));
}

function registryFingerprintForEnvironment(): string {
  const env = verifiedCompanySourceEnvironment();
  return registryFingerprintNow({
    [VERIFIED_COMPANY_SOURCES_ENV]: env[VERIFIED_COMPANY_SOURCES_ENV],
    [NEW_BOARDS_PER_DAY_ENV]: env[NEW_BOARDS_PER_DAY_ENV],
  });
}

/** B903: с потоком опроса доски ATS читает он, остальное — этот процесс. */
function engineFetcher(options: ComposeVacancyEngineOptions, build: () => SourceFetcher) {
  return withBoardThread(options.fetcher ?? build(), options.boardFetchThread, (fields, event) =>
    console.warn(JSON.stringify({ event, ...fields })),
  );
}

/**
 * Одна сборка движка пула для обоих процессов (B230): HTTP отвечает из пула,
 * обслуживатель его пополняет. Раньше всё это жило в `server/index.ts`, и
 * второй процесс неизбежно разошёлся бы с первым по набору площадок или
 * настройкам обхода — а расходятся они молча.
 */
function buildFetcher(
  options: ComposeVacancyEngineOptions,
  hhCrawlCoordinator: HhCrawlCoordinator,
  readLinkedinPoolJobs: NonNullable<MultiSourceFetcherDeps['readLinkedinPoolJobs']>,
  getKnownVacancy: NonNullable<MultiSourceFetcherDeps['getKnownVacancy']>,
) {
  useCursorFile(options.databasePath);
  useReadingPositions(options.databasePath);
  return buildMultiSourceFetcher(searchHhVacancies, searchRemotiveVacancies, hhCrawlCoordinator, {
    readLinkedinPoolJobs,
    getKnownVacancy,
    ...(options.linkedinBudget ? { linkedinBudget: options.linkedinBudget } : {}),
    ...(options.linkedinFetch ? { linkedinFetch: options.linkedinFetch } : {}),
    ...(options.renderScriptPage ? { renderScriptPage: options.renderScriptPage } : {}),
    ...(options.registerRequestedAts
      ? { readingRules: new DatabaseRuleRuntime(options.databasePath) }
      : {}),
  });
}

/** B886: предел площадки считается по её карточкам, уже лежащим в пуле. */
export function holdPlatformCaps(pool: VacancyPoolStore): void {
  useHeldCount(
    async (id) =>
      (pool.countSourceSliceAsync
        ? await pool.countSourceSliceAsync(id)
        : pool.countSourceSlice(id)
      ).total,
  );
}

/** B797: объявления LinkedIn сверяет только процесс с гостевым бюджетом. */
function linkedinLiveness({ linkedinBudget, linkedinFetch }: ComposeVacancyEngineOptions) {
  return linkedinBudget
    ? { linkedinProbe: createLinkedinLivenessProbe(linkedinBudget, linkedinFetch) }
    : {};
}

function createDescriptionLoader(
  transport: ReturnType<typeof buildHhPageFetcher>,
  databasePath: string,
) {
  return new HhVacancyDescriptionLoader({
    transport,
    pause: createHhTextPauseStore(databasePath),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    // 03.11: адаптивный темп (старт 2/с, потолок 10/с); первый отказ делит его пополам.
    rate: new HhTextRateController(),
    onRefusal: (shape) =>
      console.warn(JSON.stringify({ event: 'platform-refusal', platform: 'hh', ...shape })),
  });
}

function createHhCrawlCoordinator(
  settings: SqliteHhCrawlSettings,
  options: ComposeVacancyEngineOptions,
  isKnown: (id: string) => boolean,
): HhCrawlCoordinator {
  const pageFetcher = buildHhPageFetcher(process.env, options.onHhFetch, options.hhDirect);
  return new HhCrawlCoordinator(settings, {
    fetchPage: pageFetcher,
    sleep: (ms) => abortableSleep(ms, options.signal),
    ...(options.signal ? { signal: options.signal } : {}),
    isKnown,
    demandTerms: currentFanDemand,
  });
}

/**
 * B901: обслуживание читает вход реестра из базы и кладёт снимок (`registry: 'write'`); веб (`'read'`) берёт
 * снимок, а реестр строит из кода своего выпуска. Причина каждого пересчёта и возраст снимка идут в журнал.
 */
function registryFor(options: ComposeVacancyEngineOptions): RegisteredVacancySource[] {
  const log = options.registryLog;
  const path = registrySnapshotPath(options.databasePath);
  const fingerprint = registryFingerprintForEnvironment();
  let reason = 'снимок не запрошен';
  if (options.registry) {
    const maxAge =
      options.registry === 'write' ? MAINTENANCE_SNAPSHOT_MAX_AGE_MS : REGISTRY_SNAPSHOT_MAX_AGE_MS;
    const snapshot = readRegistrySnapshot(path, fingerprint, Date.now(), maxAge);
    if (snapshot.ok) {
      // Админские источники читаются заново: это один небольшой запрос, а ссылку админ мог добавить после снимка.
      const sources = buildRegistry({
        companies: snapshot.inputs.companies,
        adminSources: readAdminInputs(options.databasePath, snapshot.inputs.adminSources),
      });
      log?.info(
        {
          source: 'снимок',
          ageMs: snapshot.ageMs,
          companies: snapshot.inputs.companies.length,
          sources: sources.length,
        },
        'registry-loaded',
      );
      return sources;
    }
    reason = snapshot.reason;
  }
  const inputs = readRegistryInputs(options.databasePath);
  const sources = buildRegistry(inputs);
  if (options.registry === 'write' && inputs.companies.length === 0) {
    // Пустой список — сбой чтения базы: хороший снимок не затираем.
    log?.warn({ path }, 'registry-snapshot-skipped-empty');
  } else if (options.registry === 'write') {
    try {
      writeRegistrySnapshot(path, inputs, fingerprint, Date.now());
    } catch (error) {
      log?.warn(
        { path, reason: error instanceof Error ? error.message : String(error) },
        'registry-snapshot-write-failed',
      );
    }
  }
  log?.info(
    { source: 'пересчёт', reason, companies: inputs.companies.length, sources: sources.length },
    'registry-loaded',
  );
  return sources;
}

/** B911: обход страниц сайтов идёт своей пробой — с общим темпом на хост. */
function pacedSitePages() {
  const pace = new HostPace();
  return { probe: createHttpLinkProbe({ fetchImpl: pace.fetch, getOnly: true }), pace };
}

export function composeVacancyEngine(options: ComposeVacancyEngineOptions): ComposedVacancyEngine {
  const { pool, collector } = openStores(options);
  // Настройки веера обхода hh.ru: набор ролей выбирает владелец, отметка
  // глубокого прохода переживает выкат (B214).
  const hhCrawlSettings = createHhCrawlSettings({ databasePath: options.databasePath });
  const hhPageFetcher = buildHhPageFetcher(process.env, options.onHhFetch, options.hhDirect);
  const hhCrawlCoordinator = createHhCrawlCoordinator(hhCrawlSettings, options, (id) =>
    engine.hasVacancy(id),
  );
  // Карточки пула LinkedIn читаются своим соединением и только при опросе источника.
  const poolJobs = createPoolJobsReader(options.databasePath, (id) => engine.hasVacancy(id));
  holdPlatformCaps(pool);
  const engine: MultiSourceVacancyEngine = new MultiSourceVacancyEngine({
    sources: registryFor(options),
    ...(options.deferSourceStates ? { deferSourceStates: true } : {}),
    ...(options.registerRequestedAts
      ? {
          loadRequestedSource: (sourceId) =>
            readVerifiedRequestedAts(options.databasePath, sourceId) ??
            readAdminRequestedSource(options.databasePath, sourceId),
        }
      : {}),
    // Во время паузы бюджета LinkedIn-источники не занимают места в волне (B622).
    holdSource: holdForWorker(options),
    ...sourceQueueOptions(options),
    fetcher: engineFetcher(options, () =>
      buildFetcher(options, hhCrawlCoordinator, poolJobs.read, (id) => pool.getVacancy(id)),
    ),
    pool,
    // Право обхода спрашивается у самой площадки, а не берётся из записи,
    // сделанной когда-то руками; `Crawl-delay` тоже приходит оттуда (B204).
    robots: new RobotsPolicyLoader({ fetchRobots: options.fetchRobots ?? fetchRobotsTxt }),
    // Открывается ли ещё ссылка объявления — отдельное доказательство: лента
    // может отдавать свежие даты у вакансий, которых на сайте уже нет (B200
    // срез 2).
    linkProbe: options.linkProbe ?? createHttpLinkProbe(),
    ...(options.linkProbe ? {} : { sitePages: pacedSitePages() }),
    ...linkedinLiveness(options),
    descriptionLoader: createDescriptionLoader(hhPageFetcher, options.databasePath),
    ...(options.recluster ? { recluster: options.recluster } : {}),
    ...(options.textFetchThread ? { textFetchThread: options.textFetchThread } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
  });
  // The worker holds sources dynamically (no restart needed to switch one back on); only the HTTP list is set here.
  if (!options.registerRequestedAts) applyPersistedSwitches(engine, options.databasePath);
  attachCollector(engine, options, collector);
  return {
    engine,
    pool,
    hhCrawlSettings,
    ...(collector ? { collector } : {}),
    hhCrawlCoordinator,
    close: () => {
      poolJobs.close();
      collector?.close();
      pool.close();
      hhCrawlSettings.close();
    },
  };
}

const LINKEDIN_GUEST_SOURCE_ID = 'src-linkedin-guest';

/** B817: the admin's switch-off survives a restart and shows in the list. */
function applyPersistedSwitches(engine: MultiSourceVacancyEngine, databasePath: string): void {
  try {
    for (const id of readSwitchedOffSources(databasePath)) {
      if (engine.getSource(id)) engine.toggleSource(id, false);
    }
  } catch {
    // The list shows the source as on until the next start; the worker's hold does not depend on it.
  }
}

/** B911: `OPENQAREER_AGED_BOARDS_PER_TICK`, 0 выключает порцию. */
function agedBoardOptions(raw: string | undefined, databasePath: string): AgedBoardOptions {
  const perTick = raw && /^\d+$/.test(raw) ? Number(raw) : AGED_BOARDS_PER_TICK;
  const roomForNew = () => {
    const disk = readDiskCapacity(databasePath);
    return !disk || disk.diskFreeMb >= AGED_BOARD_MIN_FREE_MB;
  };
  return { perTick, roomForNew };
}

function sourceQueueOptions(options: ComposeVacancyEngineOptions) {
  const { readingDay, laneSeats, databasePath } = options;
  return {
    agedBoards: agedBoardOptions(process.env.OPENQAREER_AGED_BOARDS_PER_TICK, databasePath),
    ...rereadOption(process.env.OPENQAREER_REREAD_SINCE),
    sourceQueue: sourceQueueOn(),
    ...(readingDay ? { readingDay } : {}),
    ...(laneSeats ? { laneSeats } : {}),
  };
}

function rereadOption(raw: string | undefined): { rereadSinceMs?: number } {
  const rereadSinceMs = parseRereadSince(raw);
  return rereadSinceMs === undefined ? {} : { rereadSinceMs };
}

function openStores(options: ComposeVacancyEngineOptions) {
  const pool = new SqliteVacancyPoolStore({
    databasePath: options.databasePath,
    ...(options.onPoolWrite ? { onWrite: options.onPoolWrite } : {}),
    ...(options.clusterWritePause ? { clusterWritePause: options.clusterWritePause } : {}),
    ...(options.absorbRedirects ? { absorbRedirects: options.absorbRedirects } : {}),
    ...(options.matchMode ? { matchMode: options.matchMode } : {}),
    ...(options.matchLead === undefined ? {} : { matchLead: options.matchLead }),
  });
  const collector = options.collectorBuffer
    ? openCollectorIntake({
        ...options.collectorBuffer,
        database: pool.transactionDatabase(),
        path: collectorPath(options.databasePath),
      })
    : undefined;
  return { pool, collector };
}

function attachCollector(
  engine: MultiSourceVacancyEngine,
  { databasePath }: ComposeVacancyEngineOptions,
  queue: CollectorIntake | undefined,
): void {
  if (!queue) return;
  const off = new SwitchedOffCache(() => readSwitchedOffSources(databasePath));
  engine.attachCollector({ queue, switchedOff: (sourceId) => off.has(sourceId) });
}

function holdForWorker(options: ComposeVacancyEngineOptions) {
  return holdSwitchedOff(
    options.linkedinBudget ? holdDuringLinkedinPause(options.linkedinBudget) : () => false,
    new SwitchedOffCache(() => readSwitchedOffSources(options.databasePath)),
  );
}

/** B817: a source the admin switched off (or of a hidden company) is not read, in either process. */
export function holdSwitchedOff(
  inner: (source: VacancySourceConfig) => boolean,
  switchedOff: { has(sourceId: string): boolean },
): (source: VacancySourceConfig) => boolean {
  return (source) => switchedOff.has(source.id) || inner(source);
}

export function holdDuringLinkedinPause(
  budget: LinkedinGuestBudget,
): (source: VacancySourceConfig) => boolean {
  return (source) =>
    (Boolean(source.linkedinOrgId) || source.id === LINKEDIN_GUEST_SOURCE_ID) && budget.isPaused();
}
