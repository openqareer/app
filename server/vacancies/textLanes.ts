import type { BoardPace } from './detailTextSources';

/** Досок с открытой человеком карточкой за такт, сверх счёта семейства. */
const PRIORITY_BOARDS_PER_TICK = 8;

/**
 * B886: доска со списочным запросом приносит за одно место до 50 текстов, одиночная карточка один,
 * поэтому таким площадкам мест больше.
 */
const BULK_WEIGHT = 3;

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
  readonly nowMs: number;
  /** Доски с карточкой, которую открыл человек. */
  readonly priority: ReadonlySet<string>;
  /** Доски, чей запрос ещё идёт. */
  readonly inFlight: ReadonlySet<string>;
  readonly maxInFlight: number;
  readonly paceOf: (sourceId: string) => BoardPace | undefined;
  readonly hostOf: (sourceId: string, pace: BoardPace) => string;
  readonly hostDueAt: ReadonlyMap<string, number>;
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
  const busy = new Map<string, number>();
  for (const sourceId of rules.inFlight) {
    const id = rules.paceOf(sourceId)?.id;
    if (id) busy.set(id, (busy.get(id) ?? 0) + 1);
  }
  return [...byFamily].map(([id, list]) => ({
    id,
    weight: rules.isBulk(list[0]!) ? BULK_WEIGHT : 1,
    limit: rules.perTick(rules.paceOf(list[0]!)!),
    boards: list.sort((a, b) => rules.rankOf(a) - rules.rankOf(b)),
    next: 0,
    taken: 0,
    busy: busy.get(id) ?? 0,
  }));
}

const load = (lane: Lane): number => (lane.busy + lane.taken) / lane.weight;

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
    if (hosts.has(host) || (rules.hostDueAt.get(host) ?? 0) > rules.nowMs) return false;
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
  while (running + chosen.size < rules.maxInFlight) {
    const free = lanes.filter((lane) => lane.taken < lane.limit && lane.next < lane.boards.length);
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
