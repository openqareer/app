import { noteStall } from './vacancies/syncStages';
import { poolRepackMode } from './vacancies/poolRepack';
import { createLaneSeatsCursor, LaneSeats } from './vacancies/laneSeats';
import { createReadingDayCursor, ReadingDayLog } from './vacancies/readingDay';
import { schedulePoolRepack } from './vacancies/poolRepackSchedule';
import { poolCompactMode } from './vacancies/poolCompact';
import { createPoolCompactLoad, startSiteProbe } from './vacancies/poolCompactLoad';
import { schedulePoolCompact } from './vacancies/poolCompactSchedule';
import { headRecheckMode } from './vacancies/headRecheck';
import { scheduleHeadRecheck } from './vacancies/headRecheckSchedule';
import { scheduleWorkdayRestore } from './vacancies/workdayRestore';
import { WORKDAY_RESTORE } from './vacancies/workdayRestoreList';
import { createHttpLinkProbe } from './vacancies/linkLivenessProbe';
import { ReviewTicker } from './companyDirectory/readingRules/reviewTicker';
import { ReviewAgent } from './companyDirectory/readingRules/reviewAgent';
import { DEFAULT_LIMITS } from './companyDirectory/readingRules/reviewBudget';
import { RobotsPolicyLoader } from './vacancies/robotsPolicyLoader';
import { fetchRobotsTxt } from './vacancies/multiSourceFetcher';
import { CurationJobsTicker } from './companyDirectory/curation/curationJobs';
import { startBoardNames } from './companyDirectory/boardNames/startBoardNames';
import {
  CLUSTER_SPLIT_START_DELAY_MS,
  readClusterSplitConfig,
  startClusterSplit,
} from './maintenance/clusterSplitDriver';
import { BoardLinkBackfill, boardLinkMode } from './companyDirectory/boardLinks/boardLinkBackfill';
import {
  CompanySourceBackfill,
  companySourceMode,
  CompanySourceTicker,
} from './companyDirectory/companySources/companySourceBackfill';
import {
  PlacementBackfill,
  PlacementBackfillTicker,
} from './companyDirectory/placement/placementBackfill';
import {
  CompanySummaryBuilder,
  CompanySummaryTicker,
  PlacementWithSummaryTicker,
} from './companyDirectory/adminCompanies/summaryBuilder';
import { CareersPrune, CareersPruneTicker } from './companyDirectory/siteDiscovery/careersPrune';
import {
  AggregatorCompanyBackfill,
  AggregatorCompanyTicker,
} from './companyDirectory/placement/aggregatorBackfill';
import { DatabaseSync } from 'node:sqlite';
import { readServerConfig } from './config';
import {
  postgresSessionPurge,
  scheduleSessionPurge,
  sqliteSessionPurge,
} from './auth/sessionPurgeSchedule';
import { usersPostgresPoolFor } from './data/postgres/usersPostgresPool';
import { applySqliteBusyTimeout } from './data/sqliteBusyTimeout';
import { watchSlowReads } from './data/readInWorker';
import { createJsonLineLog } from './maintenance/jsonLineLog';
import { startDiskTelemetry } from './vacancies/diskCapacity';
import { hideNoTextMode } from './vacancies/catalogTextHidden';
import { scheduleCatalogTextRecords } from './vacancies/catalogTextRecord';
import { scheduleDeadCardCloser } from './vacancies/deadCardCloser';
import { scheduleAdpListOnce } from './vacancies/adpListOnce';
import { scheduleEmptiedCardCloser } from './vacancies/closeEmptiedCards';
import { scheduleCatalogTextScan } from './vacancies/catalogTextScanSchedule';
import { scheduleFirstWindowMarks } from './vacancies/catalogFirstWindowMarks';
import { createWalGate } from './vacancies/textFillGuard';
import { scheduleTextNeedFill } from './vacancies/textNeedFillSchedule';
import {
  addressFillMode,
  scheduleCatalogAddressFill,
} from './vacancies/catalogAddressFillSchedule';
import { absorbRedirectMode } from './vacancies/absorbRedirects/absorbRedirects';
import { scheduleAbsorbRedirectRepair } from './vacancies/absorbRedirects/absorbRedirectRepair';
import { cardMergeMode, scheduleCardMerge } from './vacancies/cardMerge/cardMergeSchedule';
import { scheduleTwinRows, twinRowsMode } from './vacancies/twinRows/twinRowsSchedule';
import {
  foreignSourcesMode,
  scheduleForeignSources,
} from './vacancies/foreignSources/foreignSourceSchedule';
import { createDiskSpaceAlert } from './maintenance/diskSpaceAlert';
import { expiredPurgeMode, expiredPurgeLimit } from './vacancies/expiredPurge';
import { storePackMode } from './storePack/packedFields';
import { scheduleStorePack } from './storePack/storePackSchedule';
import { scheduleExpiredPurge } from './vacancies/expiredPurgeSchedule';
import { MaintenanceWorker } from './maintenance/maintenanceWorker';
import { SqliteLinkedinPoolRepository } from './linkedinPool/sqliteLinkedinPoolRepository';
import { purgeExpiredRecruiters } from './linkedinPool/companyRecruiterDiscovery';
import {
  LinkedinPoolCompanyPageExecutor,
  readLinkedinPoolExecutorConfig,
} from './linkedinPool/companyPageExecutor';
import {
  getLinkedinBrowserLaunch,
  getLinkedinChromiumLaunchArgs,
} from './linkedinPool/linkedinStealthBrowser';
import { launchLinkedinPersistentContext } from './linkedinPool/linkedinPersistentContext';
import { linkedinProfileDirectory } from './linkedinPool/linkedinProfileDirectory';
import { playwrightModuleSpecifier } from './linkedinPool/playwrightModule';
import { createScriptPageRenderer, launchSiteRenderBrowser } from './vacancies/scriptPageRenderer';
import { createRenderInWorker } from './vacancies/siteRenderInWorker';
import { createHhTransportInWorker } from './vacancies/hhFetchInWorker';
import { createFetchThreads } from './vacancies/fetchThreads';
import { existsSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import type { LinkedinPoolExecutorConfig } from './linkedinPool/companyPageExecutorPolicy';
import { notifyOwner } from './notifications/ownerTelegram';
import { scheduleOverdueAlert } from './maintenance/overdueAlert';
import { startEventLoopDelayLog } from './maintenance/eventLoopDelayLog';
import { runAsStep } from './maintenance/stallSteps';
import { recordStepStall, startStepTimingLog } from './maintenance/stepTiming';
import { startCpuProfileLog } from './maintenance/cpuProfileTop';
import { startStallProfile } from './maintenance/stallProfile';
import { startHeapProfile } from './maintenance/heapProfile';
import { recordEventLoopStall } from './vacancies/freehire/atsFuse';
import { RoleLinkStep } from './vacancies/titleParse/roleLinkStep';
import { rulesRevision } from './vacancies/titleParse/rulesRevision';
import { SemanticBackfill } from './vacancies/titleParse/semanticBackfill';
import { describeFailure, unfreezeLiveTitles } from './vacancies/titleParse/titleFreeze';
import {
  BulkTitleParser,
  DEFAULT_PARTIAL_BATCH_WAIT_MS,
  TITLE_MODEL_DAILY_CALLS,
  TitleModelStep,
} from './vacancies/titleParse/modelTitleParser';
import { createBulkLlmRuntime } from './providers/bulkLlmRuntime';
import { logPoolWrites } from './maintenance/poolWriteLog';
import { watchWriteHolds } from './observability/sqliteWriteHolds';
import { watchSlowStatements } from './observability/sqliteSlowStatements';
import { createStatementTally } from './observability/sqliteStatementTally';
import { composeVacancyEngine } from './vacancies/composeVacancyEngine';
import { DEFAULT_KEYED_BATCH_SIZE } from './vacancies/multiSourceVacancyEngine';
import { createHhFetchSummary } from './vacancies/hhFetchSummary';
import { useFanDemand } from './vacancies/jobspyFan';
import { SqliteVacancyDemandStore } from './vacancies/vacancyDemandStore';
import { scheduleSalaryMarketSnapshots } from './salaryMarket/salaryMarketSchedule';
import { scheduleLandingStatsJob } from './landing/landingStatsSchedule';
import { openHeavyLane } from './maintenance/heavyLane';
import { scheduleCurrencyRatesJob } from './currency/cbrRatesSchedule';
import { scheduleCatalogSearchEvidence } from './seo/catalogSearchEvidence';
import { scheduleCatalogSitemapJob } from './seo/catalogSitemapSchedule';
import { schedulePermanentIndexNow } from './seo/indexNowPermanentSchedule';
import { scheduleSitemapHealth } from './seo/sitemapHealth';
import { scheduleCatalogRuSummaryJob } from './seo/catalogRuSummarySchedule';
import { scheduleOpenRouterBalanceAlert } from './providers/openRouterBalanceSchedule';
import { scheduleSalaryUpkeep } from './vacancies/openqareerSalary/salaryUpkeep';
import { scheduleEmployerCountryJob } from './vacancies/vacancyCountry/employerCountryJob';
import { scheduleMarketSalaryEstimateJob } from './vacancies/marketSalary/marketSalaryEstimateSchedule';
import { scheduleCatalogFacets } from './vacancies/catalogFacetsSchedule';
import { scheduleCatalogPlaceBackfill } from './vacancies/catalogPlaceBackfillSchedule';
import { scheduleCatalogFuturePublished } from './vacancies/catalogFuturePublishedSchedule';
import { scheduleSalaryLabelBackfill } from './vacancies/salaryLabelBackfillSchedule';
import { scheduleRemoteScopeBackfill } from './vacancies/remoteScopeBackfillSchedule';
import { scheduleDuplicateIndexDrop } from './vacancies/duplicateIndexDrop';
import { citySectionsMode, scheduleCityEntries } from './vacancies/cityEntries/cityEntriesFill';
import { scheduleCityPlaces } from './vacancies/cityPlacesSchedule';
import { scheduleMatchFacts } from './vacancies/matchFactsSchedule';
import { scheduleMatchLead } from './vacancies/matchLeadSchedule';
import { matchRowMoveMode } from './vacancies/matchRowMove';
import { scheduleMatchRowMove } from './vacancies/matchRowMoveSchedule';
import { schedulePoolCounts } from './vacancies/poolCountsSchedule';
import { scheduleOpenStatisticsJob } from './vacancies/occupationEarnings/occupationEarningSchedule';
import { pauseClusterWrite } from './vacancies/clusterWritePause';
import { createLinkedinGuestBudget } from './vacancies/linkedinGuestBudget';
import {
  createWebsharePool,
  readStaticProxyList,
  readWebshareCredentials,
} from './vacancies/webshareProxyPool';
import { loadBudgetState, saveBudgetState } from './vacancies/linkedinBudgetState';
import { scheduleLinkedinOrgResolver } from './companyDirectory/linkedinOrg/linkedinOrgSchedule';
import { scheduleSiteDiscovery } from './companyDirectory/siteDiscovery/siteDiscoverySchedule';
import { scheduleFreehireRepo } from './companyDirectory/freehire/freehireRepoSchedule';
import { scheduleFreehirePages } from './companyDirectory/freehire/freehirePagesSchedule';
import { shutdownMaintenance } from './maintenance/maintenanceShutdown';
import { leaveProcess } from './maintenance/leaveProcess';
import { busyHeavyReads } from './maintenance/heavyReads/runHeavyRead';
import { readDiskCapacity } from './vacancies/diskCapacity';
import { checkpointInWorker, checkpointOnThisThread, createWalCheckpointer } from './maintenance/walCheckpointer';
import { createWalPressure, untilWalReset, walLimitMb } from './maintenance/walPressure';
import { createStorePassMark } from './maintenance/storePassMark';

/**
 * Вход процесса обслуживания пула (B230). Без HTTP: тот же движок, что у
 * сервера, но в отдельном юните с малой кучей, чтобы волна опросов никогда не
 * держала цикл событий, отвечающий кандидатам. Кластеры сводятся по ключам
 * (`recluster: keyed`); полная пересборка на проде не помещается в память.
 */
const STATEMENT_TOP_EVERY_MS = 600_000;
const WAL_CHECKPOINT_EVERY_MS = 15_000;
const STATEMENT_TOP_LIMIT = 15;
const config = readServerConfig(process.env);
const log = createJsonLineLog();
watchWriteHolds((hold) =>
  log.warn({ ...hold, heldMs: Math.round(hold.heldMs) }, 'write-lock-held-long'),
);
// B901: свод запросов короче порога — раз в 10 минут верх по суммарному времени.
const statementTally = createStatementTally();
watchSlowStatements(
  (statement) => log.warn({ ...statement }, 'sqlite-slow-statement'),
  undefined,
  statementTally,
);
watchSlowReads((read) => log.warn({ ...read }, 'read-worker-slow'));
setInterval(
  () => log.info({ top: statementTally.take(STATEMENT_TOP_LIMIT) }, 'sqlite-statement-top'),
  STATEMENT_TOP_EVERY_MS,
).unref();
// B901: WAL сбрасывается сам по паузам между чтениями основного потока, отдельным потоком; результат в журнале.
const walCheckpointer = createWalCheckpointer({
  run: checkpointInWorker(config.databasePath),
  runHere: checkpointOnThisThread(config.databasePath),
  // B878: выше предела обслуживание ждёт сброса WAL.
  onWalMb: createWalPressure({ limitMb: walLimitMb(process.env.OPENQAREER_WAL_LIMIT_MB), log }).note,
  readWalMb: () => readDiskCapacity(config.databasePath)?.walSizeMb ?? Number.NaN,
  log,
});
setInterval(() => void walCheckpointer.tick(), WAL_CHECKPOINT_EVERY_MS).unref();
// B761: временно, до разбора держателя памяти — снимается отдельным PR. До сборки
// движка, чтобы в профиль попала база процесса.
await startHeapProfile(log);
const linkedinExecutorConfig = readExecutorConfigOrDisable();
// Один бюджет гостевого LinkedIn на процесс: каналы компаний, общий поиск и
// резолвер org_id (B621) делят его по долям, 429 — пауза всем (B622).
// Пауза и интервал переживают перезапуск: 09.11 пять стартов за час, и каждый
// начинал с базового интервала прямо в 429.
const budgetStateDatabase = new DatabaseSync(config.databasePath);
applySqliteBusyTimeout(budgetStateDatabase);
const savedBudget = loadBudgetState(budgetStateDatabase);
// B626: гостевой LinkedIn через ротацию прокси Webshare; без ключа — напрямую.
// Платный список из окружения важнее бесплатного списка API.
const staticProxies = readStaticProxyList();
const webshareCredentials = readWebshareCredentials();
const websharePool =
  staticProxies.length > 0
    ? createWebsharePool({ credentials: { apiKey: 'static' }, loadList: async () => staticProxies })
    : webshareCredentials
      ? createWebsharePool({ credentials: webshareCredentials })
      : undefined;
const linkedinFetch: typeof fetch = websharePool?.fetch ?? fetch;
const linkedinBudget = createLinkedinGuestBudget({
  ...(websharePool ? { parallelism: () => websharePool.parallelism() } : {}),
  ...(savedBudget ? { initial: savedBudget } : {}),
  onChange: (stats) => {
    try {
      saveBudgetState(budgetStateDatabase, stats, new Date());
    } catch (error: unknown) {
      log.warn(
        { errorName: error instanceof Error ? error.name : 'UnknownError' },
        'linkedin-budget-save-failed',
      );
    }
    log.info({ ...stats }, 'linkedin-budget');
  },
});
// B643: страницы карьеры, нарисованные скриптом, — один рендер в обычном headless Chrome.
// Откат: OPENQAREER_SITE_RENDER_OFF=1. Нет браузера — одна строка журнала, шаг пропускается.
// Рендер в своём потоке (dist/site-render-worker.mjs): цикл обслуживания занят, а каждый
// запрос страницы идёт через Node. Без файла потока (tsx в разработке) — в этом процессе.
const siteRenderWorkerFile = new URL('./site-render-worker.mjs', import.meta.url);
const renderLog = (fields: Record<string, unknown>, message: string): void =>
  log.warn(fields, message);
const renderScriptPage = existsSync(siteRenderWorkerFile)
  ? createRenderInWorker({
      spawn: () =>
        new Worker(siteRenderWorkerFile, {
          workerData: {
            moduleSpecifier: playwrightModuleSpecifier(),
            executablePath: getLinkedinBrowserLaunch().executablePath,
          },
        }),
      log: renderLog,
    })
  : createScriptPageRenderer({
      launch: () =>
        launchSiteRenderBrowser(
          playwrightModuleSpecifier(),
          getLinkedinBrowserLaunch().executablePath,
        ),
      log: renderLog,
    });
// B756: сбой hh.ru — строкой warn сразу, ответы — сводкой раз в 5 минут.
const HH_FETCH_SUMMARY_MS = 5 * 60_000;
const hhFetchSummary = createHhFetchSummary(log);
setInterval(() => hhFetchSummary.flush(), HH_FETCH_SUMMARY_MS).unref();
// B756 22.11: цикл обслуживания стоит до 24 с, и тело страницы hh.ru не дочитывается
// за 30 с. Выборка целиком — в своём потоке (dist/hh-fetch-worker.mjs), один на процесс;
// без файла потока (tsx в разработке) — в этом процессе, как раньше.
const hhFetchWorkerFile = new URL('./hh-fetch-worker.mjs', import.meta.url);
const hhFetchInWorker = existsSync(hhFetchWorkerFile)
  ? createHhTransportInWorker({
      spawn: () => new Worker(hhFetchWorkerFile),
      onFetch: (event) => hhFetchSummary.record(event),
      log: (fields, message) => log.warn(fields, message),
    })
  : undefined;
// B886 и B903: тексты вакансий (`OPENQAREER_TEXT_FETCH_THREAD=on`) и доски ATS
// (`OPENQAREER_BOARD_FETCH_THREAD=on`) читают свои потоки; без флага — этот процесс.
const textFetchWorkerFile = new URL('./text-fetch-worker.mjs', import.meta.url);
const fetchThreads = existsSync(textFetchWorkerFile)
  ? createFetchThreads({
      texts: process.env.OPENQAREER_TEXT_FETCH_THREAD === 'on',
      boards: process.env.OPENQAREER_BOARD_FETCH_THREAD === 'on',
      databasePath: config.databasePath,
      spawn: (options) => new Worker(textFetchWorkerFile, options),
      log: (fields, message) => log.warn(fields, message),
    })
  : undefined;
// B759: SIGTERM отменяет обход — курсор сохраняется по прочитанному, а не через минуту ожидания.
const collection = new AbortController();
// Своё соединение для разметки смыслового индекса (B267 S2): короткие
// транзакции порциями, WAL и busy_timeout как у остальных писателей пула.
const semanticDatabase = new DatabaseSync(config.databasePath);
semanticDatabase.exec('PRAGMA journal_mode = WAL;');
// B649-3: a checkpoint that resets the WAL truncates the file back to 256 MB (872 MB on 12.11).
semanticDatabase.exec('PRAGMA journal_size_limit = 268435456;');
applySqliteBusyTimeout(semanticDatabase);
const absorbRedirects = absorbRedirectMode(process.env.OPENQAREER_ABSORB_REDIRECTS);
const composed = composeVacancyEngine({
  databasePath: config.databasePath,
  signal: collection.signal,
  deferSourceStates: true,
  registerRequestedAts: true,
  registry: 'write',
  registryLog: log,
  linkedinBudget,
  linkedinFetch,
  renderScriptPage,
  // Сведение по ключам: партия × соседи в куче, полная пересборка запрещена.
  recluster: { mode: 'keyed', batchSize: DEFAULT_KEYED_BATCH_SIZE },
  // Итог каждой замены среза и любая транзакция дольше секунды — в журнал:
  // контракт B230 проверяется по `journalctl`, а не по 500 на входе (PRB-043).
  onPoolWrite: logPoolWrites(log),
  readingDay: new ReadingDayLog(createReadingDayCursor(semanticDatabase), (line) =>
    log.info({ ...line }, 'source-reading-day'),
  ),
  laneSeats: new LaneSeats(createLaneSeatsCursor(semanticDatabase)),
  // B756: где стоит выборка hh.ru — соединение, тело или цикл событий процесса.
  onHhFetch: (event) => hhFetchSummary.record(event),
  ...(hhFetchInWorker ? { hhDirect: hhFetchInWorker.transport } : {}),
  ...(fetchThreads?.texts ? { textFetchThread: fetchThreads.texts } : {}),
  ...(fetchThreads?.boards ? { boardFetchThread: fetchThreads.boards } : {}),
  // HTTP ждёт запись на главном потоке: между транзакциями кластеров ему нужен зазор.
  clusterWritePause: pauseClusterWrite,
  // B959: адрес карточки, поглощённой сведением, ведёт на оставшуюся.
  absorbRedirects: {
    mode: absorbRedirects,
    onAbsorb: (tally) => log.info({ mode: absorbRedirects, ...tally }, 'cluster-absorb-redirects'),
  },
  // B934: волна складывает списки в `collector.db`, приём переносит их в базу.
  collectorBuffer: { enabled: process.env.OPENQAREER_COLLECTOR_BUFFER === 'on', log },
});
// B817: новое название и показ/скрытие вакансий по правкам админа; откат — OPENQAREER_COMPANY_CURATION_OFF=1.
const curationJobs =
  process.env.OPENQAREER_COMPANY_CURATION_OFF === '1'
    ? undefined
    : new CurationJobsTicker(semanticDatabase, {
        retire: (refs) => composed.engine.retireVacancies(refs),
        reinstate: (ids) => composed.engine.reinstateVacancies(ids),
        renameSources: (ids, name) => composed.engine.renameSourceCompany(ids, name),
      });
// Роли кандидатов идут первыми в опросы LinkedIn и Indeed (27.10): новые первыми.
const MAX_DEMAND_TERMS = 40;
const vacancyDemand = new SqliteVacancyDemandStore(semanticDatabase);
useFanDemand(() => vacancyDemand.recentTerms(Date.now(), MAX_DEMAND_TERMS));
// Ошибка настройки исполнителя LinkedIn не должна останавливать обслуживание
// пула вакансий: исполнитель остаётся выключенным, код ошибки — в журнал.
function readExecutorConfigOrDisable(): LinkedinPoolExecutorConfig {
  try {
    return readLinkedinPoolExecutorConfig(process.env);
  } catch (error: unknown) {
    log.error(
      { reason: error instanceof Error ? error.message : 'unknown' },
      'linkedin-pool-executor-config-invalid',
    );
    return { enabled: false };
  }
}
const linkedinPoolRepository = linkedinExecutorConfig.enabled
  ? new SqliteLinkedinPoolRepository({
      databasePath: config.databasePath,
      encryptionKey: config.dataEncryptionKey,
      ...(config.linkedinRuntimeRoot ? { runtimeRoot: config.linkedinRuntimeRoot } : {}),
    })
  : undefined;
const linkedinPoolExecutor =
  linkedinExecutorConfig.enabled && linkedinPoolRepository
    ? new LinkedinPoolCompanyPageExecutor({
        config: linkedinExecutorConfig,
        repository: linkedinPoolRepository,
        database: linkedinPoolRepository.getDatabase(),
        // Только по требованию: на проде playwright ставится отдельно (B309, B313).
        browserFactory: async () => {
          const { chromium } = await import(playwrightModuleSpecifier());
          // B626: Google Chrome в окне Xvfb; встроенный Chromium Cloudflare блокирует.
          return chromium.launch({
            ...getLinkedinBrowserLaunch(),
            args: getLinkedinChromiumLaunchArgs(),
          });
        },
        // B373: постоянный профиль аккаунта; без него остаётся путь через cookie.
        profiles: {
          directoryFor: (accountId) => linkedinProfileDirectory(config.databasePath, accountId),
          launchContext: async (profileDirectory, timezone) => {
            const { chromium } = await import(playwrightModuleSpecifier());
            return launchLinkedinPersistentContext(chromium, profileDirectory, { timezone });
          },
        },
        exa: { apiKey: config.exaApiKey },
        notifyOwner: (message) => notifyOwner(config, message),
      })
    : undefined;
// Разбор названий идёт через фоновый канал (04.11): журнал расхода, повторы и ответившая модель
// ведёт BulkLlmClient. Канал выключен — шага разбора названий нет.
const titleBulkRuntime = createBulkLlmRuntime({ databasePath: config.databasePath });
const titleModelParser = titleBulkRuntime.client
  ? new BulkTitleParser(titleBulkRuntime.client)
  : undefined;
// B817 этап 4: агент разбора трудных ссылок. Включается на хосте OPENQAREER_LINK_REVIEW_AGENT_ON=1;
// суточные пределы — OPENQAREER_LINK_REVIEW_DAILY_CALLS (по умолчанию 40) и OPENQAREER_LINK_REVIEW_DAILY_USD (0.5).
const linkReview =
  process.env.OPENQAREER_LINK_REVIEW_AGENT_ON === '1' && titleBulkRuntime.client
    ? new ReviewTicker(
        semanticDatabase,
        new ReviewAgent({
          db: semanticDatabase,
          model: titleBulkRuntime.client,
          robots: new RobotsPolicyLoader({ fetchRobots: fetchRobotsTxt }),
          limits: {
            ...DEFAULT_LIMITS,
            dailyCalls: readPositiveInteger(
              process.env.OPENQAREER_LINK_REVIEW_DAILY_CALLS,
              DEFAULT_LIMITS.dailyCalls,
            ),
            dailyCostMicroUsd: Math.round(
              (Number(process.env.OPENQAREER_LINK_REVIEW_DAILY_USD) ||
                DEFAULT_LIMITS.dailyCostMicroUsd / 1_000_000) * 1_000_000,
            ),
          },
        }),
      )
    : undefined;
// Свой таймер, а не шаг рабочего: страница и модель ждут дольше такта и не должны держать обход.
// unref — таймер не мешает остановке процесса; сбой одной ссылки уже записан в её журнал.
if (linkReview) {
  setInterval(() => {
    void linkReview
      .tick()
      .then((report) => {
        if (report)
          log.info({ outcome: report.outcome.kind, enqueued: report.enqueued }, 'link-review-pass');
      })
      .catch((error: unknown) =>
        log.error({ reason: describeFailure(error) }, 'link-review-step-failed'),
      );
  }, 60_000).unref();
}
// B969: имя работодателя вместо номера доски; OPENQAREER_BOARD_NAMES=off|count|on, по умолчанию off.
startBoardNames({ db: semanticDatabase, encryptionKey: config.dataEncryptionKey, log });
const companySources = companySourceMode(process.env.OPENQAREER_COMPANY_SOURCES);
// B910: which of those boards are the company's own; works together with OPENQAREER_COMPANY_SOURCES=on.
const boardLinks = boardLinkMode(process.env.OPENQAREER_BOARD_LINKS);
const newPlacementBackfill = (): PlacementBackfill =>
  new PlacementBackfill(semanticDatabase, { linkKnownBoards: boardLinks === 'on' });
const worker = new MaintenanceWorker({
  engine: composed.engine,
  log,
  // B759: полная чистка пула не чаще раза в 6 ч, сколько бы рестартов ни было.
  storePassMark: createStorePassMark(semanticDatabase),
  // Откат малой партии связи с ролью: OPENQAREER_ROLE_LINK_OFF=1 останавливает вызовы модели.
  ...(titleBulkRuntime.client && process.env.OPENQAREER_ROLE_LINK_OFF !== '1'
    ? { roleLink: new RoleLinkStep(semanticDatabase, titleBulkRuntime.client, log) }
    : {}),
  titleParse: new SemanticBackfill(
    semanticDatabase,
    (reason) => log.error({ reason }, 'title-grade-step-failed'),
    (stages) => log.info({ ...stages }, 'title-parse-slow-step'),
    rulesRevision(),
  ),
  ...(titleModelParser
    ? {
        titleModel: new TitleModelStep(semanticDatabase, titleModelParser, {
          dailyCalls: readPositiveInteger(
            process.env.OPENQAREER_TITLE_MODEL_DAILY_CALLS,
            TITLE_MODEL_DAILY_CALLS,
          ),
          // Потолок вызовов за жизнь процесса (перепрогон после разморозки; 1 вызов = до 40 названий).
          ...(process.env.OPENQAREER_TITLE_MODEL_RUN_CALLS
            ? {
                maxCallsPerRun: readPositiveInteger(
                  process.env.OPENQAREER_TITLE_MODEL_RUN_CALLS,
                  Number.MAX_SAFE_INTEGER,
                ),
              }
            : {}),
          // Неполная пачка (меньше 40 названий) ждёт добора, мс; полная уходит сразу.
          ...(process.env.OPENQAREER_TITLE_MODEL_BATCH_WAIT_MS
            ? {
                maxWaitMs: readNonNegativeInteger(
                  process.env.OPENQAREER_TITLE_MODEL_BATCH_WAIT_MS,
                  DEFAULT_PARTIAL_BATCH_WAIT_MS,
                ),
              }
            : {}),
          log,
        }),
      }
    : {}),
  ...(linkedinPoolExecutor ? { linkedinPoolExecutor } : {}),
  // B643-3: размещения компаний; откат — OPENQAREER_COMPANY_PLACEMENT_OFF=1.
  ...(process.env.OPENQAREER_COMPANY_PLACEMENT_OFF === '1'
    ? {}
    : {
        placements:
          process.env.OPENQAREER_COMPANY_ADMIN_SUMMARY_OFF === '1'
            ? new PlacementBackfillTicker(newPlacementBackfill())
            : // B817: the admin company summary shares this tick; off — OPENQAREER_COMPANY_ADMIN_SUMMARY_OFF=1.
              new PlacementWithSummaryTicker(
                newPlacementBackfill(),
                new CompanySummaryTicker(new CompanySummaryBuilder(semanticDatabase)),
                {
                  onPass: (report) => log.info({ ...report }, 'company-admin-summary-pass'),
                  onError: (error) =>
                    log.error({ reason: describeFailure(error) }, 'company-admin-summary-failed'),
                },
                curationJobs,
              ),
      }),
  // B643-8: компания для строк агрегаторов по точному имени; откат — OPENQAREER_AGGREGATOR_COMPANY_OFF=1.
  ...(process.env.OPENQAREER_COMPANY_PLACEMENT_OFF === '1' ||
  process.env.OPENQAREER_AGGREGATOR_COMPANY_OFF === '1'
    ? {}
    : {
        aggregatorCompanies: new AggregatorCompanyTicker(
          new AggregatorCompanyBackfill(semanticDatabase, { autoResolve: true }),
        ),
      }),
  // B643: careers pages that are not vacancy pages or stay closed leave the directory; off — OPENQAREER_CAREERS_PRUNE_OFF=1.
  ...(process.env.OPENQAREER_CAREERS_PRUNE_OFF === '1'
    ? {}
    : { careersPrune: new CareersPruneTicker(new CareersPrune(semanticDatabase)) }),
  // B910: every source of a company from its collected FreeHire card; OPENQAREER_COMPANY_SOURCES=count|on.
  ...(companySources === 'off'
    ? {}
    : {
        companySources: new CompanySourceTicker([
          new CompanySourceBackfill(semanticDatabase, { mode: companySources }),
          ...(boardLinks === 'off'
            ? []
            : [new BoardLinkBackfill(semanticDatabase, { mode: boardLinks })]),
        ]),
      }),
  purgeRecruiters: () => purgeExpiredRecruiters(semanticDatabase, new Date()),
});

// Разовая разморозка названий с живыми вакансиями: включается на хосте флагом и после прогона снимается.
if (process.env.OPENQAREER_TITLE_UNFREEZE === '1') {
  void unfreezeLiveTitles(semanticDatabase)
    .then((report) => log.info({ ...report }, 'title-model-unfreeze-done'))
    .catch((error: unknown) =>
      log.error({ reason: describeFailure(error) }, 'title-model-unfreeze-failed'),
    );
}

function readPositiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function readNonNegativeInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

/** B759: фоновые задания по расписанию — после SIGTERM новые не начинаются. */
const stopJobs: Array<() => unknown> = [];
let stopSalaryMarketSnapshots: (() => void) | undefined;
let stopCatalogRuSummaries: (() => void) | undefined;
let stopOpenRouterBalance: (() => void) | undefined;
let stopCatalogSearchEvidence: (() => void) | undefined;
let stopLinkedinOrgResolver: (() => void) | undefined;
let shuttingDown = false;
let restoreInFlight: Promise<unknown> | undefined;
function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return Promise.resolve();
  shuttingDown = true;
  return shutdownMaintenance(signal, {
    stopTimers: () => {
      const stopped = Promise.all(stopJobs.splice(0).map((stop) => stop()));
      stopSalaryMarketSnapshots?.();
      stopCatalogRuSummaries?.();
      stopOpenRouterBalance?.();
      stopCatalogSearchEvidence?.();
      stopLinkedinOrgResolver?.();
      return stopped;
    },
    abortCollection: () => {
      collection.abort();
      // Выборки в потоке получают отказ сразу: обход сохраняет курсор по прочитанному.
      void hhFetchInWorker?.close();
      void fetchThreads?.close();
    },
    stopWorker: async () => {
      const [stopped] = await Promise.all([worker.stop(), composed.collector?.stop()]);
      return stopped;
    },
    startup: restoreInFlight,
    closeStores: () => {
      semanticDatabase.close();
      titleBulkRuntime.close();
      linkedinPoolRepository?.close();
      composed.close();
    },
    busyReads: busyHeavyReads,
    log,
    exit: (code) => leaveProcess(code, process),
  });
}
process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

