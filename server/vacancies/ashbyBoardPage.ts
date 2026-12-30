import type { ExtractedRawJob } from './corporateHtmlWidgets';

const BOARD = /^https:\/\/jobs\.ashbyhq\.com\/([^/?#]+)/iu;
const APP_DATA = /window\.__appData\s*=\s*(\{.*?\});\s*\n/su;

interface Posting {
  readonly id?: string;
  readonly title?: string;
  readonly locationName?: string;
  readonly workplaceType?: string;
}

/**
 * B985: список вакансий из самой страницы доски Ashby. Программный адрес доски может отвечать
 * 404 при живой странице (SKELAR, 27.12: 102 вакансии).
 */
export function extractAshbyBoardJobs(html: string, baseUrl: string): ExtractedRawJob[] {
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
