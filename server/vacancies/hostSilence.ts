/**
 * B911: сайт, который не открывается, тратил по несколько попыток на каждую из сотни своих карточек
 * и забирал места у живых (прод 30.12: 448 неудач из 457). Пауза ставится на хост.
 */
const SILENCE_WAIT_MS = [60 * 60_000, 6 * 60 * 60_000, 24 * 60 * 60_000] as const;
/** Столько разных карточек без единого ответа — молчит сайт, а не страница. */
const SILENT_CARDS = 3;
/** Молчат больше хостов, чем мест в работе, — это сеть у нас: не считается ничего. */
const OUTAGE_HOSTS = 8;

interface SilentHost {
  /** Карточка → площадка: по площадке их пропускают при выборе следующей. */
  readonly cards: ReadonlyMap<string, string>;
  readonly pauses: number;
  readonly untilMs: number;
}

/** Память процесса: после перезапуска счёт с начала. */
export class HostSilence {
  private readonly hosts = new Map<string, SilentHost>();
  /** Хосты с отказом после последнего ответа кого угодно. */
  private readonly sinceAnswer = new Set<string>();

  /** `onPause` — кому сказать, до какого времени хост не спрашивать. */
  constructor(private readonly onPause: (host: string, untilMs: number) => void = () => {}) {}

  /** Хост ответил чем угодно. */
  answered(host: string): void {
    this.sinceAnswer.clear();
    this.hosts.delete(host);
  }

  /** Отказ сети. Возвращает, сколько хосту ждать; 0 — паузы нет. */
  failed(host: string, sourceId: string, cardId: string, nowMs: number): number {
    this.sinceAnswer.add(host);
    if (this.sinceAnswer.size > OUTAGE_HOSTS) {
      for (const silent of this.sinceAnswer) this.forgetUnpaused(silent);
      return 0;
    }
    const prior = this.hosts.get(host);
    const pauses = prior?.pauses ?? 0;
    const cards = new Map(prior?.cards).set(cardId, sourceId);
    // После паузы хватает одной пробы, чтобы отложить на следующий срок.
    if (pauses === 0 && cards.size < SILENT_CARDS) {
      this.hosts.set(host, { cards, pauses, untilMs: 0 });
      return 0;
    }
    const wait = SILENCE_WAIT_MS[Math.min(pauses, SILENCE_WAIT_MS.length - 1)]!;
    this.hosts.set(host, { cards, pauses: pauses + 1, untilMs: nowMs + wait });
    this.onPause(host, nowMs + wait);
    return wait;
  }

  /** Карточки, уже не дождавшиеся хоста: следующей берётся другая. */
  tried(sourceId: string): string[] {
    return [...this.hosts.values()].flatMap(({ cards }) =>
      [...cards].filter(([, source]) => source === sourceId).map(([id]) => id),
    );
  }

  /** Сколько хостов сейчас на паузе. */
  paused(nowMs: number): number {
    return [...this.hosts.values()].filter(({ untilMs }) => untilMs > nowMs).length;
  }

  private forgetUnpaused(host: string): void {
    if (this.hosts.get(host)?.pauses === 0) this.hosts.delete(host);
  }
}

/** Очередь без уже пробовавших; если кроме них никого, берутся и они. */
export async function loadUntried<T>(
  load: (excludeIds: readonly string[]) => readonly T[] | Promise<readonly T[]>,
  held: readonly string[],
  tried: readonly string[],
): Promise<readonly T[]> {
  const fresh = await load([...held, ...tried]);
  return fresh.length > 0 || tried.length === 0 ? fresh : load(held);
}

/** Упал наш поток чтения (`WorkerExited` и подобные): хост тут ни при чём. */
export function isOurFailure(error: unknown): boolean {
  return error instanceof Error && error.name.startsWith('Worker');
}
