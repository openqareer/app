import { searchHhVacancies } from '../connectors/hhVacancySearch';
import { searchRemotiveVacancies } from '../connectors/remotiveVacancySearch';
import type { BoardReply, BoardRequest } from './boardFetchProtocol';
import { createBoardWorkerSide } from './boardFetchWorkerSide';
import { openKnownVacancyReader } from './knownVacancyReader';
import { buildMultiSourceFetcher } from './multiSourceFetcher';

/** B903: чтение досок со всеми адаптерами. Поток текстов загружает этот код только при флаге. */
export function startBoardSide(
  databasePath: string,
  post: (reply: BoardReply) => void,
): (message: BoardRequest) => void {
  return createBoardWorkerSide(
    post,
    buildMultiSourceFetcher(searchHhVacancies, searchRemotiveVacancies, undefined, {
      getKnownVacancy: openKnownVacancyReader(databasePath),
    }),
  );
}
