import type { FastifyInstance } from 'fastify';
import { verifyBotAddress, type AddressVerdict } from './seoBotRanges';
import { createCrawlCoverage, type CrawlCoverage } from './seoCrawlCoverage';
import { createReverseDnsVerifier, type ReverseDnsVerifier } from './seoReverseDns';

const BOT_NAMES = [
  'YandexBot', 'YandexAdditional', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'Google-Extended', 'Googlebot', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User', 'Bingbot', 'Applebot',
] as const;
/** B906: неназванный, но представившийся роботом клиент считается «прочим». */
const GENERIC_BOT = /(?:bot|crawler|spider|slurp|fetcher)(?=$|[^a-z0-9_])/i;
const BOT_PATTERNS = BOT_NAMES.map((name) => ({ name, pattern: new RegExp(`(?:^|[^a-z0-9_-])${name}(?=$|[^a-z0-9_-])`, 'i') }));
const STATIC_SURFACES = new Map([
  ['/', 'home'], ['/faq', 'faq'], ['/support', 'support'], ['/tariffs', 'tariffs'],
  ['/tools/country-fit', 'country_fit'], ['/tools/relocation', 'relocation'], ['/tools/resume', 'resume_builder'], ['/legal/terms', 'legal_terms'],
  ['/legal/privacy', 'legal_privacy'], ['/legal/consent', 'legal_consent'],
  ['/legal/disclaimer', 'legal_disclaimer'], ['/robots.txt', 'robots'],
  ['/llms.txt', 'llms'], ['/llms-full.txt', 'llms_full'],
  ['/sitemap.xml', 'sitemap'], ['/vacancies', 'vacancy_directory'], ['/salaries', 'salary_directory'],
  ['/blog', 'blog_index'], ['/guides', 'guides_index'],
]);
const DEFAULT_MAX_BUCKETS = 2_048;
const INTERVAL_MS = 5 * 60 * 1_000;
const FULL_COVERAGE_INTERVAL_MS = 24 * 3_600_000;

type Bot = typeof BOT_NAMES[number] | 'other' | 'ambiguous';
type Bucket = { bot: Bot; surface: string; status: string; verified: AddressVerdict; count: number };

/** UA is only a client assertion, never verification of a vendor's crawler. */
export function reportedBot(userAgent: string | undefined): Bot | null {
  if (!userAgent || userAgent.length > 2_048) return null;
  const matches = BOT_PATTERNS.filter(({ pattern }) => pattern.test(userAgent));
  if (matches.length > 1) return 'ambiguous';
  if (matches[0]) return matches[0].name;
  return GENERIC_BOT.test(userAgent) ? 'other' : null;
}

export function seoSurface(url: string): string | null {
  // No URL or query is retained. Reject oversized / non-origin-form inputs.
  if (url.length > 8_192 || !url.startsWith('/') || url.startsWith('//')) return null;
  const path = url.split('?', 1)[0];
  const fixed = STATIC_SURFACES.get(path);
  if (fixed) return fixed;
  if (/^\/sitemaps\/[a-z0-9-]+\.xml$/u.test(path)) return 'sitemap_shard';
  if (/^\/vacancies\/job\/[a-z0-9-]+$/u.test(path)) return 'vacancy_job';
  if (/^\/vacancies\/[a-z0-9-]+\/[a-z0-9-]+$/u.test(path)) return 'vacancy_city_role';
  if (/^\/vacancies\/[a-z0-9-]+$/u.test(path)) return 'vacancy_city';
  if (/^\/salaries\/[a-z0-9-]+$/u.test(path)) return 'salary_role';
  if (/^\/blog\/[a-z0-9-]+$/u.test(path)) return 'blog_post';
  if (/^\/guides\/[a-z0-9-]+$/u.test(path)) return 'guide';
  if (/^\/tools\/[a-z0-9-]+$/u.test(path)) return 'tool';
  return null;
}

function statusBucket(status: number): string {
  if (status === 200 || status === 404 || status === 410 || status === 502) return String(status);
  if (status >= 200 && status < 600) return `${Math.floor(status / 100)}xx`;
  return 'other';
}

