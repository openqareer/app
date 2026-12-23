import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { parseMatchPayload } from './matchRowTable';

/**
 * B934: разбор записи пула живёт отдельно от хранилища, чтобы код сбора не тянул его за собой:
 * правка хранилища не должна перезапускать сбор.
 */
export function parseVacancy(payload: string): UnifiedVacancy | undefined {
  try {
    const parsed: unknown = parseMatchPayload(payload);
    if (!parsed || typeof parsed !== 'object') return undefined;
    const candidate = parsed as Partial<UnifiedVacancy>;
    if (
      typeof candidate.id !== 'string' ||
      typeof candidate.title !== 'string' ||
      typeof candidate.publishedAt !== 'string' ||
      !candidate.provenance ||
      typeof candidate.provenance.sourceId !== 'string'
    ) {
      return undefined;
    }
    return candidate as UnifiedVacancy;
  } catch {
    return undefined;
  }
}
