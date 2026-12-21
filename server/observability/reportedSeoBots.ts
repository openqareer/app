import type { FastifyInstance } from 'fastify';
import { verifyBotAddress, type AddressVerdict } from './seoBotRanges';
import { createCrawlCoverage } from './seoCrawlCoverage';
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

export function registerReportedSeoBotObservability(app: FastifyInstance, options: SeoBotObservabilityOptions = {}): void {
  const maxBuckets = options.maxBuckets ?? DEFAULT_MAX_BUCKETS;
  const coverage = options.mainPages
    ? createCrawlCoverage({ mainPages: options.mainPages, reverseDns: options.reverseDns ?? createReverseDnsVerifier() })
    : null;
  const logFullCoverage = () => {
    if (!coverage) return;
    app.log.info({
      event: 'seo_crawl_coverage_full', at: new Date().toISOString(),
      mainPages: coverage.mainPages, pairs: coverage.all(),
    }, 'Full crawl coverage of main pages held by this slot');
  };
  const buckets = new Map<string, Bucket>();
  let overflow = 0;
  let startedAt = new Date().toISOString();
  const flush = (partial: boolean) => {
    const crawled = coverage?.takeNew() ?? [];
    if (buckets.size || overflow || crawled.length) {
      app.log.info({
        event: 'seo_reported_bot_responses',
        identity: 'reported_user_agent_address_checked_where_ranges_known',
        startedAt, endedAt: new Date().toISOString(), partial,
        complete: overflow === 0, overflowResponses: overflow,
        buckets: [...buckets.values()],
        ...(crawled.length ? { crawled } : {}),
      }, 'Aggregate responses for reported crawler user agents');
    }
    buckets.clear();
    overflow = 0;
    startedAt = new Date().toISOString();
  };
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
    if (!surface) return;
    const status = statusBucket(reply.statusCode);
    const key = `${bot}:${surface}:${status}:${verified}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.count += 1;
    else if (buckets.size < maxBuckets) buckets.set(key, { bot, surface, status, verified, count: 1 });
    else overflow += 1;
  });
  app.addHook('onReady', async () => logFullCoverage());
  const timer = setInterval(() => {
    flush(false);
    void coverage?.retryPending();
  }, INTERVAL_MS);
  timer.unref();
  const fullTimer = setInterval(logFullCoverage, FULL_COVERAGE_INTERVAL_MS);
  fullTimer.unref();
  app.addHook('onClose', async () => {
    clearInterval(timer);
    clearInterval(fullTimer);
    flush(true);
    logFullCoverage();
  });
}
