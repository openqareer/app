import { addConfirmed, confirmCards, NOTHING_CONFIRMED, type Confirmed } from './bulkConfirm';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { askCard, SERIES_CARDS, type SeriesAnswer, type SeriesFetch } from './cardSeries';
import { askBulk, BulkQueue, type BulkAnswer, type BulkCard } from './bulkText';
import {
  asksToWait,
  fetchWorkdayDetail,
  type WorkdayDetailFetch,
  type WorkdayDetailResponse,
} from './detailFetch';
import {
  detailTextSourceFor,
  isDetailTextSource,
  type BoardPace,
  type DetailTextSource,
} from './detailTextSources';
import { logGoneEvidence } from './goneEvidence';
import { siteTextKnown } from './companySitePage';
import type { TextBackfillOptions, WorkdayDescriptionPool } from './textFillOptions';
import {
  countByFamily,
  familyOf,
  type Outcome,
  type TextFillGate,
  type WorkdayDescriptionReport,
} from './textFillReport';
import { TRUST_EVERY_PAGE, type PageEvidence } from './pageGoneTrust';
import { countLanes, HostPace, hostKey, pickLanes, type LaneReport } from './textLanes';
import { WORKDAY_SOURCE_PREFIX } from './workdayBoardSources';
import { TextByUrl } from './textByUrl';
import { withWorkdayText } from './workdayText';
import {
  AttemptLog,
  FailureLog,
  FINAL_REASONS,
  NETWORK_REASONS,
  NetworkBackoff,
  NoTextStreak,
  reasonForError,
  reasonForStatus,
  type FailureReason,
} from './textFillFailures';

/**
 * Дочитывание текста вакансий Workday (B535).
 *
 * Список Workday описаний не отдаёт, и до этого среза карточка несла склейку
 * «название — город» под видом описания. Полный текст есть только в запросе
 * по одной вакансии: `GET https://<host>/wday/cxs/<tenant>/<site><externalPath>`
 * → `jobPostingInfo.jobDescription` (HTML). На проде 20.10 таких записей
 * 5 613 в 13 тенантах, поэтому дочитывание — фоновый шаг воркера обслуживания:
 * не больше `perSource` запросов на хост за тик, хосты параллельно, внутри
 * хоста по одному с паузой. Новые записи идут первыми.
 *
 * Тот же шаг дочитывает и другие площадки без текста в списке —
 * SmartRecruiters, Eightfold, Habr Career, YC (`detailTextSources.ts`).
 */

const DEFAULT_PER_SOURCE = 2;
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_DELAY_MS = 1_500;
/** B891: тексты списка пишутся порциями с паузой: 50 одной транзакцией дают стоянку. */
const BULK_WRITE_CHUNK = 10;
const BULK_WRITE_PAUSE_MS = 250;
/** B891: предел разбора одного списка; что не успело, спрашивается снова без попытки. */
const BULK_PARSE_MS = 5_000;

export { fetchWorkdayDetail, type WorkdayDetailFetch, type WorkdayDetailResponse };
export { mergeWorkdaySnapshot, withWorkdayText } from './workdayText';
export type { TextFillGate, WorkdayDescriptionPool, WorkdayDescriptionReport };

export function isWorkdaySource(sourceId: string): boolean {
  return sourceId.startsWith(WORKDAY_SOURCE_PREFIX);
}

/**
 * Публичная ссылка `https://<host>/<site>/job/...` → адрес cxs. Тенант берётся
 * из id источника, хост обязан быть `*.myworkdayjobs.com`: иначе запрос ушёл бы
 * туда, куда указала чужая запись.
 */
export function workdayDetailUrl(sourceId: string, publicUrl: string): string | undefined {
  if (!isWorkdaySource(sourceId)) return undefined;
  return detailTextSourceFor(sourceId)?.detailUrl(sourceId, { url: publicUrl });
}

export function readWorkdayDescription(payload: unknown): string {
  return detailTextSourceFor(WORKDAY_SOURCE_PREFIX)?.readText(payload) ?? '';
}

interface SourceAt {
  readonly sourceId: string;
  readonly position: number;
}

const DEFAULT_THROTTLE_PAUSE_MS = 15 * 60_000;
/**
 * B761 25.11, прод: 12,7 из 13,7 тыс. площадок без единой записи на дочитку стоили 87 с
 * чтения пула за проход, а проход шёл каждые 20 с. Пустая площадка ждёт час или нового
 * принятого чтения (`wake`).
 */
const IDLE_PAUSE_MS = 60 * 60_000;
/** Разброс паузы: без него пустые площадки снова смотрелись бы все разом раз в час. */
const IDLE_PAUSE_JITTER = 0.2;
/**
 * Время обхода площадок без известной работы за такт (10 с). Предел в 200 площадок на холодной
 * базе занимал 38 с первой минуты (прод 25.11, 07:30Z): обход большой площадки — десятки мс.
 */
const PROBE_BUDGET_MS = 2_000;
const NO_TEXT_PAUSE_MS = 6 * 60 * 60_000;
/**
 * Столько человек ждёт текст открытой карточки. Запрошенные раньше, как и вся подборка, идут первыми
 * в серии: на общем хосте Paylocity и Paycom такая доска есть всегда, и за место приходил один текст.
 */
