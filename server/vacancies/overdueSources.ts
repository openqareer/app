import { isReadingOverdue } from '../domain/readingOverdue';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

/** Меньшие не называем: «не читался вовремя» у тысяч досок, и сигнал в таком шуме не заметить. */
export const OVERDUE_REPORT_OPEN = 3_000;

export interface OverdueSource {
  readonly sourceId: string;
  readonly open: number;
  /** Последнее чтение без ошибки; `null` — такого не было. */
  readonly lastReadAt: string | null;
}

export function overdueSources(
  sources: Iterable<VacancySourceConfig>,
  lastNonEmptyAt: (sourceId: string) => string | null,
  nowMs: number,
): OverdueSource[] {
  const overdue: OverdueSource[] = [];
  for (const source of sources) {
    if (!source.enabled || source.itemsActiveTotal < OVERDUE_REPORT_OPEN) continue;
    // Попытка с ошибкой тоже двигает lastSyncAt: чтением считается только удачная.
    const lastReadAt =
      (source.lastStatus === 'healthy' ? source.lastSyncAt : lastNonEmptyAt(source.id)) ?? null;
    const read = { ...source, lastStatus: 'healthy' as const, lastSyncAt: lastReadAt ?? undefined };
    if (lastReadAt && !isReadingOverdue(read, nowMs)) continue;
    overdue.push({ sourceId: source.id, open: source.itemsActiveTotal, lastReadAt });
  }
  return overdue;
}