try {
  restoreInFlight = worker.restore();
  await restoreInFlight;
  restoreInFlight = undefined;
  worker.reportMemory();
  // B761: что выполнялось в стоянке от 10 с — верх профиля за её окно (13:52 15.12: 20 с процессора без SQL).
  const stallProfile = startStallProfile(log);
  const compactLoad = createPoolCompactLoad({
    // Без буфера приём пишет напрямую и отстать не может.
    intakeAgeSec: () => (composed.collector ? composed.collector.oldestAgeSec() : 0),
  });
  startEventLoopDelayLog(log, {
    onStall: (ms, cpuMs) => {
      recordStepStall(ms);
      noteStall(ms);
      recordEventLoopStall(ms);
      compactLoad.noteStall(ms);
      void stallProfile.onStall(ms, cpuMs);
    },
  });
  startStepTimingLog(log);
  // B761: что держит цикл — минута профиля процессора на старте и через 15 минут, дальше раз в час.
  // B878: только с OPENQAREER_CPU_PROFILE=1.
  startCpuProfileLog(log, { atStart: true });
  worker.start();
  // B901: приём буфера идёт своим таймером, не шагом обхода; в стоянке называется отдельно.
  runAsStep('collectorIntake', () => composed.collector?.start(untilWalReset(composed.engine)));
  // B878: пережатие старых записей; включает OPENQAREER_POOL_REPACK=count|on.
  schedulePoolRepack(semanticDatabase, poolRepackMode(process.env.OPENQAREER_POOL_REPACK), log);
  // B878: строки пула вплотную, без изменения содержимого; включает OPENQAREER_POOL_COMPACT=count|on.
  const compactMode = poolCompactMode(process.env.OPENQAREER_POOL_COMPACT);
  const purgeMode = expiredPurgeMode(process.env.OPENQAREER_EXPIRED_PURGE);
  const twinRows = twinRowsMode(process.env.OPENQAREER_ORACLE_TWIN_ROWS);
  const storePack = storePackMode(process.env.OPENQAREER_STORE_PACK);
  if (
    compactMode !== 'off' ||
    storePack !== 'off' ||
    purgeMode !== 'off' ||
    twinRows.kind === 'on' ||
    twinRows.kind === 'back'
  ) {
    const onError = (error: Error) =>
      log.error({ reason: error.message }, 'pool-compact-probe-failed');
    stopJobs.push(startSiteProbe(compactLoad.noteSite, onError));
  }
  stopJobs.push(
    schedulePoolCompact(semanticDatabase, compactMode, log, { load: compactLoad.waiting }),
  );
  // B878: чистка снятых; включает OPENQAREER_EXPIRED_PURGE=dry|on, удаляет снятые до _BEFORE, не больше _PER_DAY за сутки и _TOTAL всего.
  stopJobs.push(
    scheduleExpiredPurge(semanticDatabase, purgeMode, log, {
      perDay: expiredPurgeLimit(process.env.OPENQAREER_EXPIRED_PURGE_PER_DAY),
      total: expiredPurgeLimit(process.env.OPENQAREER_EXPIRED_PURGE_TOTAL),
      before: process.env.OPENQAREER_EXPIRED_PURGE_BEFORE,
      acceptedUnlinked: expiredPurgeLimit(process.env.OPENQAREER_EXPIRED_PURGE_UNLINKED),
      peopleElsewhere: config.usersDatabase?.kind === 'postgres',
      load: compactLoad.waiting,
    }),
  );
  // B878: сжатие карточек компаний и журнала разбиений; включает OPENQAREER_STORE_PACK=dry|on|back.
  stopJobs.push(
    scheduleStorePack(semanticDatabase, storePack, log, { load: compactLoad.waiting }),
  );
  // B891: признак «без текста» карточек каталога; включает OPENQAREER_HIDE_NO_TEXT=count|on.
  scheduleCatalogTextScan(
    semanticDatabase,
    hideNoTextMode(process.env.OPENQAREER_HIDE_NO_TEXT),
    log,
  );
  // B891: основную вакансию склейки сняли — карточка берёт текст у живой, а без живых отмечается.
  stopJobs.push(scheduleCatalogTextRecords(semanticDatabase, composed.pool, log));
  // B911: снятая по самой вакансии: опустевшую карточку убирает обслуживание, не сайт.
  stopJobs.push(scheduleEmptiedCardCloser(semanticDatabase, composed.pool, log));
  // B911: разовое снятие вакансий ADP по проверенному списку; без OPENQAREER_ADP_LIST_ONCE ничего.
  stopJobs.push(
    scheduleAdpListOnce(semanticDatabase, { pool: composed.pool, engine: composed.engine }, log, {
      peopleElsewhere: config.usersDatabase?.kind === 'postgres',
    }),
  );
  // B891: отмеченную закрываем, когда её страницы отвечают «нет»; по флагу.
  scheduleDeadCardCloser(semanticDatabase, composed.pool, log);
  // B891: очередь «текст нужен» для строк пула, записанных до неё; без неё обход их не видит.
  scheduleTextNeedFill(semanticDatabase, log);
  // B891: отметка «текста нет» для первых окон списков и ленты главной; страница читает только её.
  scheduleFirstWindowMarks(
    semanticDatabase,
    createWalGate(),
    () => readDiskCapacity(semanticDatabase.location() ?? undefined)?.walSizeMb ?? 0,
    log,
  );
  // B897: адреса и карточки каталога для вакансий без английского слага; `off`/`count` — OPENQAREER_CATALOG_ADDRESS_FILL.
  scheduleCatalogAddressFill(
    semanticDatabase,
    addressFillMode(process.env.OPENQAREER_CATALOG_ADDRESS_FILL),
    log,
  );
  // B959: прежние переходы на уже поглощённые карточки, один проход после запуска; `back` — возврат.
  scheduleAbsorbRedirectRepair(semanticDatabase, absorbRedirects, log);
  // B910: проба склейки карточек одного узла Oracle; без OPENQAREER_CARD_MERGE ничего.
  scheduleCardMerge({
    database: semanticDatabase,
    mode: cardMergeMode(process.env.OPENQAREER_CARD_MERGE),
    log,
    dropClusterSnapshot: () => composed.engine.dropClusterSnapshot(),
  });
  // B973: повторы вакансий Oracle; без OPENQAREER_ORACLE_TWIN_ROWS ничего. Два тяжёлых хода сразу не идут.
  stopJobs.push(
    scheduleTwinRows({
      database: semanticDatabase,
      mode: twinRows,
      log,
      dropClusterSnapshot: () => composed.engine.dropClusterSnapshot(),
      load: compactLoad.waiting,
      peopleElsewhere: config.usersDatabase?.kind === 'postgres',
      ...(compactMode === 'on' ? { otherHeavy: 'OPENQAREER_POOL_COMPACT' } : {}),
      ...(['on', 'back'].includes(process.env.OPENQAREER_CARD_MERGE ?? '')
        ? { otherHeavy: 'OPENQAREER_CARD_MERGE' }
        : {}),
    }),
  );
  // B907: источники, читавшие сайт чужой компании; без OPENQAREER_FOREIGN_SOURCES ничего.
  scheduleForeignSources({
    database: semanticDatabase,
    mode: foreignSourcesMode(process.env.OPENQAREER_FOREIGN_SOURCES),
    log,
    dropClusterSnapshot: () => composed.engine.dropClusterSnapshot(),
  });
  // B878: вакансии, снятые по ложному HEAD; без OPENQAREER_HEAD_RECHECK=on только счёт.
  scheduleHeadRecheck(
    semanticDatabase,
    headRecheckMode(process.env.OPENQAREER_HEAD_RECHECK),
    {
      readBoard: (sourceId) => composed.engine.readBoardIds(sourceId),
      probe: createHttpLinkProbe(),
      reopen: (ids) => composed.engine.reopenFalselyGone(ids),
    },
    log,
  );
  // B878: разовый возврат вакансий Workday, подтверждённых открытыми.
  scheduleWorkdayRestore(semanticDatabase, {
    entries: WORKDAY_RESTORE,
    restore: (id, url) => composed.engine.restoreWithUrl(id, url),
    log: (event) => console.info(JSON.stringify(event)),
  });
  // B878: порог 15 и 8 ГБ свободных — сообщение владельцу, раз в сутки.
  startDiskTelemetry(
    config.databasePath,
    log,
    undefined,
    createDiskSpaceAlert({
      database: semanticDatabase,
      log,
      notify: (text) => notifyOwner(config, text),
    }),
  );
  // B752: разбиение склеенных кластеров — только по флагу и не в такте старта.
  const clusterSplitConfig = readClusterSplitConfig(process.env);
  if (clusterSplitConfig.enabled) {
    setTimeout(() => {
      void startClusterSplit({
        db: semanticDatabase,
        databasePath: config.databasePath,
        config: clusterSplitConfig,
        log,
        isStopped: () => shuttingDown,
        dropClusterSnapshot: () => composed.engine.dropClusterSnapshot(),
      }).catch((error: unknown) =>
        log.error({ message: (error as Error).message }, 'cluster_split_failed'),
      );
    }, CLUSTER_SPLIT_START_DELAY_MS);
  }
  // B843: IP входа живёт не дольше сессии.
  // B859: при флаге базы пользователей уборка идёт в PostgreSQL, иначе в SQLite.
  const usersPool = usersPostgresPoolFor(config);
  stopJobs.push(
    scheduleSessionPurge(
      usersPool ? postgresSessionPurge(usersPool) : sqliteSessionPurge(semanticDatabase),
      log,
    ),
  );
  // B535: landing numbers are counted here, never on the web server's event loop.
  // B916: задание, не завершавшееся дольше двух сроков, — в журнал и владельцу, раз в сутки.
  stopJobs.push(
    scheduleOverdueAlert({
      database: semanticDatabase,
      log,
      notify: (text) => notifyOwner(config, text),
    }),
  );
  // B916: тяжёлые задания ниже читают диск по одному, начиная через 2 минуты после старта.
  openHeavyLane();
  stopJobs.push(scheduleLandingStatsJob(semanticDatabase, log));
  // CPO 27.10: курсы ЦБ для фильтра «Зарплата», раз в сутки, наружу ходит только этот процесс.
  stopJobs.push(scheduleCurrencyRatesJob(semanticDatabase, log));
  stopSalaryMarketSnapshots = scheduleSalaryMarketSnapshots(semanticDatabase, log);
  // Sitemap files: the listings query groups the whole catalog, so it runs here too.
  stopJobs.push(scheduleCatalogSitemapJob(semanticDatabase, log, config));
  stopJobs.push(schedulePermanentIndexNow(semanticDatabase, log));
  // 11.11: 2 000 random sitemap addresses a day by the same rules as verify-sitemap.
  stopJobs.push(scheduleSitemapHealth(semanticDatabase, log, config));
  // 04.11: listings with impressions in Google keep `index` below their threshold.
  stopCatalogSearchEvidence = scheduleCatalogSearchEvidence(
    semanticDatabase,
    process.env.OPENQAREER_GSC_SERVICE_ACCOUNT_B64,
    log,
  );
  // 03.11: Russian card summaries through the bulk channel, newest indexable cards first.
  stopCatalogRuSummaries = scheduleCatalogRuSummaryJob(semanticDatabase, config.databasePath, log);
  // 04.11: hourly OpenRouter balance check, one Telegram alert per UTC day below the threshold.
  stopOpenRouterBalance = scheduleOpenRouterBalanceAlert(
    semanticDatabase,
    config.providerCredentials?.openrouter,
    config,
    log,
  );
  // B546: market salary estimates stream every salaried vacancy, so only here.
  stopJobs.push(scheduleMarketSalaryEstimateJob(semanticDatabase, log));
  // B803: страны работодателей и словарь городов для вакансий без названной страны.
  stopJobs.push(scheduleEmployerCountryJob(semanticDatabase, log));
  // B803: рост цен, пересборка, покрытие и свежесть оценок.
  stopJobs.push(scheduleSalaryUpkeep(semanticDatabase, log));
  // 03.11: область удалёнки для проекций, записанных до неё, пачками по 200.
  stopJobs.push(scheduleRemoteScopeBackfill(semanticDatabase, log));
  // B866: период в подписях зарплаты для строк, записанных до него; пачками, с курсором.
  stopJobs.push(scheduleSalaryLabelBackfill(semanticDatabase, log));
  // B889: формат работы и месячная зарплата строк каталога; малыми пачками, под сторожами WAL и диска.
  stopJobs.push(scheduleCatalogFacets(semanticDatabase, log));
  // Города-тёзки: раздел места у прежних строк каталога; пачками, с курсором.
  stopJobs.push(scheduleCatalogPlaceBackfill(semanticDatabase, log));
  // B889: дата публикации из будущего в готовых строках каталога опускается до последнего наблюдения.
  stopJobs.push(scheduleCatalogFuturePublished(semanticDatabase, log));
  // B803: открытая статистика заработков, раз в неделю.
  stopJobs.push(scheduleOpenStatisticsJob(semanticDatabase, log));
  // B878: два индекса, повторяющие соседние, — один раз, с прогревом.
  stopJobs.push(scheduleDuplicateIndexDrop(semanticDatabase, log));
  // B702: узкая таблица фактов подбора — переносится порциями, один раз.
  stopJobs.push(scheduleMatchFacts(semanticDatabase, log));
  // B702: узкая таблица руководящих вакансий — заполняется порциями, один раз.
  if (process.env.OPENQAREER_MATCH_LEAD !== 'off')
    stopJobs.push(scheduleMatchLead(semanticDatabase, log));
  // B878: строки подбора — в короткую таблицу; включает OPENQAREER_MATCH_ROW_MOVE=on|back.
  stopJobs.push(
    scheduleMatchRowMove(
      semanticDatabase,
      matchRowMoveMode(process.env.OPENQAREER_MATCH_ROW_MOVE),
      log,
    ),
  );
  // B879: города склеек — изменившиеся и один раз старые.
  stopJobs.push(scheduleCityPlaces(semanticDatabase, log));
  // B978: карточка в разделе каждого своего города; включает OPENQAREER_CITY_SECTIONS=fill:<карточек>|fill|on|stop|drop.
  stopJobs.push(
    scheduleCityEntries(
      semanticDatabase,
      citySectionsMode(process.env.OPENQAREER_CITY_SECTIONS),
      log,
    ),
  );
  // B840: счётчики пула по источникам: триггеры, порционное заполнение и ночная сверка.
  stopJobs.push(schedulePoolCounts(semanticDatabase, log));
  // B627 / B643-9: домен, карьеры и ATS без модели (решение владельца 11.11), ≤480 компаний в сутки.
  if (process.env.OPENQAREER_SITE_DISCOVERY_OFF !== '1')
    stopJobs.push(scheduleSiteDiscovery(semanticDatabase, log));
  // B644: компании и доски ATS из каталога репозитория freehire (файл), вместо API freehire.me (B641).
  stopJobs.push(scheduleFreehireRepo(semanticDatabase, log, process.env));
  // B645: все ~520 тыс. компаний freehire по публичным страницам (__data.json), ~3 запроса/с, без модели.
  stopJobs.push(scheduleFreehirePages(semanticDatabase, log, process.env));
  // B621: LinkedIn ID компаний реестра через гостевой доступ, одна компания за такт.
  if (process.env.OPENQAREER_LINKEDIN_ORG_RESOLVER_OFF !== '1') {
    stopLinkedinOrgResolver = scheduleLinkedinOrgResolver(
      semanticDatabase,
      log,
      linkedinBudget,
      linkedinFetch,
    );
    // Замер бюджета раз в 15 минут: процесс перезапускается чаще часа (B622).
    setInterval(
      () =>
        log.info(
          {
            ...linkedinBudget.stats(),
            ...(websharePool ? { webshare: websharePool.stats() } : {}),
          },
          'linkedin-budget',
        ),
      15 * 60_000,
    ).unref();
  }
  log.info(
    {
      sources: composed.engine.getSources().length,
      linkedinEgress:
        staticProxies.length > 0 ? 'static-proxies' : websharePool ? 'webshare' : 'direct',
    },
    'maintenance-started',
  );
} catch (error: unknown) {
  log.error(
    {
      errorName: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message : String(error),
    },
    'maintenance-start-failed',
  );
  composed.close();
  linkedinPoolRepository?.close();
  process.exit(1);
}