const JUST_OPENED_MS = 60_000;
/** Стоянка цикла от этого порога обрывает запросы по таймауту: массовый такт пропускается. */
const LOOP_STALL_SKIP_MS = 3_000;

export class WorkdayDescriptionBackfill {
  private readonly pool: WorkdayDescriptionPool;
  private readonly sourceIds: () => readonly string[];
  private readonly fetchDetail: WorkdayDetailFetch;
  private readonly fetchSeries: SeriesFetch | undefined;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly perSource: number;
  private readonly maxAttempts: number;
  private readonly delayMs: number;
  private readonly now: () => number;
  private readonly random: () => number;
  private readonly elapsed: () => number;
  /** Темп источника без своего `intervalMs`; 0 — каждый такт. */
  private readonly defaultIntervalMs: number;
  private readonly hasRoom: () => boolean;
  private readonly massFill: () => boolean;
  private readonly familyPerTick: number | undefined;
  private readonly bulkSize: number;
  private readonly confirmPerTurn: number;
  /** B911: доски, чья последняя пачка или проверка нашла живую карточку. */
  private readonly listed = new Set<string>();
  private confirmed = NOTHING_CONFIRMED;
  private readonly loopStallMs: () => number;
  private readonly maxInFlight: number;
  private readonly boardUrl: (sourceId: string) => string | undefined;
  /** B886: запросы идут в потоке — общий темп действует и для `threadPace`. */
  private readonly threaded: boolean;
  private readonly textByUrl = new TextByUrl();
  /** B891: когда хост семейства можно спрашивать снова. */
  private readonly hostPace: HostPace;
  /** B886: когда площадка последний раз получила место в работе. */
  private readonly servedAt = new Map<string, number>();
  /** Когда источник снова можно спрашивать (темп и пауза после 429). */
  private readonly nextDueAt = new Map<string, number>();
  /** Место неспрошенной доски в первом круге процесса. */
  private readonly startRanks = new Map<string, number>();
  /** Площадки, где дочитывать было нечего. */
  private readonly idle = new Set<string>();
  private readonly attempts: AttemptLog;
  /** B886: хосты сайтов компаний, чья страница читается сейчас. */
  private readonly siteHosts = new Set<string>();
  /** B891: площадки, чей запрос ещё идёт: следующий такт берёт остальные, медленные его не держат. */
  private readonly inFlight = new Set<string>();
  /** B891: половины упавших пачек и номера на одиночную проверку. */
  private readonly bulkQueue = new BulkQueue();
  /** Доски с карточкой, которую только что открыл человек: она идёт одна, серию не ждёт. */
  private opened: ReadonlySet<string> = new Set();
  private readonly noTextStreak = new NoTextStreak();
  private readonly network = new NetworkBackoff();
  /** B886: карточки с окончательным ответом, ещё не снятые с первого места. */
  private settled: readonly string[] = [];
  /** С какого места списка площадок продолжается обход без известной работы. */
  private probeCursor = 0;
  private readonly evidence: PageEvidence;

  constructor(options: TextBackfillOptions) {
    this.pool = options.pool;
    this.evidence = options.evidence ?? TRUST_EVERY_PAGE;
    this.sourceIds = options.sourceIds;
    this.hostPace = new HostPace(options.hostPauses);
    this.fetchDetail = options.fetchDetail ?? fetchWorkdayDetail;
    this.fetchSeries = options.fetchSeries;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.perSource = options.perSource ?? DEFAULT_PER_SOURCE;
    this.maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    this.attempts = new AttemptLog(this.maxAttempts);
    this.delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
    this.now = options.now ?? Date.now;
    this.random = options.random ?? Math.random;
    this.elapsed = options.elapsed ?? (() => performance.now());
    this.defaultIntervalMs = options.defaultIntervalMs ?? 0;
    this.hasRoom = options.hasRoom ?? (() => true);
    this.massFill = options.massFill ?? (() => true);
    this.familyPerTick = options.familyPerTick;
    this.bulkSize = options.bulkSize ?? 0;
    this.confirmPerTurn = options.confirmPerTurn ?? 0;
    this.loopStallMs = options.loopStallMs ?? (() => 0);
    this.maxInFlight = options.maxInFlight ?? Number.POSITIVE_INFINITY;
    this.threaded = options.maxInFlight !== undefined;
    this.boardUrl = options.boardUrl ?? (() => undefined);
  }

