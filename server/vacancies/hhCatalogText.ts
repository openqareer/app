import type { HhTextRateWindow } from './hhTextRate';
import { HhTextReserve, type ReservedRow } from './hhTextReserve';
import type { VacancyDescriptionLoadResult } from './multiSourceVacancyEngine';

/**
 * Фоновое дочитывание текста hh.ru для публичного каталога (B535).
 *
 * Кабинет дочитывает карточку hh по запросу кандидата, а каталог показывал
 * только заголовок, работодателя и место. Этот шаг воркера обслуживания идёт
 * тем же загрузчиком и транспортом (`HhVacancyDescriptionLoader`, не чаще
 * одного чтения в секунду): сначала карточки каталога, свежие первыми, потом
 * остальной пул. Снятая работодателем вакансия уходит в архив загрузчиком
 * движка.
 *
 * Неудача одной записи не держит очередь (прод 21.10: одна скрытая вакансия,
 * отвечавшая 403, остановила догон на 41 тик): попытка отмечается временем и
 * счётчиком, запись повторяется позже с растущим отступом, обход идёт дальше.
 * Тик обрывается только на признаке блокировки площадки — отказ 403/429/451
 * или пауза загрузчика после такого отказа.
 */

const DEFAULT_PER_TICK = 10;
/** 03.11: порция тика на проде — 20 карточек (~20 с при старте раз в секунду). */
export const HH_TEXT_PER_TICK = 20;
/** 03.11: в полёте до трёх карточек; старты разнесены загрузчиком (не чаще раза в секунду). */
export const HH_TEXT_CONCURRENCY = 3;
/** Такт воркера (`hhCatalogTextMs`): порция при адаптивном темпе считается на этот период. */
export const HH_TEXT_TICK_MS = 3_000;
/** Первый повтор неудачной записи через час, дальше вдвое дольше, не реже суток. */
export const HH_TEXT_RETRY_BASE_MS = 60 * 60 * 1_000;
const HH_TEXT_RETRY_MAX_MS = 24 * 60 * 60 * 1_000;
/** После стольких неудач запись не запрашивается до перезапуска воркера. */
const HH_TEXT_MAX_ATTEMPTS = 5;

export interface HhCatalogTextEngine {
  /** Площадка включена, право подтверждено и загрузчик подключён. */
  hhTextReady(): boolean;
  loadHhTextCandidates(
    cursor: string | undefined,
    limit: number,
  ): { ids: string[]; cursor?: string };
  /** Позиция обхода с прошлого запуска воркера и её запись (02.11). */
  loadSavedCursor?(): string | undefined;
  saveCursor?(cursor: string | undefined): void;
  /** Строки ролей кандидатов (04.11): своя позиция, раньше общего обхода на каждом такте. */
  loadRoleCandidates?(limit: number): { ids: string[]; position: string };
  saveRolePosition?(position: string): void;
  /** Голова очереди подборок кандидатов (01.11): идёт раньше каталога. */
  peekPriority?(limit: number): string[];
  dropPriority?(ids: readonly string[]): void;
  loadVacancyDescription(
    id: string,
  ): Promise<
    Pick<
      VacancyDescriptionLoadResult,
      'status' | 'unavailable' | 'blocked' | 'restricted' | 'reason'
    >
  >;
}

export interface HhCatalogTextReport {
  readonly requested: number;
  readonly loaded: number;
  /** Работодатель снял вакансию — запись ушла в архив. */
  readonly retired: number;
  readonly failed: number;
  /** B929: неудачные карточки такта и причина каждой. */
  readonly failures?: readonly { readonly id: string; readonly reason: string }[];
  /** Работодатель скрыл текст: строка ушла из очередей (02.11). */
  readonly hidden?: number;
  /** Тик оборван признаком блокировки площадки. */
  readonly blocked?: boolean;
  /** 03.11: закрытое окно адаптивного темпа — воркер пишет его строкой `hh-text-rate`. */
  readonly rateWindow?: HhTextRateWindow;
}

export interface HhTextAttempts {
  readonly count: number;
  readonly lastAt: number;
  readonly nextAt: number;
}

/** B929: больше в одну строку журнала не кладём. */
const MAX_LOGGED_FAILURES = 20;

const EMPTY: HhCatalogTextReport = { requested: 0, loaded: 0, retired: 0, failed: 0 };

export class HhCatalogTextBackfill {
  private readonly engine: HhCatalogTextEngine;
  private readonly perTickOf: () => number;
  private readonly concurrencyOf: () => number;
  private readonly now: () => number;
  private readonly attempts = new Map<string, HhTextAttempts>();
  private readonly reserve: HhTextReserve;
  private running = false;

  constructor(options: {
    engine: HhCatalogTextEngine;
    /** Число или функция: при адаптивном темпе порция растёт вместе с ним. */
    perTick?: number | (() => number);
    /** 03.11: карточек в полёте (старты всё равно разнесены загрузчиком). */
    concurrency?: number | (() => number);
    now?: () => number;
    /** B901: `false` — цикл занят, страницу обхода в этот такт не читать. */
    refillAllowed?: () => boolean;
  }) {
    const concurrency = options.concurrency ?? 1;
    this.concurrencyOf = () =>
      Math.max(1, Math.floor(typeof concurrency === 'function' ? concurrency() : concurrency));
    this.engine = options.engine;
    const perTick = options.perTick ?? DEFAULT_PER_TICK;
    this.perTickOf = () => (typeof perTick === 'function' ? perTick() : perTick);
    this.now = options.now ?? Date.now;
    this.reserve = new HhTextReserve(options.engine, options.refillAllowed);
  }

