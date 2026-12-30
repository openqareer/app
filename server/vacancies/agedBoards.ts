import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { SourceHealth, SourceObservations } from './sourceHealthVerdict';
import { pacedAdmission } from './pacedPlatforms';
import { sourceKind } from './poolLiveness';
import { companyLanePerHost, laneOrderMs } from './syncWave';

/**
 * B911: правило «все вакансии старше 180 дней — не читаем» держало 47,5 тыс. досок. Возраст закрытия
 * не доказывает: 24.12 из 1 095 наших вакансий на них открыты 1 058. Доски возвращаются порцией сверх
 * обычной очереди, а после первого свежего чтения идут как все.
 */
export const AGED_BOARDS_PER_TICK = 10;
/** Меньше свободного места — новые карточки с этих досок не принимаются. */
export const AGED_BOARD_MIN_FREE_MB = 14 * 1024;
/**
 * Где в списке больше нашего на это число, новые ждут места (копия 27.12, повторы Oracle): чтение
 * только подтверждает и снимает наши. Недельная перепроверка такие доски не берёт.
 */
const EXPECTED_NEW_LIMIT = 50;
const MANY_NEW = 200;
/** B891: с этих досок вакансии сняты по ошибке; они идут первыми и служат живой проверкой. */
const FIRST_IN_LINE: ReadonlySet<string> = new Set(
  [
    'arena-financial-tech',
    'avisol',
    'bluebirdconsulting',
    'bookingexperts',
    'borchers-und-kollegen-managementberatung',
    'deepslate',
    'goodwe',
    'kline',
    'lsg',
    'nbrx',
    'previsesystems',
    'sternenergy',
  ].map((slug) => `ats-personio-${slug}`),
);
/** Приостановленную доску порция не перечитывает чаще этого срока. */
const REREAD_MS = 7 * 24 * 60 * 60 * 1000;

export interface AgedBoardOptions {
  readonly perTick: number;
  readonly roomForNew?: () => boolean;
}

export interface AgedTally {
  readonly left: number;
  readonly read: number;
  readonly removed: number;
  readonly added: number;
  /** Новые, не принятые из-за места; доска остаётся в очереди. */
  readonly noRoom: number;
}

/**
 * Тут вакансию прячут из списка, а отклик по ссылке остаётся открытым (24.12: Teamtailor 10 из 15
 * пропавших, Factorial 1 из 1). Возвращаются после проверки карточки перед снятием.
 */
const HIDES_OPEN_POSTINGS = /^(?:ats|src-fh)-(?:teamtailor|factorial)-/;

/** Столько досок за шаг проверяется на «можно начать» и темп площадки. */
const SCAN_STEP = 200;

interface PickArgs<T> {
  readonly aged: readonly T[];
  readonly seen: (id: string) => SourceObservations | undefined;
  readonly lastSyncMs: (board: T) => number;
  readonly canStart: (board: T) => boolean;
  readonly taken: readonly T[];
  readonly hostOf: (board: T) => string;
  readonly nowMs: number;
}

interface Board {
  readonly id: string;
  readonly targetUrl: string;
  readonly itemsActiveTotal: number;
}

/** Вернувшуюся доску читают не чаще этого: иначе 68 тыс. таких растянули бы круг с 3,5 до ~4,6 дня. */
export const AGED_BOARD_INTERVAL_MINUTES = 7 * 24 * 60;

export function isAgedBoard(
  sourceId: string,
  health: SourceHealth,
  seen: SourceObservations | undefined,
): boolean {
  const census = seen?.census;
  return (
    // Только доски ATS. У агрегатора `src-indeed` короткая выдача при 129 тыс. наших, а у сайтов
    // компаний (24.12) «лишние» карточки открываются: чтение их списка неполно.
    sourceKind(sourceId).kind === 'ats' &&
    !HIDES_OPEN_POSTINGS.test(sourceId) &&
    health.liveness.pausedBecause === 'no_fresh_vacancies' &&
    Boolean(census && census.total > 0 && census.fresherThan180Days === 0) &&
    (seen?.consecutiveNotFound ?? 0) < 3
  );
}