  /**
   * Один тик. Ждёт только то, что сам начал: площадки прошлых тиков, ещё не ответившие, в него
   * не входят, поэтому медленное семейство не задерживает остальные.
   */
  async step(): Promise<WorkdayDescriptionReport> {
    const startedAt = this.now();
    const failures = new FailureLog();
    this.confirmed = NOTHING_CONFIRMED;
    const { working, probes, lanes } = this.dueSources(startedAt);
    // B641 10.11: выборка площадки без текста — до 100 мс; 147 площадок подряд
    // держали цикл событий до 8 с. Каждая площадка начинается в своём обороте.
    const started: Promise<Outcome[]>[] = [];
    const sourceOf: string[] = [];
    let probesFrom: number | undefined;
    for (const [index, { sourceId, position }] of [...working, ...probes].entries()) {
      await new Promise<void>((resolve) => setImmediate(resolve));
      if (index >= working.length) {
        // Время по часам: в него входит и работа, идущая между площадками.
        probesFrom ??= this.elapsed();
        if (this.elapsed() - probesFrom >= PROBE_BUDGET_MS) break;
        this.probeCursor = position + 1;
      }
      // Пока цикл ждал оборота, соседний тик мог уже взять площадку.
      if (this.inFlight.has(sourceId)) continue;
      this.inFlight.add(sourceId);
      // B756 22.11: обработчик — сразу. Площадка, упавшая, пока цикл ещё ждёт оборота,
      // давала отказ без обработчика и роняла процесс (exit 1 на «database is locked»).
      sourceOf.push(sourceId);
      started.push(
        this.stepSource(sourceId, failures)
          .catch((): Outcome[] => {
            failures.add(sourceId, 'scan_failed');
            return ['failed'];
          })
          .finally(() => {
            this.settlePriority(failures);
            this.inFlight.delete(sourceId);
          }),
      );
    }
    const outcomes = await Promise.all(started);
    const flat = outcomes.flat();
    return {
      byFamily: countByFamily(sourceOf, outcomes),
      ...failures.report(familyOf),
      ...this.gateReport(),
      ...(lanes ? { lanes } : {}),
      ...(this.confirmed.checked > 0 ? { confirm: this.confirmed } : {}),
      requested: flat.length,
      loaded: flat.filter((o) => o === 'loaded').length,
      gone: flat.filter((o) => o === 'gone').length,
      failed: flat.filter((o) => o === 'failed' || o === 'offline').length,
      throttled: flat.filter((o) => o === 'throttled').length,
    };
  }

  private lastGateKey = '';

  private gateReport(): { gate: TextFillGate; gateChanged: boolean } {
    const gate = this.gateState();
    const key = `${gate.flag}|${gate.wal}|${gate.room}|${gate.calm}|${gate.moving ?? false}`;
    const gateChanged = key !== this.lastGateKey;
    this.lastGateKey = key;
    return { gate, gateChanged };
  }

  private paceOf(sourceId: string): BoardPace | undefined {
    const source = detailTextSourceFor(sourceId);
    return source?.family ?? (this.threaded ? source?.threadPace : undefined);
  }

  private loopCalm(): boolean {
    return this.loopStallMs() < LOOP_STALL_SKIP_MS;
  }

  private gateState(): TextFillGate {
    const state = this.pool.textFillGateState?.();
    return {
      calm: this.loopCalm(),
      flag: this.massFill(),
      wal: state?.wal ?? true,
      room: state?.room ?? true,
      walMb: state?.walMb ?? 0,
      ...(state?.moving ? { moving: true } : {}),
    };
  }

  /** Площадки с работой — все; новые, разбуженные и пустые — в пределах бюджета такта. */
  private dueSources(nowMs: number): {
    working: SourceAt[];
    probes: SourceAt[];
    lanes?: LaneReport;
  } {
    const room = this.hasRoom();
    const mass = this.massFill() && this.loopCalm();
    const priority = new Set(this.pool.sourcesWithPriority?.() ?? []);
    this.opened =
      priority.size === 0
        ? priority
        : new Set(this.pool.sourcesWithPriority?.(nowMs - JUST_OPENED_MS));
    this.opened.forEach((sourceId) => this.network.reopen(sourceId));
    const needing = this.pool.sourcesNeedingText?.();
    const eligible = this.sourceIds()
      .map((sourceId, position) => ({ sourceId, position }))
      .filter(({ sourceId }) => isDetailTextSource(sourceId) && !this.inFlight.has(sourceId))
      .filter(({ sourceId }) => (this.nextDueAt.get(sourceId) ?? 0) <= nowMs)
      // У площадки без общего темпа пауза хоста записана на неё саму.
      .filter(({ sourceId }) => !this.hostPace.isWaiting(sourceId, nowMs))
      // Без записей в очереди спрашивать нечего; место обхода не зависит от перезапуска.
      .filter(({ sourceId }) => !needing || needing.has(sourceId) || priority.has(sourceId))
      // Сайтов компаний тысячи: без потока и списка нуждающихся их обход занял бы такт целиком.
      .filter(({ sourceId }) => needing || !detailTextSourceFor(sourceId)?.anySite)
      .filter(({ sourceId }) => {
        // B891: сторож и флаг — только для семейств досок; прежние источники работают как до него.
        // Открытую человеком карточку семейства читают всегда.
        return (
          detailTextSourceFor(sourceId)?.family === undefined ||
          priority.has(sourceId) ||
          (room && mass)
        );
      });
    const { due, lanes } = this.withinFamilyPace(eligible, nowMs, priority);
    // Доска семейства, выбранная счётом `perTick`, — работа, а не проба: бюджет проб на неё не действует.
    const isProbe = ({ sourceId }: SourceAt) =>
      this.paceOf(sourceId) === undefined &&
      (this.idle.has(sourceId) || !this.nextDueAt.has(sourceId));
    const probes = due.filter(isProbe);
    return {
      ...(lanes ? { lanes } : {}),
      working: due.filter((source) => !isProbe(source)),
      // Продолжение с места остановки: разбуженные в начале списка не отодвигают хвост.
      probes: [
        ...probes.filter(({ position }) => position >= this.probeCursor),
        ...probes.filter(({ position }) => position < this.probeCursor),
      ],
    };
  }

