import type { TextProbe } from './catalogEmployerMix';

interface ProbeEngine {
  catalogClustersWithoutText(clusterIds: readonly string[]): ReadonlySet<string>;
}

/**
 * B891: проба «нет текста» для первых страниц списка. Берёт только готовую отметку из каталога:
 * ни пул, ни запись в базу в запросе страницы не нужны. Отметки ведёт обслуживание.
 */
export function createPageTextProbe(engine: ProbeEngine): TextProbe {
  return (entries) => engine.catalogClustersWithoutText(entries.map((entry) => entry.clusterId));
}