export class AgedBoardPortion {
  /** Взятая доска → принимать ли с неё новые. */
  private readonly picked = new Map<string, boolean>();
  private tally = { left: 0, read: 0, removed: 0, added: 0, noRoom: 0 };

  constructor(private readonly options: AgedBoardOptions = { perTick: 0 }) {}

  get on(): boolean {
    return this.options.perTick > 0;
  }

  /** Порция такта: самые давние и с нашими вакансиями первыми, свой узел не чаще обычного. */
  pick<T extends Board>(args: PickArgs<T>): T[] {
    if (!this.on) return [];
    const { seen, lastSyncMs, nowMs } = args;
    this.tally.left = args.aged.length;
    // Досок десятки тысяч: ключ порядка считается по разу, а дальше смотрим, пока порция не набрана.
    const ready = args.aged
      .map((board) => {
        const last = lastSyncMs(board);
        const order = FIRST_IN_LINE.has(board.id)
          ? 0
          : laneOrderMs(last, board.itemsActiveTotal, nowMs);
        return { board, last, order };
      })
      .filter(({ last }) => nowMs - last >= REREAD_MS)
      .sort((left, right) => left.order - right.order)
      .map(({ board }) => board);
    const chosen = takeWithinHosts(ready, args, this.options.perTick);
    for (const board of chosen) this.picked.set(board.id, takesNew(board, seen(board.id)));
    return chosen;
  }

  /** Что из улова доски порции писать: без места — только уже известные. */
  admit(
    sourceId: string,
    fetched: UnifiedVacancy[],
    knownIds: () => ReadonlySet<string>,
  ): { kept: UnifiedVacancy[]; known: ReadonlySet<string>; mark?: 'done' | 'deferred' } {
    const mayAdd = this.picked.get(sourceId);
    if (!this.picked.delete(sourceId)) return { kept: fetched, known: new Set() };
    const known = knownIds();
    const fresh = fetched.filter(({ id }) => !known.has(id)).length;
    const room = mayAdd === true && (this.options.roomForNew?.() ?? true);
    this.tally.read += 1;
    this.tally.added += room ? fresh : 0;
    this.tally.noRoom += room ? 0 : fresh;
    if (room && fresh > MANY_NEW) {
      console.info(JSON.stringify({ event: 'aged_board_many_new', sourceId, fresh }));
    }
    if (room || fresh === 0) return { kept: fetched, known, mark: 'done' };
    return { kept: fetched.filter(({ id }) => known.has(id)), known, mark: 'deferred' };
  }

  countRemoved(count: number): void {
    this.tally.removed += count;
  }

  /** Счётчики с прошлого такта; остаток — на момент выбора. */
  flush(): AgedTally {
    const { left } = this.tally;
    const tally = this.tally;
    this.tally = { left, read: 0, removed: 0, added: 0, noRoom: 0 };
    return tally;
  }
}

/** Первые по порядку, кого можно начать: свой узел не чаще обычного вместе с уже взятыми. */
function takeWithinHosts<T extends Board>(
  ready: readonly T[],
  { taken, hostOf, canStart }: PickArgs<T>,
  limit: number,
): T[] {
  const perHost = new Map<string, number>();
  const take = (board: T): boolean => {
    const host = hostOf(board);
    const used = perHost.get(host) ?? 0;
    perHost.set(host, used + 1);
    return used < companyLanePerHost(host);
  };
  taken.forEach(take);
  const chosen: T[] = [];
  for (let from = 0; from < ready.length && chosen.length < limit; from += SCAN_STEP) {
    const startable = ready.slice(from, from + SCAN_STEP).filter(canStart);
    const admit = pacedAdmission<Board>([...taken, ...chosen], (item) => item.targetUrl);
    for (const board of startable.filter(admit)) {
      if (chosen.length >= limit) break;
      if (take(board)) chosen.push(board);
    }
  }
  return chosen;
}

function takesNew(board: Board, seen: SourceObservations | undefined): boolean {
  if (seen?.agedBoard === 'deferred') return true;
  const expectedNew = (seen?.census?.total ?? 0) - board.itemsActiveTotal;
  return expectedNew <= EXPECTED_NEW_LIMIT;
}