  private withinFamilyPace(
    eligible: SourceAt[],
    nowMs: number,
    priority: ReadonlySet<string>,
  ): { due: SourceAt[]; lanes?: LaneReport } {
    const paced = eligible.filter((item) => this.paceOf(item.sourceId) !== undefined);
    const chosen = pickLanes(
      paced.map((item) => item.sourceId),
      {
        priority,
        inFlight: this.inFlight,
        maxInFlight: this.maxInFlight,
        paceOf: (sourceId) => this.paceOf(sourceId),
        hostOf: (sourceId, pace) => this.hostOf(sourceId, pace),
        isWaiting: (host) => this.hostPace.isWaiting(host, nowMs),
        rankOf: (sourceId) => this.dueRank(sourceId),
        perTick: (pace) => this.familyPerTick ?? pace.perTick,
        isBulk: (sourceId) => detailTextSourceFor(sourceId)?.bulk !== undefined,
        servedAt: this.servedAt,
      },
    );
    for (const sourceId of chosen) this.servedAt.set(this.paceOf(sourceId)!.id, nowMs);
    const due = eligible.filter(
      (item) => this.paceOf(item.sourceId) === undefined || chosen.has(item.sourceId),
    );
    if (!this.threaded) return { due };
    const count = (sources: Iterable<string>) => countLanes(sources, (id) => this.paceOf(id));
    const lanes = {
      max: this.maxInFlight,
      busy: count(this.inFlight),
      given: count(chosen),
      priority: [...this.inFlight, ...chosen].filter((id) => priority.has(id)).length,
    };
    return { due, lanes };
  }

  private hostOf(sourceId: string, pace: BoardPace): string {
    return hostKey(sourceId, pace, pace.nodeOf && this.boardUrl(sourceId));
  }

  /**
   * Спрошенные доски идут по сроку (давно подошедший — первым), ни разу не спрошенные — после них.
   * B886: в потоке берутся только доски с работой, и неспрошенная идёт первой: иначе одна доска
   * держала бы общий хост, пока не кончится.
   */
  private dueRank(sourceId: string): number {
    return (
      this.nextDueAt.get(sourceId) ??
      (this.threaded ? this.startRank(sourceId) : Number.MAX_SAFE_INTEGER)
    );
  }

  /**
   * Неспрошенные доски идут в случайном порядке, своём у каждого процесса. По порядку списка круг
   * после перезапуска начинался с одних и тех же: 22.12 места Oracle забирали старые списки с уже
   * закрытыми вакансиями, 17 тыс. номеров за час без единого текста, а 2 604 новые доски ждали.
   */
  private startRank(sourceId: string): number {
    const known = this.startRanks.get(sourceId);
    if (known !== undefined) return known;
    const rank = -1 - this.random();
    this.startRanks.set(sourceId, rank);
    return rank;
  }

  private idlePauseMs(): number {
    return Math.round(IDLE_PAUSE_MS * (1 + IDLE_PAUSE_JITTER * (2 * this.random() - 1)));
  }

  /** Принято новое чтение: пустая площадка смотрится на ближайшем такте. Паузу 429 не снимает. */
  wake(sourceId: string): void {
    if (this.idle.delete(sourceId)) this.nextDueAt.delete(sourceId);
  }

  private async stepSource(sourceId: string, failures: FailureLog): Promise<Outcome[]> {
    const source = detailTextSourceFor(sourceId);
    const paced = source?.intervalMs !== undefined;
    const interval = paced
      ? source.intervalMs! + Math.round(this.random() * (source.intervalJitterMs ?? 0))
      : this.defaultIntervalMs;
    this.nextDueAt.set(sourceId, this.now() + interval);
    const pace = this.paceOf(sourceId);
    const host = pace && this.hostOf(sourceId, pace);
    if (host) this.hostPace.wait(host, this.now() + interval);
    // Решается один раз: карточку могут открыть, пока читается очередь.
    const inSeries = this.takesSeries(sourceId, source);
    const batch = await this.nextBatch(sourceId, source, inSeries);
    const confirms = this.confirms(source);
    if (batch.length === 0 && !(confirms && this.bulkQueue.awaiting(sourceId).length > 0)) {
      this.idle.add(sourceId);
      this.nextDueAt.set(sourceId, this.now() + this.idlePauseMs());
      return [];
    }
    this.idle.delete(sourceId);
    if (source?.anySite) return this.stepSite(sourceId, source, batch[0]!, interval, failures);
    let outcomes: Outcome[];
    if (confirms) {
      outcomes = await this.stepListed(sourceId, source!, batch, failures);
    } else if (source?.bulk && batch.length > 1) {
      outcomes = await this.loadBulk(sourceId, source, batch, failures);
    } else if (source && host && inSeries) {
      outcomes = await this.loadSeries(sourceId, source, batch, failures);
      // Последний запрос серии только что прошёл: пауза хоста считается от него.
      this.nextDueAt.set(sourceId, this.now() + interval);
      this.hostPace.wait(host, this.now() + interval);
    } else {
      outcomes = await this.loadEach(sourceId, batch, failures);
    }
    this.settlePace(sourceId, source, host ?? sourceId, outcomes, failures);
    return outcomes;
  }

  private confirms(source: DetailTextSource | undefined): boolean {
    return this.confirmPerTurn > 0 && this.bulkSize > 1 && source?.bulk?.verdict !== undefined;
  }