export interface SeoBotObservabilityOptions {
  readonly maxBuckets?: number;
  /** Основные страницы для счёта обхода (из карты сайта); без них счёт обхода выключен. */
  readonly mainPages?: readonly string[];
  readonly reverseDns?: ReverseDnsVerifier;
}

/** Счётчики ответов по (робот, раздел, ответ, проверка): ограниченное число ячеек, лишнее считается переполнением. */
function createBucketStore(maxBuckets: number) {
  const buckets = new Map<string, Bucket>();
  let overflow = 0;
  return {
    add(bot: Bot, surface: string, status: string, verified: AddressVerdict): void {
      const key = `${bot}:${surface}:${status}:${verified}`;
      const bucket = buckets.get(key);
      if (bucket) bucket.count += 1;
      else if (buckets.size < maxBuckets) buckets.set(key, { bot, surface, status, verified, count: 1 });
      else overflow += 1;
    },
    isEmpty: () => buckets.size === 0 && overflow === 0,
    snapshot: () => ({ buckets: [...buckets.values()], overflow }),
    reset(): void {
      buckets.clear();
      overflow = 0;
    },
  };
}

function createReports(app: FastifyInstance, store: ReturnType<typeof createBucketStore>, coverage: CrawlCoverage | null) {
  let startedAt = new Date().toISOString();
  return {
    flush(partial: boolean): void {
      const crawled = coverage?.takeNew() ?? [];
      if (!store.isEmpty() || crawled.length) {
        const { buckets, overflow } = store.snapshot();
        app.log.info({
          event: 'seo_reported_bot_responses',
          identity: 'reported_user_agent_address_checked_where_ranges_known',
          startedAt, endedAt: new Date().toISOString(), partial,
          complete: overflow === 0, overflowResponses: overflow,
          buckets,
          ...(crawled.length ? { crawled } : {}),
        }, 'Aggregate responses for reported crawler user agents');
      }
      store.reset();
      startedAt = new Date().toISOString();
    },
    logFullCoverage(): void {
      if (!coverage) return;
      app.log.info({
        event: 'seo_crawl_coverage_full', at: new Date().toISOString(),
        mainPages: coverage.mainPages, pairs: coverage.all(),
      }, 'Full crawl coverage of main pages held by this slot');
    },
  };
}

export function registerReportedSeoBotObservability(app: FastifyInstance, options: SeoBotObservabilityOptions = {}): void {
  const coverage = options.mainPages
    ? createCrawlCoverage({ mainPages: options.mainPages, reverseDns: options.reverseDns ?? createReverseDnsVerifier() })
    : null;
  const store = createBucketStore(options.maxBuckets ?? DEFAULT_MAX_BUCKETS);
  const reports = createReports(app, store, coverage);
  app.addHook('onResponse', async (request, reply) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return;
    const bot = reportedBot(request.headers['user-agent']);
    if (!bot) return;
    // Адрес нужен только для сравнения с диапазонами вендора и проверки DNS; в сводку не попадает.
    const verified = verifyBotAddress(bot, request.ip);
    // Страница обхода считается только за GET: HEAD не отдаёт содержимого.
    if (request.method === 'GET') {
      coverage?.observe({ bot, path: request.url.split('?', 1)[0], status: reply.statusCode, verdict: verified, address: request.ip });
    }
    const surface = seoSurface(request.url);
    if (surface) store.add(bot, surface, statusBucket(reply.statusCode), verified);
  });
  app.addHook('onReady', async () => reports.logFullCoverage());
  const timer = setInterval(() => {
    reports.flush(false);
    void coverage?.retryPending();
  }, INTERVAL_MS);
  timer.unref();
  const fullTimer = setInterval(reports.logFullCoverage, FULL_COVERAGE_INTERVAL_MS);
  fullTimer.unref();
  app.addHook('onClose', async () => {
    clearInterval(timer);
    clearInterval(fullTimer);
    reports.flush(true);
    reports.logFullCoverage();
  });
}
