import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { currentIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import {
  classifyReferrerHost, deviceOf, refererHost, sectionOfPath, utmOrNull,
  type Device, type HitSection, type SourceGroup, type UtmSource,
} from './publicHitClassify';
import { reportedBot } from './reportedSeoBots';

const INTERVAL_MS = 5 * 60 * 1_000;
const MAX_DOMAINS = 100;

type Counts = Map<string, number>;
const bump = (map: Counts, key: string) => map.set(key, (map.get(key) ?? 0) + 1);

export interface Hit {
  readonly section: HitSection;
  /** `null` — переход изнутри сайта: открытие есть, захода нет. */
  readonly source: { group: SourceGroup; domain?: string } | null;
  readonly utm: UtmSource | null;
  readonly country: string;
  readonly device: Device;
}

/** Суммы за окно. Здесь нет ни адреса, ни пути, ни идентификатора: только значения из списков и до 100 доменов. */
export function createHitCounters() {
  let views: Counts = new Map();
  let sources: Counts = new Map();
  let domains: Counts = new Map();
  let utm: Counts = new Map();
  let countries: Counts = new Map();
  let devices: Counts = new Map();
  let undetermined = 0;
  return {
    add(hit: Hit): void {
      bump(views, hit.section);
      bump(countries, hit.country);
      bump(devices, hit.device);
      if (!hit.source) return;
      bump(sources, hit.source.group);
      if (hit.utm) bump(utm, hit.utm);
      const domain = hit.source.domain;
      if (domain) bump(domains, domains.has(domain) || domains.size < MAX_DOMAINS ? domain : 'other');
    },
    addUndetermined: (): void => { undetermined += 1; },
    isEmpty: (): boolean => views.size === 0 && undetermined === 0,
    take() {
      const out = {
        views: Object.fromEntries(views), sources: Object.fromEntries(sources), domains: Object.fromEntries(domains),
        utm: Object.fromEntries(utm), countries: Object.fromEntries(countries), devices: Object.fromEntries(devices), undetermined,
      };
      views = new Map(); sources = new Map(); domains = new Map(); utm = new Map(); countries = new Map(); devices = new Map();
      undetermined = 0;
      return out;
    },
  };
}

type Verdict = 'person' | 'undetermined' | 'skip';

/**
 * Человек — не робот и браузер сообщил, что открывает документ (Sec-Fetch-Mode: navigate, Dest: document).
 * Без этих заголовков — «не определено». Предзагрузка, Global Privacy Control и «Не отслеживать» не считаются.
 */
export function judgeRequest(request: FastifyRequest): Verdict {
  const h = request.headers;
  const agent = h['user-agent'];
  if (typeof agent !== 'string' || agent.length > 512 || reportedBot(agent) !== null) return 'skip';
  if (h['sec-gpc'] === '1' || h.dnt === '1') return 'skip';
  const purpose = `${h['sec-purpose'] ?? ''} ${h.purpose ?? ''} ${h['x-moz'] ?? ''}`.toLowerCase();
  if (purpose.includes('prefetch') || purpose.includes('prerender')) return 'skip';
  return h['sec-fetch-mode'] === 'navigate' && h['sec-fetch-dest'] === 'document' ? 'person' : 'undetermined';
}

function isHtml200(request: FastifyRequest, reply: FastifyReply): boolean {
  if (request.method !== 'GET' || reply.statusCode !== 200) return false;
  return String(reply.getHeader('content-type') ?? '').startsWith('text/html');
}

function toHit(request: FastifyRequest, section: HitSection): Hit {
  const host = refererHost(request.headers.referer);
  const source = classifyReferrerHost(host);
  const entry = source !== null; // null: переход с имени самого сайта
  const code = currentIpCountryResolver()?.(request.ip) ?? null;
  const url = new URL(request.url, 'http://x');
  return {
    section, source,
    utm: entry ? utmOrNull(url.searchParams.get('utm_source')) : null,
    country: code && /^[A-Z]{2}$/u.test(code) ? code : 'unknown',
    device: deviceOf(String(request.headers['user-agent'])),
  };
}

/**
 * B906 PR3: открытия публичных HTML-страниц людьми, только суммами. На страницы ничего не добавляется, свой
 * маршрут не нужен: всё берётся из обычного запроса и ответа. Адрес используется только на лету для страны,
 * Referer — только имя хоста; ни то ни другое не попадает в суммы и журнал.
 */
export function registerPublicHitCounter(app: FastifyInstance): void {
  const counters = createHitCounters();
  const flush = (partial: boolean) => {
    if (counters.isEmpty()) return;
    app.log.info({ event: 'site_hits_summary', at: new Date().toISOString(), partial, ...counters.take() }, 'Aggregate public page openings');
  };
  app.addHook('onResponse', async (request, reply) => {
    if (!isHtml200(request, reply)) return;
    const section = sectionOfPath(request.url.split('?', 1)[0]);
    if (!section) return;
    const verdict = judgeRequest(request);
    if (verdict === 'person') counters.add(toHit(request, section));
    else if (verdict === 'undetermined') counters.addUndetermined();
  });
  const timer = setInterval(() => flush(false), INTERVAL_MS);
  timer.unref();
  app.addHook('onClose', async () => {
    clearInterval(timer);
    flush(true);
  });
}
