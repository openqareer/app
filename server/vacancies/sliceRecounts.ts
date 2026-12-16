import type { VacancySourceConfig } from '../domain/unifiedVacancy';

export interface SliceCount {
  readonly total: number;
  readonly active: number;
}

/**
 * B761 16.12: счётчик среза нездоровой площадки на старте обслуживания держал цикл 10–15 с.
 * Счёт идёт в потоке чтения, по одной площадке за раз. Пока ответа нет, площадка помечена
 * `countsPending`: сохранённое число заведомо старое (03.11: 41 271 у пустого среза).
 */
export class SliceRecounts {
  private readonly counted = new Map<string, SliceCount & { readonly lastSyncAt?: string }>();
  private readonly queue = new Map<string, string | undefined>();
  private running = false;

  constructor(
    private readonly count: (sourceId: string) => Promise<SliceCount>,
    private readonly find: (sourceId: string) => VacancySourceConfig | undefined,
  ) {}

  /** Ставит площадку в очередь; прошлый счёт того же чтения виден, пока идёт новый. */
  request(source: VacancySourceConfig): void {
    const known = this.counted.get(source.id);
    if (known && known.lastSyncAt === source.lastSyncAt) apply(source, known);
    else source.countsPending = true;
    this.queue.set(source.id, source.lastSyncAt);
    if (!this.running) void this.drain();
  }

  private async drain(): Promise<void> {
    this.running = true;
    // Первый подсчёт не должен начаться внутри конструктора движка.
    await Promise.resolve();
    for (const [sourceId, lastSyncAt] of this.queue) {
      this.queue.delete(sourceId);
      await this.recount(sourceId, lastSyncAt);
    }
    this.running = false;
  }

  private async recount(sourceId: string, lastSyncAt: string | undefined): Promise<void> {
    try {
      const slice = await this.count(sourceId);
      this.counted.set(sourceId, { ...slice, lastSyncAt });
      const source = this.find(sourceId);
      if (!source) return;
      // Площадку успели прочитать заново: её числа свежее этого подсчёта.
      if (source.lastSyncAt === lastSyncAt) apply(source, slice);
      delete source.countsPending;
    } catch (error: unknown) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      console.warn('source-slice-recount-failed', { sourceId, errorName });
    }
  }
}

function apply(source: VacancySourceConfig, slice: SliceCount): void {
  source.itemsFoundTotal = slice.total;
  source.itemsActiveTotal = slice.active;
  delete source.countsPending;
}