  /** B911: пачка, а за ней в том же ходу — одиночные запросы о пропавших из неё. */
  private async stepListed(
    sourceId: string,
    source: DetailTextSource,
    batch: readonly UnifiedVacancy[],
    failures: FailureLog,
  ): Promise<Outcome[]> {
    // Одна карточка списком не спрашивается: упавшая «пачка» из одной вставала бы в голову вечно.
    const single = batch.length === 1 ? batch : [];
    // Новая пачка даёт новое доказательство; остаток прошлой проверяется с её доказательством.
    if (batch.length > 1) this.listed.delete(sourceId);
    const outcomes = batch.length > 1 ? await this.loadBulk(sourceId, source, batch, failures) : [];
    if (outcomes.includes('throttled') || outcomes.includes('offline')) return outcomes;
    const waiting = this.bulkQueue.takeConfirm(sourceId, this.confirmPerTurn - single.length);
    const cards = [...single, ...waiting];
    if (cards.length === 0) return outcomes;
    const answers = await confirmCards({
      sourceId,
      source,
      cards,
      fetchDetail: this.fetchDetail,
      pause: () => this.sleep(this.delayMs),
    });
    for (const card of answers.rest) this.bulkQueue.awaitConfirm(sourceId, card);
    const applied = this.applyConfirmed(sourceId, answers.confirmed, failures);
    return [...outcomes, ...applied, ...(answers.stopped ? [answers.stopped] : [])];
  }

  /**
   * Пустота подтверждает снятие, только если площадка в этом ходу кого-то назвала: иначе она могла
   * переехать или сломался запрос. Неясные и удержанные уходят из очереди на срок «текста нет» —
   * отметка живёт в базе и переживает перезапуск.
   */
  private applyConfirmed(
    sourceId: string,
    confirmed: readonly Confirmed[],
    failures: FailureLog,
  ): Outcome[] {
    if (confirmed.some((card) => card.verdict === 'open')) this.listed.add(sourceId);
    const alive = this.listed.has(sourceId);
    const outcomes: Outcome[] = [];
    const deferred: UnifiedVacancy[] = [];
    let held = 0;
    for (const { vacancy, verdict, url, status, text } of confirmed) {
      if (verdict === 'open') {
        this.evidence.opened(sourceId, vacancy.id, this.now());
        if (text) outcomes.push(this.store(failures, sourceId, vacancy, text));
        else outcomes.push(...this.noteTextless(sourceId, [vacancy], failures));
      } else if (verdict === 'closed' && alive) {
        outcomes.push(this.expire(failures, vacancy.id, sourceId, status, url));
      } else {
        if (verdict === 'closed') held += 1;
        deferred.push(vacancy);
      }
    }
    this.confirmed = addConfirmed(this.confirmed, confirmed, held);
    return [...outcomes, ...this.defer(sourceId, deferred, failures)];
  }

  private defer(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    failures: FailureLog,
  ): Outcome[] {
    if (vacancies.length === 0) return [];
    const kept =
      this.pool.textAbsent !== undefined &&
      this.write(failures, () => this.pool.textAbsent!(vacancies));
    return vacancies.map(({ id }): Outcome => {
      if (!kept) return this.fail(failures, id, sourceId, 'bad_body', this.maxAttempts);
      return 'failed';
    });
  }

  /** База занята: отметка повторится после следующей площадки. */
  private settlePriority(failures: FailureLog): void {
    const ids = this.settled;
    if (ids.length === 0) return;
    if (this.write(failures, () => this.pool.prioritySettled?.(ids))) this.settled = [];
  }

  /** Паузы после ответа: просьба остановиться и площадка, у которой текста нет. */
  private settlePace(
    sourceId: string,
    source: DetailTextSource | undefined,
    host: string,
    outcomes: readonly Outcome[],
    failures: FailureLog,
  ): void {
    if (outcomes.includes('throttled')) {
      const base = source?.throttlePauseMs ?? DEFAULT_THROTTLE_PAUSE_MS;
      const challenged = failures.has(sourceId, 'challenge');
      // Просьба остановиться — от хоста: остальные его доски тоже ждут.
      const pause = this.hostPace.refused(host, this.now(), base, challenged);
      this.nextDueAt.set(sourceId, this.now() + pause);
    } else if (outcomes.includes('loaded')) {
      this.hostPace.answered(host);
    }
    // Площадка молчит о тексте: пауза на часы; после неё счёт с начала, спрошенные не повторяются.
    const batch = source?.bulk ? Math.min(this.bulkSize, source.bulk.size) : 1;
    if (this.noTextStreak.reached(sourceId, batch)) {
      this.nextDueAt.set(sourceId, this.now() + NO_TEXT_PAUSE_MS);
      this.noTextStreak.forget(sourceId);
    }
  }

