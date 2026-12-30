import { gunzipSync } from 'node:zlib';
import { noteLargeResponse, RESPONSE_LIMIT_BYTES } from '../vacancyResponse';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { readSitemap } from '../freehire/sitemapJsonLdFeed';
import { FeedHttpError, type FeedClient } from '../freehire/feedClient';
import { fromIso } from '../jsonVacancyRecord';
import { platformVacancy, silenceGuard, worthDetail, type PlatformRecord } from './build';
import type { BuildEnv, PlatformPlan } from './partitionReader';

/**
 * B886: площадка читается по своим job-sitemap. Индекс называет вложенные файлы, файл — адреса
 * вакансий, страница вакансии даёт факты и полный текст. Уже прочитанная вакансия заново не
 * открывается: она только отмечается виденной.
 */
export interface SitemapEntry {
  readonly url: string;
  readonly id: string;
  readonly lastmod?: string;
}

export interface SitemapSpec {
  readonly roots: readonly string[];
  /** Какие файлы индекса несут вакансии. */
  readonly file: RegExp;
  /** Адрес вакансии; первая группа — её идентификатор. */
  readonly vacancy: RegExp;
  /** `lastmod` площадки — дата вакансии, а не дата сборки файла. */
  readonly datedEntries?: boolean;
  /** Файл перечисляет вакансии со старых, часто уже закрытых: читать с больших номеров. */
  readonly newestFirst?: boolean;
  /** Заголовок `Accept` для sitemap, когда без него площадка отвечает не XML. */
  readonly accept?: string;
  readonly pageDelayMs: number;
  /** Приём берёт только недавние: старую страницу помнить и не открывать. */
  readonly skipOld?: boolean;
  /** Разбор страницы вакансии; `undefined` — вакансии на странице нет или срок вышел. */
  read(
    client: FeedClient,
    entry: SitemapEntry,
    observedAt: string,
  ): Promise<PlatformRecord | undefined>;
}

interface Memo {
  readonly nothing: Set<string>;
  readonly guard: ReturnType<typeof silenceGuard>;
}

const PAGE = 100;
/** Больше файлов вакансий в индексе — не та площадка, что мерили (Shine 19, XING 10). */
const MAX_FILES = 100;

const unzip = (bytes: Buffer, url: string): string => {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes.toString('utf8');
  const unpacked = gunzipSync(bytes, { maxOutputLength: RESPONSE_LIMIT_BYTES });
  noteLargeResponse(url, unpacked.byteLength, true);
  return unpacked.toString('utf8');
};

/** Из индекса берутся только свои файлы: тот же https-адрес площадки, без повторов. */
function jobFiles(locs: readonly string[], file: RegExp, root: string): string[] {
  const origin = new URL(root).origin;
  const own = locs.filter(
    (loc) => URL.canParse(loc) && new URL(loc).origin === origin && file.test(loc),
  );
  return [...new Set(own)].slice(0, MAX_FILES).reverse();
}

const entries = (body: string, vacancy: RegExp): SitemapEntry[] =>
  [...body.matchAll(/<url>([\s\S]*?)<\/url>/g)].flatMap((block) => {
    const url = readSitemap(block[1] ?? '').locs[0];
    const id = url ? vacancy.exec(url)?.[1] : undefined;
    const lastmod = /<lastmod>\s*([^<\s]+)/.exec(block[1] ?? '')?.[1];
    return url && id ? [{ url, id, ...(lastmod ? { lastmod } : {}) }] : [];
  });

async function open(
  spec: SitemapSpec,
  entry: SitemapEntry,
  env: BuildEnv,
  memo: Memo,
): Promise<UnifiedVacancy | undefined> {
  await env.client.pause(spec.pageDelayMs);
  let row: PlatformRecord | undefined;
  try {
    row = await spec.read(env.client, entry, env.context.observedAt);
  } catch (error) {
    // `410` — ответ «этой вакансии нет», а не молчание площадки: карта держит снятые, и пять таких
    // подряд роняли весь опрос (XING, 30.12).
    if (error instanceof FeedHttpError && error.statusCode === 410) {
      memo.guard.answered();
      memo.nothing.add(entry.id);
      return undefined;
    }
    // Отказ площадки не маскируется под «вакансии нет»: опрос падает и повторит эту страницу.
    return memo.guard.failed(error, env.detailFailed);
  }
  memo.guard.answered();
  // Без полного текста вакансия не берётся: страница прочитана, заново не открывается.
  const vacancy = row?.full ? platformVacancy(env, row) : undefined;
  const old = spec.skipOld && (!vacancy || !worthDetail(vacancy.publishedAt));
  if (old || (row && !row.full)) memo.nothing.add(entry.id);
  return vacancy;
}

export function sitemapPlan(spec: SitemapSpec): PlatformPlan<string, SitemapEntry> {
  let cache: { url: string; items: SitemapEntry[] } | undefined;
  const memo: Memo = { nothing: new Set<string>(), guard: silenceGuard() };
  return {
    roots: () => [...spec.roots].reverse(),
    // Закрытая вакансия остаётся в sitemap, поэтому обход по списку не снимает и не продлевает:
    // взятую карточку подтверждает только её страница.
    dropsByWalk: false,
    maxPages: 1_000,
    idOf: (entry) => entry.id,
    pageDelayMs: spec.pageDelayMs,
    async readPage(client, url, page) {
      if (cache?.url !== url || page === 0) {
        const body = spec.accept
          ? await client.getText(url, { headers: { Accept: spec.accept } })
          : unzip(Buffer.from(await client.getBytes(url)), url);
        const index = readSitemap(body);
        if (index.isIndex) {
          // Индекс внутри индекса не читается: иначе обход не имеет конца.
          const files = spec.roots.includes(url) ? jobFiles(index.locs, spec.file, url) : [];
          // Свежие номера — в последних файлах индекса: их берут первыми.
          const children = spec.newestFirst ? [...files].reverse() : files;
          if (children.length === 0)
            throw new Error('vacancy_source_payload_unreadable: no job sitemaps');
          return { items: [], more: false, children };
        }
        const listed = entries(body, spec.vacancy);
        const items = spec.newestFirst
          ? [...listed].sort((a, b) => Number(b.id) - Number(a.id))
          : listed;
        if (items.length === 0)
          throw new Error('vacancy_source_payload_unreadable: sitemap has no vacancies');
        // Копии, а не срезы документа: иначе весь sitemap живёт в памяти (B916).
        cache = { url, items: structuredClone(items) };
      }
      const items = cache.items.slice(page * PAGE, (page + 1) * PAGE);
      return { items, more: (page + 1) * PAGE < cache.items.length };
    },
    async build(entry, env) {
      const known = env.known(entry.id);
      if (known?.fullDescription) return undefined;
      if (memo.nothing.has(entry.id)) return undefined;
      if (spec.datedEntries && entry.lastmod && !worthDetail(fromIso(entry.lastmod)))
        return undefined;
      if (!env.takeDetail()) return 'defer';
      return open(spec, entry, env, memo);
    },
  };
}
