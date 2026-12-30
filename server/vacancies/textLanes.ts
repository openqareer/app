import type { BoardPace } from './detailTextSources';
import type { HostChallengePauses, PausedHosts } from './hostChallengePause';

/** Досок с открытой человеком карточкой за такт, сверх счёта семейства. */
const PRIORITY_BOARDS_PER_TICK = 8;

/**
 * B886: доска со списочным запросом приносит за одно место до 50 текстов, одиночная карточка один,
 * поэтому таким площадкам мест больше. B911: тот же вес у сайтов компаний: у каждого свой хост, а
 * очередь самая медленная.
 */
const BULK_WEIGHT = 3;

/** Одна площадка занимает не больше стольких долей мест: остальное ждёт тех, у кого появится работа. */
const FAMILY_SHARE = 0.75;

const PAUSE_MAX_MS = 6 * 60 * 60_000;
/** Дальше отказы не копятся, иначе после долгой череды пауза не вернулась бы к обычной. */
const REFUSALS_MAX = 6;

/** Когда хост площадки можно спросить снова: обычный темп и пауза после отказа. */
export class HostPace {
  private readonly dueAt = new Map<string, number>();
  private readonly refusals = new Map<string, number>();
  private challenged: PausedHosts;

  /** `pauses` — паузы после проверки Cloudflare из базы: перезапуск их не отменяет. */
  constructor(private readonly pauses?: HostChallengePauses) {
    this.challenged = pauses?.load() ?? {};
    for (const [host, untilMs] of Object.entries(this.challenged)) this.wait(host, untilMs);
  }

  readyAt(host: string): number {
    return this.dueAt.get(host) ?? 0;
  }

  isWaiting(host: string, nowMs: number): boolean {
    return this.readyAt(host) > nowMs;
  }

  /** Более долгую паузу короткая не отменяет. */
  wait(host: string, untilMs: number): void {
    this.dueAt.set(host, Math.max(untilMs, this.readyAt(host)));
  }

  /**
   * Просьба остановиться: пауза удваивается с каждым отказом. Проверку Cloudflare «вы не бот» не
   * обходим и хост сразу не трогаем шесть часов. Возвращает длину паузы.
   */
  refused(host: string, nowMs: number, baseMs: number, challenged: boolean): number {
    const count = Math.min(REFUSALS_MAX, (this.refusals.get(host) ?? 0) + 1);
    this.refusals.set(host, count);
    const pause = challenged ? PAUSE_MAX_MS : Math.min(PAUSE_MAX_MS, baseMs * 2 ** (count - 1));
    this.wait(host, nowMs + pause);
    if (challenged) this.keepChallenge(host, nowMs, nowMs + pause);
    return pause;
  }

  private keepChallenge(host: string, nowMs: number, untilMs: number): void {
    const waiting = Object.entries(this.challenged).filter(([, until]) => until > nowMs);
    this.challenged = { ...Object.fromEntries(waiting), [host]: untilMs };
    this.pauses?.save(this.challenged);
  }

  /** Удачный ответ снимает один отказ. */
  answered(host: string): void {
    const count = (this.refusals.get(host) ?? 0) - 1;
    if (count > 0) this.refusals.set(host, count);
    else this.refusals.delete(host);
  }
}

/** Места в работе для журнала: сколько занято до такта и кому достались свободные. */
export interface LaneReport {
  readonly max: number;
  readonly busy: Readonly<Record<string, number>>;
  readonly given: Readonly<Record<string, number>>;
  /** B911: сколько мест занято карточками, открытыми человеком или из подборки. */
  readonly priority?: number;
}

export function countLanes(
  sources: Iterable<string>,
  paceOf: (sourceId: string) => BoardPace | undefined,
): Record<string, number> {
  const total: Record<string, number> = {};
  for (const sourceId of sources) {
    const id = paceOf(sourceId)?.id;
    if (id) total[id] = (total[id] ?? 0) + 1;
  }
  return total;
}

export function laneReport(
  max: number,
  inFlight: ReadonlySet<string>,
  chosen: ReadonlySet<string>,
  priority: ReadonlySet<string>,
  paceOf: (sourceId: string) => BoardPace | undefined,
): LaneReport {
  return {
    max,
    busy: countLanes(inFlight, paceOf),
    given: countLanes(chosen, paceOf),
    priority: [...inFlight, ...chosen].filter((id) => priority.has(id)).length,
  };
}

/**
 * Хост доски семейства: узел площадки по адресу доски (`wd1` у Workday), общий хост площадки или
 * хост из id: `ats-oracle-<хост>/<сайт>` → `<хост>`.
 */
export function hostKey(sourceId: string, pace: BoardPace, boardUrl?: string): string {
  const node = boardUrl === undefined ? undefined : pace.nodeOf?.(boardUrl);
  if (node) return `${pace.id}|${node}`;
  return pace.host ?? `${pace.id}|${sourceId.slice(pace.id.length + 1).split('/')[0]}`;
}