  /**
   * B886: карточки разных сайтов компаний бывают на одном хосте. Страница читается, только если
   * хост свободен и выдержал паузу; иначе сайт ждёт его срока.
   */
  private async stepSite(
    sourceId: string,
    source: DetailTextSource,
    vacancy: UnifiedVacancy,
    interval: number,
    failures: FailureLog,
  ): Promise<Outcome[]> {
    // Открытая человеком карточка приходит и с готовым описанием из ленты: страница ей не нужна.
    if (siteTextKnown(vacancy)) {
      this.write(failures, () => this.pool.textAbsent?.([vacancy]));
      return [];
    }
    const url = source.detailUrl(sourceId, vacancy);
    if (!url) return this.noteTextless(sourceId, [vacancy], failures, 'no_url');
    const host = new URL(url).hostname;
    if (this.siteHosts.has(host) || this.hostPace.isWaiting(host, this.now())) {
      const readyAt = Math.max(this.hostPace.readyAt(host), this.now() + interval);
      this.nextDueAt.set(sourceId, readyAt);
      return [];
    }
    this.siteHosts.add(host);
    try {
      this.hostPace.wait(host, this.now() + interval);
      const outcomes = await this.loadEach(sourceId, [vacancy], failures);
      this.settlePace(sourceId, source, host, outcomes, failures);
      return outcomes;
    } finally {
      this.siteHosts.delete(host);
    }
  }

  /** Площадка со своей паузой и без списочного запроса: иначе за место приходил бы один текст. */
  private takesSeries(sourceId: string, source: DetailTextSource | undefined): boolean {
    return (
      this.fetchSeries !== undefined &&
      source?.intervalMs !== undefined &&
      !source.bulk &&
      !source.anySite &&
      this.paceOf(sourceId) !== undefined &&
      !this.opened.has(sourceId)
    );
  }

  private batchSize(source: DetailTextSource | undefined, inSeries: boolean): number {
    if (source?.bulk && this.bulkSize > 1) return Math.min(this.bulkSize, source.bulk.size);
    if (inSeries) return SERIES_CARDS;
    return source?.intervalMs === undefined ? this.perSource : 1;
  }

  private async nextBatch(
    sourceId: string,
    source: DetailTextSource | undefined,
    inSeries: boolean,
  ): Promise<readonly UnifiedVacancy[]> {
    const pending = this.bulkQueue.nextPending(sourceId);
    if (pending) return pending;
    const loaded = await this.pool.loadVacanciesWithoutFullText(
      sourceId,
      this.batchSize(source, inSeries),
      [
        ...this.attempts.exhausted(sourceId),
        ...this.bulkQueue.awaiting(sourceId),
        ...this.network.deferred(sourceId, this.now()),
      ],
    );
    if (loaded.length > 0) return loaded;
    // Новых карточек нет: черёд пропавших из списка — проверками хода или по одной.
    if (this.confirms(source)) return [];
    const confirm = this.bulkQueue.nextConfirm(sourceId);
    return confirm ? [confirm] : [];
  }

  private async loadEach(
    sourceId: string,
    batch: readonly UnifiedVacancy[],
    failures: FailureLog,
  ): Promise<Outcome[]> {
    const outcomes: Outcome[] = [];
    for (let index = 0; index < batch.length; index += 1) {
      if (index > 0) await this.sleep(this.delayMs);
      const outcome = await this.loadOne(sourceId, batch[index]!, failures);
      outcomes.push(outcome);
      if (outcome === 'offline' || outcome === 'throttled') break;
    }
    return outcomes;
  }

  /** Карточки по одной спрашивает и разбирает поток; здесь остаются исходы и одна короткая запись. */
  private async loadSeries(
    sourceId: string,
    source: DetailTextSource,
    batch: readonly UnifiedVacancy[],
    failures: FailureLog,
  ): Promise<Outcome[]> {
    const outcomes: Outcome[] = [];
    const found: { vacancy: UnifiedVacancy; text: string }[] = [];
    const textless: UnifiedVacancy[] = [];
    const asked: { vacancy: UnifiedVacancy; url: string }[] = [];
    for (const vacancy of batch) {
      const url = source.detailUrl(sourceId, vacancy);
      const known = url && this.textByUrl.get(url);
      if (!url) {
        outcomes.push(this.fail(failures, vacancy.id, sourceId, 'no_url', this.maxAttempts));
      } else if (known) found.push({ vacancy, text: known });
      else asked.push({ vacancy, url });
    }
    const answers = await this.askSeries(
      sourceId,
      source,
      asked.map(({ url }) => url),
    );
    for (const [index, answer] of answers.entries()) {
      const { vacancy, url } = asked[index]!;
      const settled = this.settleAnswer(sourceId, source, vacancy, url, answer, failures);
      if (typeof settled !== 'object') outcomes.push(settled);
      else if (settled.text) {
        this.textByUrl.remember(url, settled.text);
        found.push({ vacancy, text: settled.text });
      } else textless.push(vacancy);
    }
    outcomes.push(...this.storeChunk(sourceId, found, failures));
    outcomes.push(...this.noteTextless(sourceId, textless, failures));
    if (outcomes.includes('loaded')) this.noTextStreak.forget(sourceId);
    return outcomes;
  }

  private async askSeries(
    sourceId: string,
    { format, intervalMs = 0, intervalJitterMs = 0 }: DetailTextSource,
    urls: readonly string[],
  ): Promise<readonly SeriesAnswer[]> {
    if (urls.length === 0) return [];
    const series = { sourceId, urls, format, intervalMs, jitterMs: intervalJitterMs };
    // Поток упал: отказ сети на одну карточку, остальные ждут следующей серии.
    return this.fetchSeries!(series).catch((error: unknown) => [{ error }]);
  }

