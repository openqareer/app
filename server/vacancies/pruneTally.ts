/** Почему уборка сняла строку: для журнала `pool-pruned`, само снятие от этого не зависит. */
export type PruneReason = 'not_seen' | 'unknown_source' | 'source_state' | 'orphan_rows';

export type PruneReasons = Readonly<Record<PruneReason, number>>;

const TOP_PLATFORMS = 20;

/** `ats-<площадка>-<доска>` сворачивается до площадки; остальные источники называются целиком. */
export function platformOfSource(sourceId: string): string {
  return /^ats-[^-]+/.exec(sourceId)?.[0] ?? sourceId;
}

export function topPlatforms(counts: ReadonlyMap<string, number>): Record<string, number> {
  const sorted = [...counts].sort(([, left], [, right]) => right - left);
  const rest = sorted.slice(TOP_PLATFORMS).reduce((sum, [, count]) => sum + count, 0);
  return {
    ...Object.fromEntries(sorted.slice(0, TOP_PLATFORMS)),
    ...(rest > 0 ? { other: rest } : {}),
  };
}

export interface PruneTally {
  /** Поиск вакансий называет источник каждой строки: по нему считается площадка. */
  remember(rows: ReadonlyArray<{ key: string | number; source?: string }>): (string | number)[];
  add(reason: PruneReason, changes: number, key: string | number): void;
  summary(): { readonly reasons: PruneReasons; readonly platforms: Record<string, number> };
}

export function createPruneTally(): PruneTally {
  const reasons: Record<PruneReason, number> = {
    not_seen: 0,
    unknown_source: 0,
    source_state: 0,
    orphan_rows: 0,
  };
  const platforms = new Map<string, number>();
  const sources = new Map<string | number, string>();
  return {
    remember(rows) {
      for (const row of rows) if (row.source) sources.set(row.key, row.source);
      return rows.map((row) => row.key);
    },
    add(reason, changes, key) {
      reasons[reason] += changes;
      // Ключи строк-сирот — свои rowid: с вакансиями их не путать.
      const sourceId = reason === 'orphan_rows' ? undefined : sources.get(key);
      if (!sourceId || changes === 0) return;
      const platform = platformOfSource(sourceId);
      platforms.set(platform, (platforms.get(platform) ?? 0) + changes);
    },
    summary: () => ({ reasons: { ...reasons }, platforms: topPlatforms(platforms) }),
  };
}