export interface LaneRules {
  /** Доски с карточкой, которую открыл человек. */
  readonly priority: ReadonlySet<string>;
  /** Доски, чей запрос ещё идёт. */
  readonly inFlight: ReadonlySet<string>;
  readonly maxInFlight: number;
  readonly paceOf: (sourceId: string) => BoardPace | undefined;
  readonly hostOf: (sourceId: string, pace: BoardPace) => string;
  readonly isWaiting: (host: string) => boolean;
  /** Меньше — раньше: те, кого дольше не спрашивали, идут первыми. */
  readonly rankOf: (sourceId: string) => number;
  readonly perTick: (pace: BoardPace) => number;
  readonly isBulk: (sourceId: string) => boolean;
  /** Когда площадка последний раз получила место. */
  readonly servedAt: ReadonlyMap<string, number>;
}

interface Lane {
  readonly id: string;
  readonly weight: number;
  readonly limit: number;
  readonly boards: readonly string[];
  next: number;
  taken: number;
  busy: number;
}

function lanesOf(boards: readonly string[], rules: LaneRules): Lane[] {
  const byFamily = new Map<string, string[]>();
  for (const sourceId of boards) {
    const id = rules.paceOf(sourceId)!.id;
    const list = byFamily.get(id);
    if (list) list.push(sourceId);
    else byFamily.set(id, [sourceId]);
  }
  const busy = countLanes(rules.inFlight, rules.paceOf);
  return [...byFamily].map(([id, list]) => ({
    id,
    weight: rules.isBulk(list[0]!) ? BULK_WEIGHT : 1,
    limit: rules.perTick(rules.paceOf(list[0]!)!),
    boards: list.sort((a, b) => rules.rankOf(a) - rules.rankOf(b)),
    next: 0,
    taken: 0,
    busy: busy[id] ?? 0,
  }));
}

/** Нагрузка вместе с местом, которое сейчас выдаётся: так большой вес берёт свои три, а не одно. */
const load = (lane: Lane): number => (lane.busy + lane.taken + 1) / lane.weight;

/**
 * B891: семейство делит такт (не больше `perTick` досок), у хоста один запрос за раз и пауза.
 * B886: место получает площадка, у которой в работе меньше всего с учётом веса, при равенстве та, что
 * дольше ждала. Раньше места шли по порядку досок: 22.12 тысячи неспрошенных досок BambooHR заняли все
 * восемь, и Oracle не спрашивался. Открытые человеком карточки счёт семейства не расходуют.
 */
export function pickLanes(eligible: readonly string[], rules: LaneRules): ReadonlySet<string> {
  const chosen = new Set<string>();
  // Хост, чей запрос ещё идёт, в этот такт не берётся.
  const hosts = new Set<string>();
  let running = 0;
  for (const sourceId of rules.inFlight) {
    const pace = rules.paceOf(sourceId);
    if (!pace) continue;
    running += 1;
    hosts.add(rules.hostOf(sourceId, pace));
  }
  const take = (sourceId: string): boolean => {
    const host = rules.hostOf(sourceId, rules.paceOf(sourceId)!);
    if (hosts.has(host) || rules.isWaiting(host)) return false;
    hosts.add(host);
    chosen.add(sourceId);
    return true;
  };

  const opened = eligible
    .filter((sourceId) => rules.priority.has(sourceId))
    .sort((a, b) => rules.rankOf(a) - rules.rankOf(b));
  for (const sourceId of opened) {
    // Обходит флаг, счёт семейства и предел, но не паузу хоста.
    if (chosen.size >= PRIORITY_BOARDS_PER_TICK) break;
    take(sourceId);
  }

  const lanes = lanesOf(
    eligible.filter((sourceId) => !rules.priority.has(sourceId)),
    rules,
  );
  const share = Math.ceil(rules.maxInFlight * FAMILY_SHARE);
  while (running + chosen.size < rules.maxInFlight) {
    const free = lanes.filter(
      (lane) =>
        lane.taken < lane.limit && lane.busy + lane.taken < share && lane.next < lane.boards.length,
    );
    if (free.length === 0) break;
    const lane = free.reduce((best, other) => (goesBefore(other, best, rules) ? other : best));
    while (lane.next < lane.boards.length) {
      if (!take(lane.boards[lane.next++]!)) continue;
      lane.taken += 1;
      break;
    }
  }
  return chosen;
}

function goesBefore(a: Lane, b: Lane, { servedAt }: LaneRules): boolean {
  if (load(a) !== load(b)) return load(a) < load(b);
  if (a.weight !== b.weight) return a.weight > b.weight;
  return (servedAt.get(a.id) ?? 0) < (servedAt.get(b.id) ?? 0);
}
