/**
 * B901: список площадок с очередью на текст — около 31 тыс. из миллиона строк, холодное чтение
 * на проде до 4,6 с. Читается раз в `NEEDING_TTL_MS` в своём потоке и цикл событий не держит.
 * За три минуты список меняется на единицы, а площадку с новыми записями добавляет `add`.
 */
export const NEEDING_TTL_MS = 5 * 60_000;
export const NEEDING_RETRY_MS = 60_000;

export type ReadNeeding = () => ReadonlySet<string> | Promise<ReadonlySet<string>>;

function warnReadFailed(error: unknown): void {
  console.warn(JSON.stringify({ msg: 'text-need-read-failed', error: String(error) }));
}

export class NeedingSources {
  private list: Set<string> | undefined;
  private readAt = 0;
  private retryAt = 0;
  private reading: Promise<void> | undefined;
  /** Разбуженные во время чтения: его снимок мог их не застать. */
  private readonly addedWhileReading = new Set<string>();

  constructor(
    private readonly read: ReadNeeding,
    private readonly now: () => number,
    private readonly onError: (error: unknown) => void = warnReadFailed,
  ) {}

  /**
   * `undefined` — списка ещё нет: это не «очередь пуста» и не «спрашивать всех». Ждёт только тот
   * такт, что начал первое чтение, остальные пропускаются, а не встают следом и не берут разом одни
   * площадки. Перечитывание идёт в фоне: такт берёт прежний список. Упавшее повторяется не чаще
   * `NEEDING_RETRY_MS`.
   */
  async current(): Promise<ReadonlySet<string> | undefined> {
    const at = this.now();
    const stale = !this.list || at - this.readAt >= NEEDING_TTL_MS;
    if (!stale || this.reading || at < this.retryAt) return this.list;
    this.reading = this.refresh(at).finally(() => (this.reading = undefined));
    if (!this.list) await this.reading;
    return this.list;
  }

  add(sourceId: string): void {
    this.list?.add(sourceId);
    if (this.reading) this.addedWhileReading.add(sourceId);
  }

  private async refresh(startedAt: number): Promise<void> {
    this.addedWhileReading.clear();
    try {
      // Отдельный оборот: `reading` уже стоит, когда чтение начинается.
      const rows = await Promise.resolve().then(this.read);
      this.list = new Set([...rows, ...this.addedWhileReading]);
      this.readAt = startedAt;
    } catch (error) {
      this.retryAt = startedAt + NEEDING_RETRY_MS;
      this.onError(error);
    }
  }
}

/** `undefined` — хранилище не знает, у каких площадок есть очередь: такт обходит все. */
export function needingSourcesOf(
  pool: { sourcesNeedingText?: ReadNeeding },
  now: () => number,
): NeedingSources | undefined {
  return pool.sourcesNeedingText
    ? new NeedingSources(() => pool.sourcesNeedingText!(), now)
    : undefined;
}
