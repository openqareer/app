import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import {
  atsBoardEndpoint,
  atsBoardSourceId,
  normalizeAtsBoard,
  type AtsProvider,
} from './atsBoardAdapters';
import { markPartialReading } from './partialReading';
import { withRequestTimeout } from './requestTimeout';
import { readTeamtailorBoard } from './teamtailorFeed';
import { fetchBamboohrBoard } from './bamboohrBoardFetch';
import { publicFetch as fetch } from '../connectors/publicFetch';

/**
 * B628: сайт компании со встроенной доской BambooHR, Teamtailor, Personio или
 * Pinpoint читается лентой этой доски и тем же разбором, что и сама доска.
 * Вакансии остаются вакансиями сайта: происхождение — источник сайта.
 */
const EMBEDDED_BOARD_TIMEOUT_MS = 45_000;

function fetchBoard<T>(url: string, read: (res: Response) => Promise<T>): Promise<T> {
  return withRequestTimeout(EMBEDDED_BOARD_TIMEOUT_MS, async (signal) => {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`vacancy_source_unreachable: ${res.status}`);
    return read(res);
  });
}

const asText = (res: Response): Promise<string> => res.text();
const asJson = (res: Response): Promise<unknown> => res.json();
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function readBoard(
  provider: AtsProvider,
  board: string,
  sourceName: string,
  observedAt: string,
): Promise<{ vacancies: UnifiedVacancy[]; partial: boolean }> {
  const id = atsBoardSourceId(provider, board);
  const url = atsBoardEndpoint(provider, board);
  if (provider === 'teamtailor') {
    const io = { get: (page: string) => fetchBoard(page, asText), sleep };
    const reading = await readTeamtailorBoard(url, { id, name: sourceName }, io, observedAt);
    return Array.isArray(reading) ? { vacancies: reading, partial: false } : reading;
  }
  const payload =
    provider === 'bamboohr'
      ? await fetchBamboohrBoard(board)
      : await fetchBoard<unknown>(url, provider === 'personio' ? asText : asJson);
  return { vacancies: normalizeAtsBoard(id, payload, { observedAt, sourceName }), partial: false };
}

export async function fetchEmbeddedAtsBoard(
  provider: AtsProvider,
  board: string,
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const sourceName = source.name.replace(/\s+Careers$/i, '');
  const { vacancies, partial } = await readBoard(provider, board, sourceName, observedAt);
  const own = vacancies.map((vacancy) => ({
    ...vacancy,
    provenance: { ...vacancy.provenance, sourceId: source.id },
  }));
  if (partial) markPartialReading(own);
  return own;
}
