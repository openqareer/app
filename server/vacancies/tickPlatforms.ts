/**
 * B911: что случилось в такте с каждой площадкой — для одной строки журнала. Только счётчики и
 * время: без адресов и номеров источников.
 */
export interface TickPlatform {
  readonly timedOut: number;
  readonly deferred: number;
  /** Секунд от начала такта до конца последнего чтения, уложившегося в потолок. */
  readonly lastEndS?: number;
}

export interface TickReading {
  readonly provider: string;
  readonly timedOut: boolean;
  readonly endMs: number;
}

const EMPTY: TickPlatform = { timedOut: 0, deferred: 0 };

export function tickPlatforms(
  readings: readonly TickReading[],
  deferred: readonly string[],
): Readonly<Record<string, TickPlatform>> {
  const platforms = new Map<string, TickPlatform>();
  const of = (provider: string): TickPlatform => platforms.get(provider) ?? EMPTY;
  for (const { provider, timedOut, endMs } of readings) {
    const before = of(provider);
    platforms.set(
      provider,
      timedOut
        ? { ...before, timedOut: before.timedOut + 1 }
        : { ...before, lastEndS: Math.max(before.lastEndS ?? 0, Math.round(endMs / 1000)) },
    );
  }
  for (const provider of deferred) {
    const before = of(provider);
    platforms.set(provider, { ...before, deferred: before.deferred + 1 });
  }
  return Object.fromEntries(platforms);
}

/** Копит концы чтений одного такта. */
export function collectTickReadings(providerOf: (sourceId: string) => string, startedAt: number) {
  let readings: readonly TickReading[] = [];
  return {
    async timed<T extends { readonly sourceId: string; readonly status: string }>(
      run: Promise<T>,
    ): Promise<T> {
      const outcome = await run;
      readings = [
        ...readings,
        {
          provider: providerOf(outcome.sourceId),
          timedOut: outcome.status === 'lane_timeout',
          endMs: Date.now() - startedAt,
        },
      ];
      return outcome;
    },
    platforms: (deferred: readonly { readonly id: string }[]) =>
      tickPlatforms(
        readings,
        deferred.map(({ id }) => providerOf(id)),
      ),
  };
}
