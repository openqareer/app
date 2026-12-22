import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { parseAtsBoardSourceId } from './atsBoardAdapters';
import { BoardThreadLost } from './boardFetchInWorker';
import type { BoardReading } from './boardFetchProtocol';
import type { SourceFetcher } from './multiSourceVacancyEngine';

export interface BoardFetchThread {
  fetch(source: VacancySourceConfig, query?: string): Promise<BoardReading>;
}

/**
 * Площадки, чей темп заведён прямо в адаптере, а не в общей очереди ATS: их очередь в потоке
 * стала бы второй копией, поэтому они читаются в главном потоке.
 */
const OWN_PACER_PROVIDERS: ReadonlySet<string> = new Set([
  'bizneo',
  'clinch',
  'coveto',
  'cvwarehouse',
  'digitalrecruiters',
  'eightfold',
  'friendwork',
  'harri',
  'higherme',
  'idealtraits',
  'loxo',
  'njoyn',
  'onlyfy',
  'paradox',
  'recruiterflow',
  'recruitify',
  'talentclue',
  'talentsoft',
  'tenstreet',
  'velorahr',
  'workstream',
]);

export function readsInThread(source: VacancySourceConfig): boolean {
  if (source.type !== 'json_api' || source.linkedinOrgId) return false;
  const board = parseAtsBoardSourceId(source.id);
  return board !== null && !OWN_PACER_PROVIDERS.has(board.provider);
}

/** B903: доски ATS читает поток; его падение возвращает чтение в главный поток. */
export function withBoardThread(
  fetcher: SourceFetcher,
  thread: BoardFetchThread | undefined,
  log: (fields: Record<string, unknown>, message: string) => void,
): SourceFetcher {
  if (!thread) return fetcher;
  return async (source, options) => {
    if (!readsInThread(source)) return fetcher(source, options);
    try {
      return await thread.fetch(source, options?.query);
    } catch (error) {
      if (!(error instanceof BoardThreadLost)) throw error;
      log({ reason: error.reason }, 'board-fetch-thread-fallback');
      return fetcher(source, options);
    }
  };
}
