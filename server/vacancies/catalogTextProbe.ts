import type { CatalogEntryRow } from './vacancyCatalogProjection';
import type { TextProbe } from './catalogEmployerMix';

/** Выше открытой человеком карточки (−1) и ниже подборок; своя полоса первых страниц. */
export const FIRST_PAGE_TEXT_RANK = 0;
const REREQUEST_MS = 10 * 60_000;
const POOL_ID_FROM = 'cluster-'.length;

interface ProbeEngine {
  catalogClustersWithoutText(clusterIds: readonly string[]): ReadonlySet<string>;
  requestHhTextPriority?(ids: readonly string[], baseRank?: number): void;
}

/**
 * B891: проба «нет текста» для первых страниц списка. Заодно ставит такие карточки в голову очереди
 * текста: вне общей очереди, не чаще раза в десять минут на карточку. Сбой записи страницу не ломает.
 */
export function createCatalogTextProbe(
  engine: ProbeEngine,
  now: () => number = Date.now,
  onError: (error: unknown) => void = () => undefined,
): TextProbe {
  const asked = new Map<string, number>();
  return (entries: readonly CatalogEntryRow[]) => {
    const missing = engine.catalogClustersWithoutText(entries.map((entry) => entry.clusterId));
    const at = now();
    const fresh = [...missing].filter((id) => at - (asked.get(id) ?? -Infinity) >= REREQUEST_MS);
    if (fresh.length > 0 && engine.requestHhTextPriority) {
      try {
        engine.requestHhTextPriority(
          fresh.map((id) => id.slice(id.startsWith('cluster-') ? POOL_ID_FROM : 0)),
          FIRST_PAGE_TEXT_RANK,
        );
        fresh.forEach((id) => asked.set(id, at));
      } catch (error: unknown) {
        onError(error);
      }
    }
    return missing;
  };
}
