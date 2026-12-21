import type { FastifyInstance, FastifyRequest } from 'fastify';
import { currentIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import {
  classifyReferrerHost, deviceOf, sectionOrNull, utmOrNull,
  type Device, type HitSection, type SourceGroup, type UtmSource,
} from './publicHitClassify';
import { reportedBot } from './reportedSeoBots';

const INTERVAL_MS = 5 * 60 * 1_000;
const MAX_DOMAINS = 100;
const GLOBAL_PER_MINUTE = 1_500;
const BODY_LIMIT = 512;
const ROUTE = '/api/v1/public/hit';

type Counts = Map<string, number>;
const bump = (map: Counts, key: string, by = 1) => map.set(key, (map.get(key) ?? 0) + by);

interface Hit {
  readonly section: HitSection;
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
  let dropped = 0;
  return {
    add(hit: Hit): void {
      bump(views, hit.section);
      bump(countries, hit.country);
      bump(devices, hit.device);
      if (!hit.source) return;
      bump(sources, hit.source.group);
      if (hit.utm) bump(utm, hit.utm);
      if (hit.source.domain) {
        if (domains.has(hit.source.domain) || domains.size < MAX_DOMAINS) bump(domains, hit.source.domain);
        else bump(domains, 'other');
      }
    },
    drop: (): void => { dropped += 1; },
    isEmpty: (): boolean => views.size === 0 && dropped === 0,
    take() {
      const out = {
        views: Object.fromEntries(views), sources: Object.fromEntries(sources), domains: Object.fromEntries(domains),
        utm: Object.fromEntries(utm), countries: Object.fromEntries(countries), devices: Object.fromEntries(devices), dropped,
      };
      views = new Map(); sources = new Map(); domains = new Map(); utm = new Map(); countries = new Map(); devices = new Map();
      dropped = 0;
      return out;
    },
  };
}

interface Body { s?: unknown; e?: unknown; r?: unknown; u?: unknown }

function parseBody(raw: unknown): Body | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const keys = Object.keys(raw);
  const body = raw as Body;
  return keys.every((key) => ['s', 'e', 'r', 'u'].includes(key)) && typeof body.e === 'boolean' ? body : null;
}

/** Сигнал допустим только со своей страницы и без запрета отслеживания в браузере. */
function acceptable(request: FastifyRequest): boolean {
  const h = request.headers;
  if (h['sec-gpc'] === '1' || h.dnt === '1') return false;
  if (h['sec-fetch-site'] && h['sec-fetch-site'] !== 'same-origin') return false;
  if (typeof h.origin === 'string') {
    try {
      if (new URL(h.origin).hostname !== request.hostname.split(':')[0]) return false;
    } catch {
      return false;
    }
  }
  const agent = h['user-agent'];
  return typeof agent === 'string' && agent.length <= 512 && reportedBot(agent) === null;
}

function toHit(body: Body, request: FastifyRequest): Hit | null {
  const section = sectionOrNull(body.s);
  if (!section) return null;
  const entry = body.e === true;
  const host = typeof body.r === 'string' ? body.r : '';
  const source = entry ? classifyReferrerHost(host || undefined) : null;
  if (entry && source === null) return null; // переход с имени самого сайта или нечитаемый хост: не заход
  const code = currentIpCountryResolver()?.(request.ip) ?? null;
  const country = code && /^[A-Z]{2}$/u.test(code) ? code : 'unknown';
  return { section, source, utm: entry ? utmOrNull(body.u) : null, country, device: deviceOf(String(request.headers['user-agent'])) };
}

function perMinuteBudget() {
  let minute = 0;
  let used = 0;
  return (): boolean => {
    const now = Math.floor(Date.now() / 60_000);
    if (now !== minute) { minute = now; used = 0; }
    used += 1;
    return used <= GLOBAL_PER_MINUTE;
  };
}

/**
 * B906 PR3: сигнал открытия публичной страницы. Без cookie и идентификаторов; IP используется только на лету
 * для определения страны и лимита частоты (лимитер `@fastify/rate-limit`, ключ — адрес, только в памяти), в
 * суммы и журнал не попадает. Ответ всегда 204: по нему нельзя понять, засчитан ли сигнал.
 */
export function registerPublicHitCounter(app: FastifyInstance): void {
  const counters = createHitCounters();
  const budget = perMinuteBudget();
  const flush = (partial: boolean) => {
    if (counters.isEmpty()) return;
    app.log.info({ event: 'site_hits_summary', at: new Date().toISOString(), partial, ...counters.take() }, 'Aggregate public page openings');
  };
  app.post(ROUTE, { bodyLimit: BODY_LIMIT, config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (request, reply) => {
    void reply.code(204);
    if (!acceptable(request)) return reply.send();
    const body = parseBody(request.body);
    const hit = body ? toHit(body, request) : null;
    if (!hit) return reply.send();
    if (budget()) counters.add(hit); else counters.drop();
    return reply.send();
  });
  const timer = setInterval(() => flush(false), INTERVAL_MS);
  timer.unref();
  app.addHook('onClose', async () => {
    clearInterval(timer);
    flush(true);
  });
}