  /** Один запрос на пачку. Упавшая пачка даёт один отказ и делится; карточки попыток не теряют. */
  private async loadBulk(
    sourceId: string,
    source: DetailTextSource,
    batch: readonly UnifiedVacancy[],
    failures: FailureLog,
  ): Promise<Outcome[]> {
    const bulk = source.bulk!;
    const outcomes: Outcome[] = [];
    const cards: BulkCard[] = [];
    for (const vacancy of batch) {
      const key = bulk.key(vacancy);
      if (key) cards.push({ vacancy, ...key });
      else outcomes.push(this.fail(failures, vacancy.id, sourceId, 'no_url', this.maxAttempts));
    }
    const same = cards.filter((card) => card.base === cards[0]?.base);
    const other = cards.filter((card) => card.base !== cards[0]?.base);
    if (other.length > 0)
      this.bulkQueue.retry(
        sourceId,
        other.map((card) => card.vacancy),
      );
    if (same.length === 0) return outcomes;
    const vacancies = same.map((card) => card.vacancy);
    const answer = await askBulk(
      bulk,
      same,
      source.format,
      source.backoffOn403 === true,
      this.fetchDetail,
    );
    if (answer.kind === 'throttled') {
      if (answer.challenged) failures.add(sourceId, 'challenge');
      this.bulkQueue.retry(sourceId, vacancies);
      return [...outcomes, 'throttled'];
    }
    if (answer.kind === 'failed') {
      this.bulkQueue.split(sourceId, vacancies);
      failures.add(sourceId, answer.reason);
      return [...outcomes, NETWORK_REASONS.has(answer.reason) ? 'offline' : 'failed'];
    }
    // Ответ пачки тоже говорит, что сеть жива.
    this.network.answered(sourceId, same[0]!.vacancy.id);
    return [...outcomes, ...(await this.storeBulk(sourceId, same, answer, failures))];
  }

  private async storeBulk(
    sourceId: string,
    cards: readonly BulkCard[],
    answer: Extract<BulkAnswer, { kind: 'answer' }>,
    failures: FailureLog,
  ): Promise<Outcome[]> {
    const outcomes: Outcome[] = [];
    const found: { vacancy: UnifiedVacancy; text: string }[] = [];
    const rest: UnifiedVacancy[] = [];
    const textless: UnifiedVacancy[] = [];
    const startedAt = this.elapsed();
    for (let index = 0; index < cards.length; index += 1) {
      if (index > 0 && index % BULK_WRITE_CHUNK === 0) {
        outcomes.push(...this.storeChunk(sourceId, found.splice(0), failures));
        await this.sleep(BULK_WRITE_PAUSE_MS);
      }
      const { vacancy, id } = cards[index]!;
      const read = answer.texts.get(id);
      if (this.elapsed() - startedAt >= BULK_PARSE_MS) {
        rest.push(vacancy);
      } else if (read) {
        this.listed.add(sourceId);
        // Карточка в ответе есть — площадка жива, даже если описания работодатель не дал.
        this.evidence.opened(sourceId, vacancy.id, this.now());
        const text = read();
        if (text) found.push({ vacancy, text });
        else textless.push(vacancy);
      } else if (answer.truncated) {
        rest.push(vacancy);
      } else {
        // Нет в списке — ещё не «снята»: попытка засчитана, закроет только одиночный запрос.
        this.bulkQueue.awaitConfirm(sourceId, vacancy);
        if (this.confirms(detailTextSourceFor(sourceId))) failures.add(sourceId, 'not_listed');
        else outcomes.push(this.fail(failures, vacancy.id, sourceId, 'not_listed'));
      }
    }
    outcomes.push(...this.storeChunk(sourceId, found, failures));
    if (rest.length > 0) {
      this.bulkQueue.split(sourceId, rest);
      failures.add(sourceId, 'bad_body');
    }
    outcomes.push(...this.noteTextless(sourceId, textless, failures));
    if (outcomes.includes('loaded')) this.noTextStreak.forget(sourceId);
    return outcomes;
  }

  /**
   * Ответ есть, текста в нём нет: повтор через минуты ничего не даст. Отметка живёт в базе, и
   * перезапуск не возвращает эти карточки в голову очереди; не записалась — помнит процесс.
   */
  private noteTextless(
    sourceId: string,
    vacancies: readonly UnifiedVacancy[],
    failures: FailureLog,
    reason: FailureReason = 'no_text',
  ): Outcome[] {
    if (vacancies.length === 0) return [];
    this.noTextStreak.add(sourceId, vacancies.length);
    const { textAbsent } = this.pool;
    const kept = textAbsent !== undefined && this.write(failures, () => textAbsent(vacancies));
    return vacancies.map(({ id }): Outcome => {
      if (!kept) return this.fail(failures, id, sourceId, reason, this.maxAttempts);
      failures.add(sourceId, reason);
      return 'failed';
    });
  }

  private storeChunk(
    sourceId: string,
    found: readonly { vacancy: UnifiedVacancy; text: string }[],
    failures: FailureLog,
  ): Outcome[] {
    if (found.length === 0) return [];
    const merge = () =>
      this.pool.mergeSourceSlice(
        sourceId,
        found.map(({ vacancy, text }) => withWorkdayText(vacancy, text)),
      );
    if (!this.write(failures, merge)) {
      failures.add(sourceId, 'write_failed');
      return found.map((): Outcome => 'failed');
    }
    return found.map(({ vacancy }): Outcome => {
      this.write(failures, () => this.pool.textArrived?.(vacancy.id));
      this.attempts.forget(sourceId, vacancy.id);
      return 'loaded';
    });
  }

