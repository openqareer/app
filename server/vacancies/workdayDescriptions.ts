import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { siteTextKnown } from './companySitePage';
import { extractSkillsFromText } from '../connectors/telegramChannelParser';
import { askBulk, BulkQueue, type BulkAnswer, type BulkCard } from './bulkText';
import {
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
import { WORKDAY_SOURCE_PREFIX } from './workdayBoardSources';
import {
  FailureLog,
  NETWORK_REASONS,
  reasonForError,
  reasonForStatus,
  type FailureReason,
  type FailureReport,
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

const DESCRIPTION_SNIPPET_CHARS = 500;
const DEFAULT_PER_SOURCE = 2;
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_DELAY_MS = 1_500;
/** B891: тексты списка пишутся порциями с паузой: 50 одной транзакцией дают стоянку. */
const BULK_WRITE_CHUNK = 10;
const BULK_WRITE_PAUSE_MS = 250;
/** B891: предел разбора одного списка; что не успело, спрашивается снова без попытки. */
const BULK_PARSE_MS = 5_000;

export { fetchWorkdayDetail, type WorkdayDetailFetch, type WorkdayDetailResponse };

/** Ровно то, что шагу нужно от хранилища пула. */
export interface WorkdayDescriptionPool {
  loadVacanciesWithoutFullText(
    sourceId: string,
    limit: number,
    excludeIds: readonly string[],
  ): UnifiedVacancy[] | Promise<UnifiedVacancy[]>;
  mergeSourceSlice(sourceId: string, vacancies: readonly UnifiedVacancy[]): unknown;
  markExpired(vacancyIds: readonly string[], atIso: string): number;
  /** B891: площадки с карточкой, которую открыл человек; её читают всегда. Один запрос на такт. */
  sourcesWithPriority?(): readonly string[];
  /** B886: площадки, у которых есть записи в очереди на текст; без метода обходятся все подряд. */
  sourcesNeedingText?(): ReadonlySet<string>;
  /** B891: ворота дозаполнения для журнала; без них журнал молчит о причине простоя. */
  textFillGateState?(): {
    open: boolean;
    wal: boolean;
    room: boolean;
    walMb: number;
    moving?: boolean;
  };
  /** B891: текст записан; скрытая «без текста» карточка возвращается в каталог. */
  textArrived?(vacancyId: string): void;
  /** B886: страница ответила без текста; спрашивать её снова до нового чтения списка незачем. */
  textAbsent?(vacancyId: string): void;
}

export interface FamilyCounts {
  readonly requested: number;
  readonly loaded: number;
  readonly gone: number;
  readonly failed: number;
  readonly throttled: number;
}

/** Состояние ворот массового прохода: почему он стоит (флаг, WAL, место). */
export interface TextFillGate {
  /** Цикл событий процесса не стоял долго: иначе запросы дозаполнения обрываются по таймауту. */
  readonly calm: boolean;
  readonly flag: boolean;
  readonly wal: boolean;
  readonly room: boolean;
  readonly walMb: number;
  /** B878: идёт перенос строк базы, массовое заполнение ждёт. */
  readonly moving?: boolean;
}

export interface WorkdayDescriptionReport extends Partial<FailureReport> {
  /** B891: то же по семействам источников (`ats-oracle`, `ats-workday`…). */
  readonly byFamily?: Readonly<Record<string, FamilyCounts>>;
  readonly gate?: TextFillGate;
  /** Ворота сменили состояние с прошлого такта: такт попадает в журнал и без работы. */
  readonly gateChanged?: boolean;
  readonly requested: number;
  readonly loaded: number;
  readonly gone: number;
  readonly failed: number;
  /** Ответы 429: источник поставлен на паузу, запись не считается неудачной. */
  readonly throttled: number;
}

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

/**
 * Список отдаёт запись снова без текста: дочитанный текст остаётся. Без
 * дочитанного текста описание пустое — прежняя склейка «название — город»
 * описанием не была.
 */
export function mergeWorkdaySnapshot(
  existing: UnifiedVacancy,
  incoming: UnifiedVacancy,
): UnifiedVacancy {
  if (incoming.fullDescription?.trim() || !existing.fullDescription?.trim()) return incoming;
  return {
    ...incoming,
    description: existing.description,
    fullDescription: existing.fullDescription,
    requiredSkills: incoming.requiredSkills.length
      ? incoming.requiredSkills
      : [...existing.requiredSkills],
  };
}

function snippetOf(fullText: string): string {
  const flat = fullText.replace(/\s+/g, ' ').trim();
  if (flat.length <= DESCRIPTION_SNIPPET_CHARS) return flat;
  const cut = flat.slice(0, DESCRIPTION_SNIPPET_CHARS - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function withWorkdayText(vacancy: UnifiedVacancy, fullText: string): UnifiedVacancy {
  return {
    ...vacancy,
    description: snippetOf(fullText),
    fullDescription: fullText,
    requiredSkills: vacancy.requiredSkills.length
      ? vacancy.requiredSkills
      : extractSkillsFromText(fullText),
  };
}

interface SourceAt {
  readonly sourceId: string;
  readonly position: number;
}

/** `offline` — отказ сети: считается неудачей такта, но не карточки, и обрывает порцию площадки. */
type Outcome = 'loaded' | 'gone' | 'failed' | 'throttled' | 'offline';

/** Тексты досок-близнецов (один хост, два сайта) держатся в памяти недолго: хватает на соседний такт. */
const TEXT_BY_URL_MAX = 500;

/** Хост доски семейства: общий для площадки или из id: `ats-oracle-<хост>/<сайт>` → `<хост>`. */
function hostKey(sourceId: string, pace: BoardPace): string {
  return pace.host ?? `${pace.id}|${sourceId.slice(pace.id.length + 1).split('/')[0]}`;
}

/** Досок с открытой человеком карточкой за такт, сверх счёта семейства. */
const PRIORITY_BOARDS_PER_TICK = 8;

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
/** B891: столько ответов без текста подряд — и площадка ждёт часы: у неё текста нет, спрашивать незачем. */
const NO_TEXT_STREAK = 5;
const NO_TEXT_PAUSE_MS = 6 * 60 * 60_000;
/** Стоянка цикла от этого порога обрывает запросы по таймауту: массовый такт пропускается. */
const LOOP_STALL_SKIP_MS = 3_000;

const isClientError = (status: number): boolean => status >= 400 && status < 500 && status !== 429;

function familyOf(sourceId: string): string {
  return detailTextSourceFor(sourceId)?.family?.id ?? sourceId.split('-').slice(0, 2).join('-');
}

function countByFamily(
  sources: readonly string[],
  outcomes: readonly (readonly Outcome[])[],
): Readonly<Record<string, FamilyCounts>> {
  const total: Record<string, FamilyCounts> = {};
  outcomes.forEach((list, index) => {
    const family = familyOf(sources[index] ?? '');
    const now = total[family] ?? { requested: 0, loaded: 0, gone: 0, failed: 0, throttled: 0 };
    total[family] = {
      requested: now.requested + list.length,
      loaded: now.loaded + list.filter((o) => o === 'loaded').length,
      gone: now.gone + list.filter((o) => o === 'gone').length,
      failed: now.failed + list.filter((o) => o === 'failed' || o === 'offline').length,
      throttled: now.throttled + list.filter((o) => o === 'throttled').length,
    };
  });
  return total;
}

export class WorkdayDescriptionBackfill {
  private readonly pool: WorkdayDescriptionPool;
  private readonly sourceIds: () => readonly string[];
  private readonly fetchDetail: WorkdayDetailFetch;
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
  private readonly loopStallMs: () => number;
  private readonly maxInFlight: number;
  /** B886: запросы идут в потоке — общий темп действует и для `threadPace`. */
  private readonly threaded: boolean;
  /** B891: текст карточки по адресу: одна карточка — один запрос, даже если она лежит на двух досках. */
  private readonly textByUrl = new Map<string, string>();
  /** B891: когда хост семейства можно спрашивать снова. */
  private readonly hostDueAt = new Map<string, number>();
  /** B886: хосты сайтов компаний, чья страница читается сейчас. */
  private readonly siteHosts = new Set<string>();
  /** Когда источник снова можно спрашивать (темп и пауза после 429). */
  private readonly nextDueAt = new Map<string, number>();
  /** Площадки, где дочитывать было нечего. */
  private readonly idle = new Set<string>();
  /**
   * Неудачи по id внутри площадки: после `maxAttempts` запись не запрашивается до перезапуска.
   * B886: выборка читает строк на число исключений больше, поэтому чужие неудачи в неё не идут.
   */
  private readonly attempts = new Map<string, Map<string, number>>();
  /** B891: площадки, чей запрос ещё идёт: следующий такт берёт остальные, медленные его не держат. */
  private readonly inFlight = new Set<string>();
  /** B891: половины упавших пачек и номера на одиночную проверку. */
  private readonly bulkQueue = new BulkQueue();
  /** B891: ответы без текста подряд по площадке. */
  private readonly noTextStreak = new Map<string, number>();
  /** С какого места списка площадок продолжается обход без известной работы. */
  private probeCursor = 0;

  constructor(options: {
    pool: WorkdayDescriptionPool;
    sourceIds: () => readonly string[];
    fetchDetail?: WorkdayDetailFetch;
    sleep?: (ms: number) => Promise<void>;
    perSource?: number;
    maxAttempts?: number;
    delayMs?: number;
    now?: () => number;
    random?: () => number;
    /** Часы бюджета обхода, мс. */
    elapsed?: () => number;
    defaultIntervalMs?: number;
    /** B891: есть ли на диске место под дозаполнение; без места такт никого не спрашивает. */
    hasRoom?: () => boolean;
    /** B891: массовое дозаполнение семейств досок включено (флаг); без него — только открытые карточки. */
    massFill?: () => boolean;
    /** B891: сколько досок семейства за такт; без него — число из читалки (`family.perTick`). */
    familyPerTick?: number;
    /** B891: сколько номеров в списочном запросе; без числа — по одной карточке на запрос. */
    bulkSize?: number;
    /** B891: самая долгая стоянка цикла событий за последние секунды (уже снятое значение монитора). */
    loopStallMs?: () => number;
    /**
     * B886: сколько досок семейств может быть в работе сразу — от запроса до записи. Пока основной
     * процесс стоит, готовые ответы копятся в пределах этого числа, новых запросов нет.
     */
    maxInFlight?: number;
  }) {
    this.pool = options.pool;
    this.sourceIds = options.sourceIds;
    this.fetchDetail = options.fetchDetail ?? fetchWorkdayDetail;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.perSource = options.perSource ?? DEFAULT_PER_SOURCE;
    this.maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    this.delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
    this.now = options.now ?? Date.now;
    this.random = options.random ?? Math.random;
    this.elapsed = options.elapsed ?? (() => performance.now());
    this.defaultIntervalMs = options.defaultIntervalMs ?? 0;
    this.hasRoom = options.hasRoom ?? (() => true);
    this.massFill = options.massFill ?? (() => true);
    this.familyPerTick = options.familyPerTick;
    this.bulkSize = options.bulkSize ?? 0;
    this.loopStallMs = options.loopStallMs ?? (() => 0);
    this.maxInFlight = options.maxInFlight ?? Number.POSITIVE_INFINITY;
    this.threaded = options.maxInFlight !== undefined;
  }

  /**
   * Один тик. Ждёт только то, что сам начал: площадки прошлых тиков, ещё не ответившие, в него
   * не входят, поэтому медленное семейство не задерживает остальные.
   */
  async step(): Promise<WorkdayDescriptionReport> {
    const startedAt = this.now();
    const failures = new FailureLog();
    const { working, probes } = this.dueSources(startedAt);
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
          .finally(() => this.inFlight.delete(sourceId)),
      );
    }
    const outcomes = await Promise.all(started);
    const flat = outcomes.flat();
    return {
      byFamily: countByFamily(sourceOf, outcomes),
      ...failures.report(familyOf),
      ...this.gateReport(),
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
  private dueSources(nowMs: number): { working: SourceAt[]; probes: SourceAt[] } {
    const room = this.hasRoom();
    const mass = this.massFill() && this.loopCalm();
    const priority = new Set(this.pool.sourcesWithPriority?.() ?? []);
    const needing = this.pool.sourcesNeedingText?.();
    const eligible = this.sourceIds()
      .map((sourceId, position) => ({ sourceId, position }))
      .filter(({ sourceId }) => isDetailTextSource(sourceId) && !this.inFlight.has(sourceId))
      .filter(({ sourceId }) => (this.nextDueAt.get(sourceId) ?? 0) <= nowMs)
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
    const due = this.withinFamilyPace(eligible, nowMs, priority);
    // Доска семейства, выбранная счётом `perTick`, — работа, а не проба: бюджет проб на неё не действует.
    const isProbe = ({ sourceId }: SourceAt) =>
      this.paceOf(sourceId) === undefined &&
      (this.idle.has(sourceId) || !this.nextDueAt.has(sourceId));
    const probes = due.filter(isProbe);
    return {
      working: due.filter((source) => !isProbe(source)),
      // Продолжение с места остановки: разбуженные в начале списка не отодвигают хвост.
      probes: [
        ...probes.filter(({ position }) => position >= this.probeCursor),
        ...probes.filter(({ position }) => position < this.probeCursor),
      ],
    };
  }

  /**
   * B891: семейство делит такт (не больше `perTick` досок), одна доска хоста за такт, хост
   * выдерживает паузу; те, кого дольше не спрашивали, идут первыми. Открытые карточки счёт не расходуют.
   */
  private withinFamilyPace(
    eligible: SourceAt[],
    nowMs: number,
    priority: ReadonlySet<string>,
  ): SourceAt[] {
    const chosen = new Set<string>();
    const taken = new Map<string, number>();
    // Хост, чей запрос ещё идёт, в этот тик не берётся.
    const hosts = new Set<string>();
    for (const sourceId of this.inFlight) {
      const kind = this.paceOf(sourceId);
      if (kind) hosts.add(hostKey(sourceId, kind));
    }
    const busy = hosts.size;
    let urgent = 0;
    const family = (item: SourceAt) => this.paceOf(item.sourceId);
    const ordered = eligible
      .filter((item) => family(item) !== undefined)
      .sort(
        (a, b) =>
          Number(priority.has(b.sourceId)) - Number(priority.has(a.sourceId)) ||
          this.dueRank(a.sourceId) - this.dueRank(b.sourceId),
      );
    for (const item of ordered) {
      const kind = family(item)!;
      const host = hostKey(item.sourceId, kind);
      if (hosts.has(host) || (this.hostDueAt.get(host) ?? 0) > nowMs) continue;
      if (priority.has(item.sourceId)) {
        // Открытая человеком карточка обходит флаг и счёт семейства, но не паузу хоста и не предел.
        if (urgent >= PRIORITY_BOARDS_PER_TICK) continue;
        urgent += 1;
        hosts.add(host);
        chosen.add(item.sourceId);
        continue;
      }
      if (busy + chosen.size >= this.maxInFlight) continue;
      const count = taken.get(kind.id) ?? 0;
      if (count >= (this.familyPerTick ?? kind.perTick)) continue;
      hosts.add(host);
      taken.set(kind.id, count + 1);
      chosen.add(item.sourceId);
    }
    return eligible.filter((item) => family(item) === undefined || chosen.has(item.sourceId));
  }

  /**
   * Спрошенные доски идут по сроку (давно подошедший — первым), ни разу не спрошенные — после них.
   * B886: в потоке берутся только доски с работой, и неспрошенная идёт первой: иначе одна доска
   * держала бы общий хост, пока не кончится.
   */
  private dueRank(sourceId: string): number {
    return this.nextDueAt.get(sourceId) ?? (this.threaded ? -1 : Number.MAX_SAFE_INTEGER);
  }

  private idlePauseMs(): number {
    return Math.round(IDLE_PAUSE_MS * (1 + IDLE_PAUSE_JITTER * (2 * this.random() - 1)));
  }

  /** Принято новое чтение: пустая площадка смотрится на ближайшем такте. Паузу 429 не снимает. */
  wake(sourceId: string): void {
    if (this.idle.delete(sourceId)) this.nextDueAt.delete(sourceId);
  }

  private exhaustedIds(sourceId: string): string[] {
    return [...(this.attempts.get(sourceId) ?? [])]
      .filter(([, count]) => count >= this.maxAttempts)
      .map(([id]) => id);
  }

  private async stepSource(sourceId: string, failures: FailureLog): Promise<Outcome[]> {
    const source = detailTextSourceFor(sourceId);
    const paced = source?.intervalMs !== undefined;
    const interval = paced
      ? source.intervalMs! + Math.round(this.random() * (source.intervalJitterMs ?? 0))
      : this.defaultIntervalMs;
    this.nextDueAt.set(sourceId, this.now() + interval);
    const pace = this.paceOf(sourceId);
    if (pace) this.hostDueAt.set(hostKey(sourceId, pace), this.now() + interval);
    const batch = await this.nextBatch(sourceId, source, paced);
    if (batch.length === 0) {
      this.idle.add(sourceId);
      this.nextDueAt.set(sourceId, this.now() + this.idlePauseMs());
      return [];
    }
    this.idle.delete(sourceId);
    if (source?.anySite) return this.stepSite(sourceId, batch, interval, failures);
    const outcomes =
      source?.bulk && batch.length > 1
        ? await this.loadBulk(sourceId, source, batch, failures)
        : await this.loadEach(sourceId, batch, failures);
    this.settlePace(sourceId, source, outcomes);
    return outcomes;
  }

  /** Паузы после ответа: просьба остановиться и площадка, у которой текста нет. */
  private settlePace(
    sourceId: string,
    source: DetailTextSource | undefined,
    outcomes: readonly Outcome[],
  ): void {
    const pace = this.paceOf(sourceId);
    if (outcomes.includes('throttled')) {
      const pause = source?.throttlePauseMs ?? DEFAULT_THROTTLE_PAUSE_MS;
      this.nextDueAt.set(sourceId, this.now() + pause);
      // Просьба остановиться — от хоста: остальные его доски тоже ждут.
      if (pace) this.hostDueAt.set(hostKey(sourceId, pace), this.now() + pause);
    }
    // Площадка молчит о тексте: пауза на часы; после неё одна проба.
    if ((this.noTextStreak.get(sourceId) ?? 0) >= NO_TEXT_STREAK) {
      this.nextDueAt.set(sourceId, this.now() + NO_TEXT_PAUSE_MS);
      this.noTextStreak.set(sourceId, NO_TEXT_STREAK - 1);
    }
  }

  /**
   * B886: карточки разных сайтов компаний бывают на одном хосте. Страница читается, только если
   * хост свободен и выдержал паузу; иначе сайт ждёт его срока.
   */
  private async stepSite(
    sourceId: string,
    batch: readonly UnifiedVacancy[],
    interval: number,
    failures: FailureLog,
  ): Promise<Outcome[]> {
    const source = detailTextSourceFor(sourceId);
    const vacancy = batch[0]!;
    // Открытая человеком карточка приходит и с готовым описанием из ленты: страница ей не нужна.
    if (siteTextKnown(vacancy)) {
      this.write(failures, () => this.pool.textAbsent?.(vacancy.id));
      return [];
    }
    const url = source?.detailUrl(sourceId, vacancy);
    const host = url ? new URL(url).hostname : undefined;
    if (!host) return this.loadEach(sourceId, batch, failures);
    const dueAt = this.hostDueAt.get(host) ?? 0;
    if (this.siteHosts.has(host) || dueAt > this.now()) {
      this.nextDueAt.set(sourceId, Math.max(dueAt, this.now() + interval));
      return [];
    }
    this.siteHosts.add(host);
    try {
      this.holdSite(sourceId, host, interval);
      const outcomes = await this.loadEach(sourceId, batch, failures);
      this.settlePace(sourceId, source, outcomes);
      if (outcomes.includes('throttled')) this.holdSite(sourceId, host, DEFAULT_THROTTLE_PAUSE_MS);
      return outcomes;
    } finally {
      this.siteHosts.delete(host);
    }
  }

  /** Следующий запрос к сайту и его хосту — не раньше этого срока. */
  private holdSite(sourceId: string, host: string, forMs: number): void {
    const until = this.now() + forMs;
    this.hostDueAt.set(host, Math.max(until, this.hostDueAt.get(host) ?? 0));
    this.nextDueAt.set(sourceId, Math.max(until, this.nextDueAt.get(sourceId) ?? 0));
  }

  private async nextBatch(
    sourceId: string,
    source: DetailTextSource | undefined,
    paced: boolean,
  ): Promise<readonly UnifiedVacancy[]> {
    const pending = this.bulkQueue.nextPending(sourceId);
    if (pending) return pending;
    const loaded = await this.pool.loadVacanciesWithoutFullText(
      sourceId,
      source?.bulk && this.bulkSize > 1
        ? Math.min(this.bulkSize, source.bulk.size)
        : paced
          ? 1
          : this.perSource,
      [...this.exhaustedIds(sourceId), ...this.bulkQueue.awaiting(sourceId)],
    );
    if (loaded.length > 0) return loaded;
    // Новых карточек нет: черёд пропавших из списка, по одной.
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
      this.bulkQueue.retry(sourceId, vacancies);
      return [...outcomes, 'throttled'];
    }
    if (answer.kind === 'failed') {
      this.bulkQueue.split(sourceId, vacancies);
      failures.add(sourceId, answer.reason);
      return [...outcomes, NETWORK_REASONS.has(answer.reason) ? 'offline' : 'failed'];
    }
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
    let textless = 0;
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
        const text = read();
        if (text) found.push({ vacancy, text });
        else {
          textless += 1;
          outcomes.push(this.fail(failures, vacancy.id, sourceId, 'no_text', this.maxAttempts));
        }
      } else if (answer.truncated) {
        rest.push(vacancy);
      } else {
        // Нет в списке — ещё не «снята»: попытка засчитана, закроет только одиночный запрос.
        this.bulkQueue.awaitConfirm(sourceId, vacancy);
        outcomes.push(this.fail(failures, vacancy.id, sourceId, 'not_listed'));
      }
    }
    outcomes.push(...this.storeChunk(sourceId, found, failures));
    if (rest.length > 0) {
      this.bulkQueue.split(sourceId, rest);
      failures.add(sourceId, 'bad_body');
    }
    if (outcomes.includes('loaded')) this.noTextStreak.delete(sourceId);
    else if (textless > 0) {
      this.noTextStreak.set(sourceId, (this.noTextStreak.get(sourceId) ?? 0) + textless);
    }
    return outcomes;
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
      this.attempts.get(sourceId)?.delete(vacancy.id);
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
    if (!source || !url) {
      if (source?.anySite) this.write(failures, () => this.pool.textAbsent?.(vacancy.id));
      return this.fail(failures, vacancy.id, sourceId, 'no_url', this.maxAttempts);
    }
    const known = this.textByUrl.get(url);
    if (known !== undefined) return this.store(failures, sourceId, vacancy, known);
    let response: WorkdayDetailResponse;
    try {
      response = await this.fetchDetail(url, source.format);
    } catch (error: unknown) {
      return this.fail(failures, vacancy.id, sourceId, reasonForError(error));
    }
    if (response.crawlDelayMs)
      this.holdSite(sourceId, new URL(url).hostname, response.crawlDelayMs);
    if (response.status === 429 || (response.status === 403 && source.backoffOn403)) {
      return 'throttled';
    }
    // Адрес на чужом сайте бывает записан с ошибкой: там снятой вакансию называет только 410.
    if (response.status === 410 || (response.status === 404 && !source.anySite))
      return this.expire(failures, vacancy.id, sourceId);
    if (source.anySite && (response.disallowed || isClientError(response.status))) {
      // Отказ касается всего сайта: остальные его страницы ждут, как после 429.
      if (response.status === 403)
        this.holdSite(sourceId, new URL(url).hostname, DEFAULT_THROTTLE_PAUSE_MS);
      return this.dropAsked(failures, vacancy.id, sourceId, response.disallowed);
    }
    const fullText = response.status === 200 ? source.readText(response.payload) : '';
    if (!fullText && response.status === 200 && source.isGone?.(response.payload)) {
      return this.expire(failures, vacancy.id, sourceId);
    }
    if (!fullText && response.status === 200) {
      // Ответ есть, текста в нём нет: повтор через минуты ничего не даст.
      this.noTextStreak.set(sourceId, (this.noTextStreak.get(sourceId) ?? 0) + 1);
      if (source.anySite) this.write(failures, () => this.pool.textAbsent?.(vacancy.id));
      return this.fail(failures, vacancy.id, sourceId, 'no_text', this.maxAttempts);
    }
    if (!fullText) {
      return this.fail(failures, vacancy.id, sourceId, reasonForStatus(response.status));
    }
    this.remember(url, fullText);
    return this.store(failures, sourceId, vacancy, fullText);
  }

  /** Страница закрыта для нас или её нет: из очереди уходит, вакансия остаётся как была. */
  private dropAsked(
    failures: FailureLog,
    id: string,
    sourceId: string,
    disallowed: boolean | undefined,
  ): Outcome {
    this.write(failures, () => this.pool.textAbsent?.(id));
    const reason = disallowed ? 'robots' : 'http_4xx';
    return this.fail(failures, id, sourceId, reason, this.maxAttempts);
  }

  private expire(failures: FailureLog, id: string, sourceId: string): Outcome {
    if (!this.write(failures, () => this.pool.markExpired([id], new Date().toISOString()))) {
      failures.add(sourceId, 'write_failed');
      return 'failed';
    }
    this.attempts.get(sourceId)?.delete(id);
    this.noTextStreak.delete(sourceId);
    return 'gone';
  }

  private store(
    failures: FailureLog,
    sourceId: string,
    vacancy: UnifiedVacancy,
    fullText: string,
  ): Outcome {
    const merge = () => this.pool.mergeSourceSlice(sourceId, [withWorkdayText(vacancy, fullText)]);
    if (!this.write(failures, merge)) {
      failures.add(sourceId, 'write_failed');
      return 'failed';
    }
    this.write(failures, () => this.pool.textArrived?.(vacancy.id));
    this.attempts.get(sourceId)?.delete(vacancy.id);
    this.noTextStreak.delete(sourceId);
    return 'loaded';
  }

  private remember(url: string, text: string): void {
    this.textByUrl.set(url, text);
    if (this.textByUrl.size > TEXT_BY_URL_MAX) {
      this.textByUrl.delete(this.textByUrl.keys().next().value as string);
    }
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
    if (NETWORK_REASONS.has(reason)) return 'offline';
    const tried = this.attempts.get(sourceId) ?? new Map<string, number>();
    this.attempts.set(sourceId, tried.set(id, (tried.get(id) ?? 0) + by));
    return 'failed';
  }
}
