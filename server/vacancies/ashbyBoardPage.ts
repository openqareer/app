import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { ExtractedRawJob } from './corporateHtmlWidgets';
import { isPartialReading, markPartialReading } from './partialReading';
import { DEFAULT_CORPORATE_SOURCES } from './defaultCorporateSources';

const BOARD = /^https:\/\/jobs\.ashbyhq\.com\/([^/?#]+)/iu;
const APP_DATA = /window\.__appData\s*=\s*(\{.*?\});\s*\n/su;

export const ASHBY_BOARD_SITES: ReadonlySet<string> = new Set(
  DEFAULT_CORPORATE_SOURCES.filter(({ targetUrl }) => BOARD.test(targetUrl)).map(({ id }) => id),
);

/** Сайт компании, чей адрес — доска Ashby: тексты его вакансий дочитывает очередь. */
export const isAshbyBoardSite = (sourceId: string): boolean => ASHBY_BOARD_SITES.has(sourceId);

interface Posting {
  readonly id?: string;
  readonly title?: string;
  readonly locationName?: string;
  readonly workplaceType?: string;
}

/**
 * B985: список вакансий из самой страницы доски Ashby. Программный адрес доски может отвечать
 * 404 при живой странице (SKELAR, 27.12: 102 вакансии). Ни текста, ни даты в списке нет.
 */
function extractAshbyBoardJobs(html: string, baseUrl: string): ExtractedRawJob[] {
  const board = BOARD.exec(baseUrl)?.[1];
  const data = board ? APP_DATA.exec(html)?.[1] : undefined;
  if (!data) return [];
  const postings = (JSON.parse(data) as { jobBoard?: { jobPostings?: Posting[] } }).jobBoard
    ?.jobPostings;
  return (postings ?? []).flatMap(({ id, title, locationName, workplaceType }) =>
    id && title
      ? [
          {
            externalId: id,
            title,
            url: `https://jobs.ashbyhq.com/${board}/${id}`,
            location: locationName,
            isRemote: workplaceType === 'Remote' || /remote/iu.test(locationName ?? ''),
          },
        ]
      : [],
  );
}

export type KnownVacancy = (id: string) => UnifiedVacancy | undefined;

const NOT_FOUND = /vacancy_source_unreachable: 404$/u;

/** Список со страницы — только замена доски Ashby, чей API ответил 404. */
export const jobsBehind404 = (
  provider: string,
  error: unknown,
  html: string,
  url: string,
): ExtractedRawJob[] =>
  provider === 'ashby' && error instanceof Error && NOT_FOUND.test(error.message)
    ? extractAshbyBoardJobs(html, url)
    : [];

const boardPage = new WeakSet<UnifiedVacancy>();

/** Вакансии из списка страницы: чтение неполное, по нему никого не снимают. */
export function fromBoardPage(listed: readonly UnifiedVacancy[]): readonly UnifiedVacancy[] {
  for (const vacancy of listed) boardPage.add(vacancy);
  return markPartialReading(listed);
}

/**
 * У уже известной вакансии из списка страницы текст, навыки и дата остаются прежними: список их
 * не называет. Вакансии из других мест не трогаются.
 */
export function keepKnownTextAndDate(
  read: readonly UnifiedVacancy[],
  getKnownVacancy: KnownVacancy | undefined,
): UnifiedVacancy[] {
  const kept = read.map((vacancy) => {
    const known = boardPage.has(vacancy) ? getKnownVacancy?.(vacancy.id) : undefined;
    if (!known) return vacancy;
    return {
      ...vacancy,
      description: known.description,
      ...(known.fullDescription ? { fullDescription: known.fullDescription } : {}),
      requiredSkills: known.requiredSkills,
      publishedAt: known.publishedAt,
    };
  });
  if (isPartialReading(read)) markPartialReading(kept);
  return kept;
}