  private async loadOne(
    sourceId: string,
    vacancy: UnifiedVacancy,
    failures: FailureLog,
  ): Promise<Outcome> {
    const source = detailTextSourceFor(sourceId);
    const url = source?.detailUrl(sourceId, vacancy);
    if (!source || !url)
      return this.fail(failures, vacancy.id, sourceId, 'no_url', this.maxAttempts);
    const known = this.textByUrl.get(url);
    if (known !== undefined) return this.store(failures, sourceId, vacancy, known);
    const answer = await askCard({ sourceId, format: source.format }, url, this.fetchDetail);
    const settled = this.settleAnswer(sourceId, source, vacancy, url, answer, failures);
    if (typeof settled !== 'object') return settled;
    if (!settled.text) return this.noteTextless(sourceId, [vacancy], failures)[0]!;
    this.textByUrl.remember(url, settled.text);
    return this.store(failures, sourceId, vacancy, settled.text);
  }

  /** Исход отказа — сразу; текст (или пустая страница) возвращается вызвавшему: запись его. */
  private settleAnswer(
    sourceId: string,
    source: DetailTextSource,
    vacancy: UnifiedVacancy,
    url: string,
    answer: SeriesAnswer,
    failures: FailureLog,
  ): Outcome | { readonly text: string } {
    if ('error' in answer)
      return this.fail(failures, vacancy.id, sourceId, reasonForError(answer.error));
    const { response, text, gone } = answer;
    this.network.answered(sourceId, vacancy.id);
    if (asksToWait(response, source.backoffOn403 === true)) {
      if (response.challenged) failures.add(sourceId, 'challenge');
      return 'throttled';
    }
    if (source.anySite) {
      const refused = this.siteRefusal(url, response);
      if (refused) return this.noteTextless(sourceId, [vacancy], failures, refused)[0]!;
    }
    if (gone || response.status === 404 || response.status === 410)
      return this.expire(failures, vacancy.id, sourceId, response.status, url);
    if (response.status !== 200)
      return this.fail(failures, vacancy.id, sourceId, reasonForStatus(response.status));
    if (text) this.evidence.opened(sourceId, vacancy.id, this.now());
    return { text };
  }

  /**
   * Страница чужого сайта закрыта для нас или её нет: вакансия остаётся как была. Адрес там бывает
   * записан с ошибкой, поэтому снятой её называет только 410.
   */
  private siteRefusal(url: string, response: WorkdayDetailResponse): FailureReason | undefined {
    const { status, disallowed, crawlDelayMs } = response;
    const host = new URL(url).hostname;
    if (crawlDelayMs) this.hostPace.wait(host, this.now() + crawlDelayMs);
    if (disallowed) return 'robots';
    // Отказ касается всего сайта: остальные его страницы ждут, как после 429.
    if (status === 403) this.hostPace.refused(host, this.now(), DEFAULT_THROTTLE_PAUSE_MS, false);
    return status >= 400 && status < 500 && status !== 410 ? 'http_4xx' : undefined;
  }

  private expire(
    failures: FailureLog,
    id: string,
    sourceId: string,
    status: number,
    url: string,
  ): Outcome {
    if (!this.evidence.mayRetire(sourceId, id, this.now())) {
      return this.fail(failures, id, sourceId, reasonForStatus(status));
    }
    if (!this.write(failures, () => this.pool.markExpired([id], new Date().toISOString()))) {
      failures.add(sourceId, 'write_failed');
      return 'failed';
    }
    this.attempts.forget(sourceId, id);
    this.noTextStreak.forget(sourceId);
    logGoneEvidence('detail_text', { id, url, status });
    return 'gone';
  }

  private store(
    failures: FailureLog,
    sourceId: string,
    vacancy: UnifiedVacancy,
    text: string,
  ): Outcome {
    const outcome = this.storeChunk(sourceId, [{ vacancy, text }], failures)[0]!;
    if (outcome === 'loaded') this.noTextStreak.forget(sourceId);
    return outcome;
  }

  /**
   * Запись в пул. База занята дольше busy_timeout — не вина площадки: попытка не
   * считается, запись повторится на следующем такте.
   */
  private write(failures: FailureLog, operation: () => unknown): boolean {
    try {
      operation();
      return true;
    } catch (error: unknown) {
      failures.addWriteError(error);
      return false;
    }
  }

  private fail(
    failures: FailureLog,
    id: string,
    sourceId: string,
    reason: FailureReason,
    by = 1,
  ): Outcome {
    failures.add(sourceId, reason);
    // Сеть упала у нас, а не у карточки: попытки она не теряет, площадка ждёт обычный темп.
    if (NETWORK_REASONS.has(reason)) {
      // Уступает только первое место: в очереди на текст карточка остаётся.
      if (this.network.failed(sourceId, id, this.now())) this.settled = [...this.settled, id];
      return 'offline';
    }
    const spent = this.attempts.add(sourceId, id, by);
    if (spent || FINAL_REASONS.has(reason)) this.settled = [...this.settled, id];
    return 'failed';
  }
}
