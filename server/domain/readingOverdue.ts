/**
 * B622: основной канал компании (ярус 1) идёт в волну первым, прочие доски
 * (ярус 2) опрашиваются вдвое реже своего интервала, агрегаторы (ярус 3) —
 * в свой интервал, но после каналов компаний.
 */
export const TIER_INTERVAL_FACTOR: Readonly<Record<1 | 2 | 3, number>> = { 1: 1, 2: 2, 3: 1 };

export interface ReadingSchedule {
  readonly lastStatus?: 'healthy' | 'degraded' | 'error' | undefined;
  readonly lastSyncAt?: string | undefined;
  readonly refreshIntervalMinutes: number;
  readonly channelTier?: 1 | 2 | 3 | undefined;
}

/**
 * B909: «healthy» запрещено, если чтения не было дольше двух обычных промежутков (Indeed 19–30.12).
 * Только показ: сохранённый статус не меняется, по нему решают о снятии и не должны решать иначе.
 */
export function isReadingOverdue(source: ReadingSchedule, nowMs: number): boolean {
  if (source.lastStatus !== 'healthy' || !source.lastSyncAt) return false;
  const usualMs =
    source.refreshIntervalMinutes * TIER_INTERVAL_FACTOR[source.channelTier ?? 3] * 60_000;
  return nowMs - Date.parse(source.lastSyncAt) > 2 * usualMs;
}