  /** Отметка неудачных попыток записи: время, счётчик, когда повторить. */
  attemptsOf(id: string): HhTextAttempts | undefined {
    return this.attempts.get(id);
  }

  /** Один тик; если прошлый ещё идёт, новый не начинается. */
  async step(): Promise<HhCatalogTextReport> {
    if (this.running || !this.engine.hhTextReady()) return EMPTY;
    this.running = true;
    try {
      return await this.loadPage();
    } finally {
      this.running = false;
    }
  }

  private waiting(id: string): boolean {
    const attempts = this.attempts.get(id);
    if (!attempts) return false;
    return attempts.count >= HH_TEXT_MAX_ATTEMPTS || attempts.nextAt > this.now();
  }

  private markFailed(id: string): void {
    const previous = this.attempts.get(id);
    const count = (previous?.count ?? 0) + 1;
    const delay = Math.min(HH_TEXT_RETRY_BASE_MS * 2 ** (count - 1), HH_TEXT_RETRY_MAX_MS);
    const lastAt = this.now();
    this.attempts.set(id, { count, lastAt, nextAt: lastAt + delay });
  }

  /** Порция такта: подборки, затем роли, остальное из запаса общего обхода. */
  private async loadPage(): Promise<HhCatalogTextReport> {
    const perTick = this.perTickOf();
    const skip = (id: string): boolean => this.waiting(id);
    // 01.11: подборки кандидатов раньше каталога — процент ждёт именно их текст.
    const priority = (this.engine.peekPriority?.(perTick * 4) ?? [])
      .filter((id) => !skip(id))
      .slice(0, perTick);
    const role =
      priority.length < perTick
        ? this.engine.loadRoleCandidates?.(perTick - priority.length)
        : undefined;
    const roleIds = (role?.ids ?? []).filter((id) => !skip(id) && !priority.includes(id));
    const free = perTick - priority.length - roleIds.length;
    const filled = free > 0 && this.reserve.size === 0 && this.reserve.refill();
    // Карточка из головы очереди стоит и в общем обходе: второе место в такте она не занимает.
    const taken = new Set([...priority, ...roleIds]);
    const reserved = this.reserve.take(Math.max(0, free), (id) => skip(id) || taken.has(id));
    const { report, untried } = await this.loadIds(
      [...priority, ...roleIds, ...reserved.map((row) => row.id)],
      new Set(priority),
    );
    if (!report.blocked) {
      if (role) this.engine.saveRolePosition?.(role.position);
    }
    this.keep(reserved, untried);
    // Дочитываем запас вперёд: следующий такт берёт готовое.
    if (!filled && !report.blocked) this.reserve.refill();
    this.reserve.persist();
    return report;
  }

  private keep(reserved: readonly ReservedRow[], untried: ReadonlySet<string>): void {
    this.reserve.putBack(reserved.filter((row) => untried.has(row.id)));
  }

  private async loadIds(
    ids: readonly string[],
    priority: ReadonlySet<string>,
  ): Promise<{ report: HhCatalogTextReport; untried: ReadonlySet<string> }> {
    const tally = { requested: 0, loaded: 0, retired: 0, failed: 0 };
    let hidden = 0;
    let failures: readonly { id: string; reason: string }[] = [];
    let stop = false;
    let blocked = false;
    let next = 0;
    const untried = new Set(ids);
    const worker = async (): Promise<void> => {
      while (!stop && next < ids.length) {
        const id = ids[next++]!;
        if (this.waiting(id)) continue;
        const result = await this.engine.loadVacancyDescription(id);
        // Пауза загрузчика: запроса не было, запись не виновата — повторить её.
        if (result.blocked === 'backoff') {
          stop = true;
          blocked = true;
          continue;
        }
        untried.delete(id);
        tally.requested += 1;
        if (result.status === 'failed') {
          tally.failed += 1;
          failures = [...failures, { id, reason: result.reason ?? 'unknown' }];
          this.markFailed(id);
          // Неудачная строка подборки уходит в общий обход с отступом и не держит голову очереди.
          if (priority.has(id)) this.engine.dropPriority?.([id]);
          if (result.blocked === 'refused') {
            stop = true;
            blocked = true;
          }
          continue;
        }
        this.attempts.delete(id);
        if (priority.has(id)) this.engine.dropPriority?.([id]);
        if (result.status === 'loaded') tally.loaded += 1;
        else if (result.restricted) hidden += 1;
        else if (result.unavailable) tally.retired += 1;
      }
    };
    await Promise.all(Array.from({ length: Math.min(this.concurrencyOf(), ids.length) }, worker));
    const report: HhCatalogTextReport = {
      ...tally,
      ...(failures.length > 0 ? { failures: failures.slice(0, MAX_LOGGED_FAILURES) } : {}),
      ...(hidden > 0 ? { hidden } : {}),
      ...(blocked ? { blocked: true } : {}),
    };
    return { report, untried };
  }
}
