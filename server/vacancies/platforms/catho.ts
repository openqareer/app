import { htmlToFeedText } from '../../connectors/feedText';
import { postingRecord } from './postingPage';
import { sitemapPlan, type SitemapSpec } from './sitemapPlan';

/**
 * Catho (Бразилия): sitemap и разметка JobPosting страницы (как catho.go freehire). Тип договора,
 * график, зарплата и льготы есть только в тексте страницы. Снятую вакансию площадка переадресует
 * на список: разметки там нет.
 */
const HIDDEN = /^(empresa confidencial|[*\s]*)$/i;

export function cathoFacts(page: string): string {
  const plain = htmlToFeedText(page.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ''));
  const start = plain.indexOf('Tipo de contrato');
  const end = plain.indexOf('Sobre a empresa', start);
  return start < 0 || end < 0 ? '' : plain.slice(start, end).trim();
}

export const CATHO: SitemapSpec = {
  roots: ['https://www.catho.com.br/sitemap-index.xml'],
  file: /\/sitemap2\/sitemap_vagas_\d+\.xml$/,
  vacancy: /^https:\/\/www\.catho\.com\.br\/vagas\/[^?#]*\/(\d+)\/?$/,
  pageDelayMs: 500,
  skipOld: true,
  newestFirst: true,
  async read(client, entry, observedAt) {
    const page = await client.getText(entry.url);
    const row = postingRecord(page, { id: entry.id, url: entry.url, observedAt });
    if (!row || HIDDEN.test(row.company)) return undefined;
    const full = [row.full, cathoFacts(page)].filter(Boolean).join('\n\n');
    return { ...row, full: row.full ? full : undefined };
  },
};

export const cathoPlan = sitemapPlan(CATHO);
