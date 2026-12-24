import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { createFeedClient, type FeedClient } from '../freehire/feedClient';
import type { PortionResult } from './partitionReader';
import { platform } from './platformSources';
import { trudvsemPlan } from './trudvsem';

/**
 * «Работа России» целиком идёт под своим прежним источником `src-trudvsem`. Отдельный модуль:
 * разбор записи берётся у `jsonSourceAdapters`, а тот сам знает о лентах freehire.
 */
const trudvsemFull = platform({
  id: 'trudvsem',
  name: 'Работа в России (ТрудВсем)',
  market: 'Россия',
  homeUrl: 'https://trudvsem.ru/',
  refreshMinutes: 60,
  plan: trudvsemPlan,
});

export function readTrudvsemFull(
  sourceName: string,
  getKnownVacancy?: (id: string) => UnifiedVacancy | undefined,
  client: FeedClient = createFeedClient({ timeoutMs: 60_000 }),
): Promise<PortionResult> {
  return trudvsemFull.read(
    client,
    new Date().toISOString(),
    sourceName,
    'src-trudvsem',
    getKnownVacancy,
  );
}
