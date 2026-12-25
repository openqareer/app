import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { parseAtsBoardSourceId } from './atsBoardAdapters';
import { BoardThreadLost } from './boardFetchInWorker';
import type { BoardReading } from './boardFetchProtocol';
import type { SourceFetcher } from './multiSourceVacancyEngine';

export interface BoardFetchThread {
  fetch(source: VacancySourceConfig, query?: string): Promise<BoardReading>;
}

/**
 * Площадки, чьи паузы, отказы и курсоры заведены прямо в адаптере, а не в общей очереди ATS
 * (в том числе всё, что читает клиент лент freehire): в потоке это была бы вторая копия,
 * поэтому они читаются в главном потоке.
 */
const OWN_PACER_PROVIDERS: ReadonlySet<string> = new Set([
  'applicantpro',
  'apploi',
  'betterteam',
  'bizneo',
  'careerplug',
  'careerspage',
  'catsone',
  'clinch',
  'compleo',
  'coveto',
  'cvwarehouse',
  // Место чтения Dayforce хранится в модуле главного потока: в отдельном потоке хранилища нет.
  'dayforce',
  'deel',
  'digitalrecruiters',
  'eightfold',
  'enlizt',
  'epam',
  'freshteam',
  'friendwork',
  'gohire',
  'harri',
  'higherme',
  'hirebridge',
  'hireclick',
  'hiringthing',
  'hrmos',
  'hrsmart',
  'humanbit',
  'huntflow',
  'icims',
  'idealtraits',
  'inploi',
  'intervieweb',
  'ismartrecruit',
  'isolvedhire',
  'itechart',
  'jazzhr',
  'jobvite',
  'loxo',
  'luxoft',
  'njoyn',
  'northstone',
  'odoo',
  'onlyfy',
  'oorwin',
  'oracle',
  'pandape',
  'pandapelatam',
  'paradox',
  'peoplesoft',
  'prospective',
  'radancy',
  'rapyd',
  'recruiterflow',
  'recruitify',
  'recruitingsolutions',
  'scalis',
  'selfrecruit',
  'softgarden',
  'successfactors',
  'talentadore',
  'talentclue',
  'talentglade',
  'talentlyft',
  'talentsoft',
  'tenstreet',
  'velorahr',
  'viterbit',
  'vouch',
  'workstream',
  'wpyoast',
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
