import { htmlToFeedText } from '../../connectors/feedText';
import { isCancelled } from './build';
import { saysClosed } from './cardProbe';
import { postingRecord } from './postingPage';
import { sitemapPlan, type SitemapSpec } from './sitemapPlan';

/**
 * JobKorea (Корея): sitemap, разметка JobPosting страницы и тело из отдельной рамки (как
 * jobkorea.go freehire). Sitemap без `Accept: …xml` отвечает страницей ошибки с кодом 200.
 * Не чаще запроса в секунду. Истёкшие вакансии сайт отдаёт дальше — по `validThrough` не берутся.
 */
const BASE = 'https://www.jobkorea.co.kr';
const PAUSE_MS = 1_000;
const MIN_TEXT = 200;

/** Текст рамки; короче порога — объявление картинкой. */
export function jobkoreaText(frame: string): string {
  const start = frame.indexOf('id="detail-content"');
  if (start < 0) return '';
  const from = frame.indexOf('>', start) + 1;
  const end = frame.indexOf('<script', from);
  const body = htmlToFeedText(frame.slice(from, end < 0 ? undefined : end)).trim();
  return body.length >= MIN_TEXT ? body : '';
}

export const jobkoreaBodyUrl = (id: string): string =>
  `${BASE}/Recruit/GI_Read_Comt_Ifrm?Gno=${id}`;

export const JOBKOREA: SitemapSpec = {
  roots: [`${BASE}/content/sitemapindex.xml`],
  file: /\/content\/sitemapindex\/agi\/[^/]+\.xml$/,
  vacancy: /^https:\/\/www\.jobkorea\.co\.kr\/Recruit\/GI_Read\/(\d+)\/?$/,
  accept: 'application/xml, text/xml',
  queuedText: true,
  skipOld: true,
  pageDelayMs: PAUSE_MS,
  async read(client, entry, observedAt) {
    const page = await client.getText(entry.url);
    const row = postingRecord(page, { id: entry.id, url: entry.url, observedAt });
    // Закрытая отдаётся с разметкой и без срока: берётся по надписи.
    if (!row || saysClosed(entry.url, page)) return undefined;
    await client.pause(PAUSE_MS);
    let body = '';
    try {
      body = jobkoreaText(await client.getText(jobkoreaBodyUrl(entry.id)));
    } catch (error) {
      if (isCancelled(error)) throw error;
    }
    // Разметка несёт краткую сводку, полный текст — только в рамке.
    return { ...row, summary: row.full ?? row.title, full: body || undefined };
  },
};

export const jobkoreaPlan = sitemapPlan(JOBKOREA);
