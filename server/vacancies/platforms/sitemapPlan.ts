import { gunzipSync } from 'node:zlib';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { readSitemap } from '../freehire/sitemapJsonLdFeed';
import type { FeedClient } from '../freehire/feedClient';
import { fromIso } from '../jsonVacancyRecord';
import { isCancelled, platformVacancy, worthDetail, type PlatformRecord } from './build';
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
  /** Вакансию без текста дочитывает очередь текста: обход её страницу не переоткрывает. */
  readonly queuedText?: boolean;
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

const PAGE = 100;
/** Больше файлов вакансий в индексе — не та площадка, что мерили (Shine 19, XING 10). */
const MAX_FILES = 100;
const BLOCKED = /\b(403|429)\b/;
/** Столько неответов подряд — площадка закрылась: дальше в неё не стучимся. */
const MAX_SILENT = 5;

const unzip = (bytes: Buffer): string =>
  bytes[0] === 0x1f && bytes[1] === 0x8b
    ? gunzipSync(bytes, { maxOutputLength: 64 << 20 }).toString('utf8')
    : bytes.toString('utf8');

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
  memo: { readonly nothing: Set<string>; silent: number },
): Promise<UnifiedVacancy | undefined> {
  await env.client.pause(spec.pageDelayMs);
  try {
    const row = await spec.read(env.client, entry, env.context.observedAt);
    const vacancy = row ? platformVacancy(env, row) : undefined;
    memo.silent = 0;
    // Нечего брать или приём всё равно отсечёт по возрасту: заново не открывается.
    if (spec.skipOld && (!vacancy || !worthDetail(vacancy.publishedAt))) memo.nothing.add(entry.id);
    return vacancy;
  } catch (error) {
    // Отказ площадки не маскируется под «вакансии нет»: опрос падает и повторит эту страницу.
    memo.silent += 1;
    const closed = BLOCKED.test(String(error)) || memo.silent >= MAX_SILENT;
    if (closed) memo.silent = 0;
    if (isCancelled(error) || closed) throw error;
    env.detailFailed();
    return undefined;
  }
}

export function sitemapPlan(spec: SitemapSpec): PlatformPlan<string, SitemapEntry> {
  let cache: { url: string; items: SitemapEntry[] } | undefined;
  const memo = { nothing: new Set<string>(), silent: 0 };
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
          : unzip(Buffer.from(await client.getBytes(url)));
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
      if (known && (known.fullDescription || spec.queuedText)) return undefined;
      if (memo.nothing.has(entry.id)) return undefined;
      if (spec.datedEntries && entry.lastmod && !worthDetail(fromIso(entry.lastmod)))
        return undefined;
      if (!env.takeDetail()) return 'defer';
      return open(spec, entry, env, memo);
    },
  };
}
