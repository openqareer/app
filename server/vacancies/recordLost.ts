import type { VacancyCluster } from '../domain/unifiedVacancy';
import { resolveRowVacancyCluster } from './poolVacancyCluster';

interface Engine {
  getActiveCluster(id: string): VacancyCluster | undefined;
  getActiveClusterOfSaved?(id: string): VacancyCluster | undefined;
}

/**
 * Записи вакансии в базе нет, а карточка с её номером держит другие объявления: название, адрес и
 * текст в ней могут быть от чужой работы (B992). Письмо по такой не пишется и отклик не уходит.
 */
export function isRecordLost(engine: Engine, id: string): boolean {
  if (!engine.getActiveClusterOfSaved) return false;
  const card = engine.getActiveCluster(id);
  return Boolean(card?.sources.length) && !engine.getActiveClusterOfSaved(id);
}

/** Карточка для письма и отклика: потерянная запись не подменяется соседней работой. */
export function resolveSendableCluster(
  engine: Parameters<typeof resolveRowVacancyCluster>[0],
  id: string,
): VacancyCluster | undefined {
  return isRecordLost(engine, id) ? undefined : resolveRowVacancyCluster(engine, id);
}
