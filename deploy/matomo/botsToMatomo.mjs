#!/usr/bin/env node
// B906: суточные суммы запросов роботов в Matomo (сайт «Роботы»). Запускается на de-1 каждые 6 часов.
// Источник — сводки приложения `seo_reported_bot_responses` в journald (робот × раздел × код ответа, раз в
// 5 минут и при остановке слота; адресов и URL в них нет). Закрытый день по Москве отправляется один раз пачкой
// событий: категория — робот, действие — раздел, имя — ответ, значение — число запросов. Токен не нужен:
// Matomo принимает отметку времени cdt без токена, если она моложе 24 часов (tracking_requests_require_
// authentication_when_custom_timestamp_newer_than = 86400). Старше — только через oqtrack.php на ru-1.
// Режимы: (без флагов) отправка; --dry-run печатает план и не пишет; --retry-day=ГГГГ-ММ-ДД повторяет день
// с оборванной отправкой (только после проверки в Matomo, что события дня не появились);
// --init-coverage [--googlebot-log=путь] один раз собирает начальное состояние обхода (Google из журнала Caddy);
// --emit-backfill=файл [--googlebot-log=путь] [--before=ГГГГ-ММ-ДД] пишет файл запросов для oqtrack.php.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);

export const REPORT_EVENT = 'seo_reported_bot_responses';
export const SEND_WINDOW_SECONDS = 85_800; // 24 ч минус 10 минут запаса
export const LOOKBACK_DAYS = 3;
export const SITE_URL = 'https://openqareer.com/';
// Matomo отбрасывает запросы с ботовым User-Agent; сами запросы шлёт скрипт, поэтому UA задан явно.
export const TRACKER_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

export const BOT_LABELS = {
  Googlebot: 'Google',
  'Google-Extended': 'Google (ИИ)',
  YandexBot: 'Яндекс',
  YandexAdditional: 'Яндекс (ИИ)',
  Bingbot: 'Bing',
  Applebot: 'Apple',
  GPTBot: 'ChatGPT (обучение)',
  'OAI-SearchBot': 'ChatGPT (поиск)',
  'ChatGPT-User': 'ChatGPT (по запросу человека)',
  ClaudeBot: 'Claude (сбор)',
  'Claude-SearchBot': 'Claude (поиск)',
  'Claude-User': 'Claude (по запросу человека)',
  PerplexityBot: 'Perplexity (поиск)',
  'Perplexity-User': 'Perplexity (по запросу человека)',
  other: 'Прочие роботы',
  ambiguous: 'Прочие роботы',
};

const SURFACE_GROUPS = {
  home: 'Главная',
  blog_index: 'Блог',
  blog_post: 'Блог',
  guides_index: 'Гайды',
  guide: 'Гайды',
  country_fit: 'Инструменты',
  relocation: 'Инструменты',
  resume_builder: 'Инструменты',
  tool: 'Инструменты',
  vacancy_directory: 'Списки вакансий',
  vacancy_city: 'Списки вакансий',
  vacancy_city_role: 'Списки вакансий',
  vacancy_job: 'Карточки вакансий',
  sitemap: 'Карта сайта',
  sitemap_shard: 'Карта сайта',
  robots: 'robots.txt',
  llms: 'llms.txt',
  llms_full: 'llms.txt',
  salary_directory: 'Зарплаты',
  salary_role: 'Зарплаты',
};
const OTHER_SURFACE = 'Прочие страницы';

const STATUS_LABELS = {
  200: 'открылась',
  '2xx': 'открылась',
  '3xx': 'переадресация',
  404: 'нет такой',
  410: 'удалена',
  '4xx': 'отказ (4xx)',
  502: 'ошибка сервера',
  '5xx': 'ошибка сервера',
};
const OTHER_STATUS = 'другое';
export const OVERFLOW_CATEGORY = 'Служебное';
export const OVERFLOW_ACTION = 'не учтено: переполнение счётчика';

export const botLabel = (bot, verified) => {
  const label = BOT_LABELS[bot] ?? 'Прочие роботы';
  return verified === 'no' ? `${label}, не подтверждён по адресу` : label;
};
export const surfaceGroup = (surface) => SURFACE_GROUPS[surface] ?? OTHER_SURFACE;
export const statusLabel = (status) => STATUS_LABELS[status] ?? OTHER_STATUS;

const pad = (n) => String(n).padStart(2, '0');
const MSK_OFFSET_MS = 3 * 3_600_000;

/** Календарный день по Москве для момента в миллисекундах. */
export function mskDay(ms) {
  const d = new Date(ms + MSK_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
/** Unix-секунда начала дня (00:00 МСК). */
export function mskDayStart(day) {
  return Date.parse(`${day}T00:00:00Z`) / 1000 - 3 * 3600;
}
export const addDays = (day, n) => mskDay((mskDayStart(day) + n * 86_400) * 1000);
/** Отметка времени событий дня: 23:00 МСК; события идут с шагом в секунду до 23:59. */
export const dayEventBase = (day) => mskDayStart(day) + 23 * 3600;

/** Разбирает вывод journalctl -o cat: берёт только сводки роботов, битые строки пропускает. */
export function parseJournal(text) {
  const reports = [];
  for (const line of text.split('\n')) {
    if (!line.includes(REPORT_EVENT)) continue;
    try {
      const value = JSON.parse(line);
      if (value?.event === REPORT_EVENT && Array.isArray(value.buckets) && value.startedAt) reports.push(value);
    } catch {
      // строка журнала не JSON: пропускаем
    }
  }
  return reports;
}

/** Складывает сводки по дням (по началу окна, МСК); два слота и перезапуски суммируются. */
export function aggregateReports(reports) {
  const days = new Map();
  for (const report of reports) {
    const started = Date.parse(report.startedAt);
    if (!Number.isFinite(started)) continue;
    const day = mskDay(started);
    const entry = days.get(day) ?? { counts: new Map(), overflow: 0, reports: 0 };
    entry.reports += 1;
    entry.overflow += Number(report.overflowResponses) || 0;
    for (const bucket of report.buckets) {
      const count = Number(bucket.count);
      if (!Number.isFinite(count) || count <= 0) continue;
      const key = [
        botLabel(bucket.bot, bucket.verified ?? 'na'),
        surfaceGroup(bucket.surface),
        statusLabel(String(bucket.status)),
      ].join('\u0000');
      entry.counts.set(key, (entry.counts.get(key) ?? 0) + count);
    }
    days.set(day, entry);
  }
  return days;
}

/** События дня: стабильный порядок, без нулей. */
export function dayEvents(entry) {
  const events = [...entry.counts.entries()]
    .map(([key, value]) => {
      const [category, action, name] = key.split('\u0000');
      return { category, action, name, value };
    })
    .sort((a, b) => a.category.localeCompare(b.category, 'ru') || a.action.localeCompare(b.action, 'ru') || a.name.localeCompare(b.name, 'ru'));
  if (entry.overflow > 0) events.push({ category: OVERFLOW_CATEGORY, action: OVERFLOW_ACTION, name: '-', value: entry.overflow });
  return events;
}

const visitorId = (category) => createHash('sha256').update(`oq-robots:${category}`).digest('hex').slice(0, 16);

/** Параметры трекера для одного события; идентификатор посетителя — на робота, адреса нет. */
export function trackerParams({ idSite, day, event, index }) {
  return {
    idsite: String(idSite),
    rec: '1',
    apiv: '1',
    url: SITE_URL,
    ua: TRACKER_UA,
    _id: visitorId(event.category),
    e_c: event.category,
    e_a: event.action,
    e_n: event.name,
    e_v: String(event.value),
    cdt: String(dayEventBase(day) + index),
  };
}

export const toQuery = (params) => `?${new URLSearchParams(params).toString()}`;

export function buildRequests({ idSite, day, events }) {
  return events.map((event, index) => trackerParams({ idSite, day, event, index }));
}

/** Какие дни отправлять, какие потеряны, какие требуют ручного решения. Чистая функция. */
export function planDays({ state, now, firstDay }) {
  const today = mskDay(now.getTime());
  const send = [];
  const warnings = [];
  const missed = [];
  for (let back = LOOKBACK_DAYS; back >= 1; back -= 1) {
    const day = addDays(today, -back);
    if (day < firstDay) continue;
    const known = state.days[day];
    if (known?.status === 'sent' || known?.status === 'missed') continue;
    if (known?.status === 'sending') {
      warnings.push(`день ${day}: прошлая отправка оборвалась, итог неизвестен; повторно не отправляю. Проверьте события дня в Matomo и при пустом дне запустите с --retry-day=${day}`);
      continue;
    }
    const age = now.getTime() / 1000 - dayEventBase(day);
    if (age >= SEND_WINDOW_SECONDS) {
      missed.push(day);
      warnings.push(`день ${day}: окно отправки без токена (24 ч) закрыто, день не отправлен; нужен разовый прогон oqtrack.php на ru-1`);
      continue;
    }
    send.push(day);
  }
  return { send, missed, warnings };
}

export function emptyState(firstDay) {
  return { version: 1, firstDay, days: {} };
}

export function loadState(path, now, firstDayArg) {
  if (existsSync(path)) {
    const state = JSON.parse(readFileSync(path, 'utf8'));
    if (state?.version !== 1 || typeof state.days !== 'object') throw new Error('файл состояния повреждён');
    return state;
  }
  return emptyState(firstDayArg ?? addDays(mskDay(now.getTime()), -1));
}

export function saveState(path, state) {
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
  renameSync(tmp, path);
}

const NOT_SENT_CODES = new Set(['ENOTFOUND', 'ECONNREFUSED', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH']);

/**
 * Пачка в matomo.php. Итог: 'sent' — принято всё; 'unsent' — до сервера запрос не дошёл
 * (разрешено повторить); 'unknown' — Matomo мог принять часть или всё.
 */
export async function sendBulk({ baseUrl, requests, fetchImpl = fetch }) {
  let response;
  try {
    response = await fetchImpl(`${baseUrl}/matomo.php`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ requests: requests.map(toQuery) }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    const code = error?.cause?.code ?? error?.code;
    return NOT_SENT_CODES.has(code)
      ? { outcome: 'unsent', detail: `нет соединения (${code})` }
      : { outcome: 'unknown', detail: `сбой запроса: ${error instanceof Error ? error.message : 'неизвестно'}` };
  }
  let body = null;
  try {
    body = await response.json();
  } catch {
    // ответ не JSON
  }
  if (response.ok && body?.status === 'success' && body.tracked === requests.length && !(body.invalid > 0)) {
    return { outcome: 'sent', detail: `принято ${body.tracked}` };
  }
  return { outcome: 'unknown', detail: `код ${response.status}, принято ${body?.tracked ?? '?'}, отклонено ${body?.invalid ?? '?'} из ${requests.length}` };
}

export async function readJournal(sinceIso) {
  const { stdout } = await run(
    'journalctl',
    ['-u', 'openqareer-static@*.service', '--since', sinceIso, '-o', 'cat', '--no-pager', `--grep=seo_(reported_bot_responses|crawl_coverage_full)|site_hits_summary`],
    { maxBuffer: 256 * 1024 * 1024, timeout: 5 * 60_000 },
  );
  return stdout;
}

/** Разбор журнала Caddy по Googlebot: только дни до `before`, в тех же подписях. Адреса не сохраняются. */
export function surfaceOfPath(path) {
  const p = path.split('?', 1)[0];
  const fixed = {
    '/': 'home', '/robots.txt': 'robots', '/llms.txt': 'llms', '/llms-full.txt': 'llms_full', '/sitemap.xml': 'sitemap',
    '/vacancies': 'vacancy_directory', '/salaries': 'salary_directory', '/blog': 'blog_index', '/guides': 'guides_index',
    '/tools/country-fit': 'country_fit', '/tools/relocation': 'relocation', '/tools/resume': 'resume_builder',
  }[p];
  if (fixed) return fixed;
  if (/^\/sitemaps\/[a-z0-9-]+\.xml$/u.test(p)) return 'sitemap_shard';
  if (/^\/vacancies\/job\/[a-z0-9-]+$/u.test(p)) return 'vacancy_job';
  if (/^\/vacancies\/[a-z0-9-]+\/[a-z0-9-]+$/u.test(p)) return 'vacancy_city_role';
  if (/^\/vacancies\/[a-z0-9-]+$/u.test(p)) return 'vacancy_city';
  if (/^\/salaries\/[a-z0-9-]+$/u.test(p)) return 'salary_role';
  if (/^\/blog\/[a-z0-9-]+$/u.test(p)) return 'blog_post';
  if (/^\/guides\/[a-z0-9-]+$/u.test(p)) return 'guide';
  if (/^\/tools\/[a-z0-9-]+$/u.test(p)) return 'tool';
  return null;
}

export function statusKey(status) {
  if (status === 200 || status === 404 || status === 410 || status === 502) return String(status);
  if (status >= 200 && status < 600) return `${Math.floor(status / 100)}xx`;
  return 'other';
}

/** Строки журнала Caddy → сводки того же вида, что пишет приложение (по дню; адрес отбрасывается сразу). */
export function reportsFromCaddyLines(lines, { before }) {
  const perDay = new Map();
  for (const line of lines) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    const uri = entry?.request?.uri;
    if (typeof uri !== 'string' || typeof entry.ts !== 'number') continue;
    if (entry.request.method && entry.request.method !== 'GET' && entry.request.method !== 'HEAD') continue;
    const day = mskDay(entry.ts * 1000);
    if (day >= before) continue;
    const surface = surfaceOfPath(uri);
    if (!surface) continue;
    const key = `${surface}\u0000${statusKey(Number(entry.status))}`;
    const counts = perDay.get(day) ?? new Map();
    counts.set(key, (counts.get(key) ?? 0) + 1);
    perDay.set(day, counts);
  }
  return [...perDay.entries()].map(([day, counts]) => ({
    event: REPORT_EVENT,
    startedAt: `${day}T12:00:00+03:00`,
    overflowResponses: 0,
    buckets: [...counts.entries()].map(([key, count]) => {
      const [surface, status] = key.split('\u0000');
      return { bot: 'Googlebot', surface, status, verified: 'yes', count };
    }),
  }));
}

/**
 * Файл запросов для oqtrack.php: дни до `before`. Для дней, где есть журнал приложения, берётся он, а
 * Googlebot из журнала Caddy не добавляется (иначе будет двойной счёт).
 */
export function buildBackfill({ idSite, journalReports, caddyReports, before }) {
  const fromJournal = aggregateReports(journalReports.filter((r) => mskDay(Date.parse(r.startedAt)) < before));
  const fromCaddy = aggregateReports(caddyReports);
  const days = new Map(fromJournal);
  for (const [day, entry] of fromCaddy) if (!days.has(day)) days.set(day, entry);
  return [...days.keys()]
    .sort()
    .map((day) => ({ day, requests: buildRequests({ idSite, day, events: dayEvents(days.get(day)) }) }));
}

async function readLines(path) {
  const lines = [];
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) lines.push(line);
  return lines;
}

const arg = (name) => process.argv.slice(2).find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1);
const flag = (name) => process.argv.slice(2).includes(name);

export function envValue(text, name) {
  const match = text.split('\n').filter((l) => l.startsWith(`${name}=`)).pop();
  return match ? match.slice(name.length + 1).replace(/^(["'])(.*)\1$/u, '$2') : '';
}

async function emitBackfill(idSite) {
  const before = arg('--before') ?? mskDay(Date.now());
  const out = arg('--emit-backfill');
  const logPath = arg('--googlebot-log');
  const since = arg('--journal-since') ?? '-4 days';
  const journalReports = flag('--no-journal') ? [] : parseJournal(await readJournal(since));
  const caddyReports = logPath ? reportsFromCaddyLines(await readLines(logPath), { before }) : [];
  const days = buildBackfill({ idSite, journalReports, caddyReports, before });
  writeFileSync(out, JSON.stringify(days), { mode: 0o600 });
  const total = days.reduce((sum, d) => sum + d.requests.length, 0);
  console.log(`bots-matomo: файл ${out}: дней ${days.length}, событий ${total}, до ${before} (не включая)`);
}

const dirOf = () => process.env.STATE_DIRECTORY ?? '/var/lib/openqareer-bots-matomo';

/** Журнал за период: суммы по дням для отправки и пары обхода для накопительного состояния. */
async function updateCoverage({ now, sinceEpoch, dryRun, googlebotLog }) {
  const cov = await import('./botsCoverage.mjs');
  const path = process.env.BOTS_COVERAGE_FILE ?? `${dirOf()}/coverage.json`;
  const today = mskDay(now.getTime());
  let coverage = cov.loadCoverage(path, today);
  // Не позже курсора прошлого запуска (с запасом 10 минут): пропущенные запуски не теряют новые пары.
  const fromCursor = coverage.cursor ? Math.floor(Date.parse(coverage.cursor) / 1000) - 600 : sinceEpoch;
  const text = await readJournal(`@${Math.min(sinceEpoch, fromCursor)}`);
  coverage = cov.mergeCoverage(coverage, cov.parseCoverageLines(text), today);
  if (googlebotLog) {
    const seed = cov.googleFromCaddyLines(await readLines(googlebotLog), coverage.mainPages);
    coverage = cov.seedGoogle(coverage, seed);
    console.log(`bots-matomo: Google из журнала Caddy: с ${seed.since}, страниц с ответом 200: ${Object.keys(seed.pages).length}`);
  }
  coverage = { ...coverage, cursor: now.toISOString() };
  if (!dryRun) cov.saveCoverage(path, coverage);
  return { cov, coverage, text };
}

async function main() {
  const idSite = Number(process.env.MATOMO_ROBOTS_SITE_ID ?? '');
  if (!Number.isInteger(idSite) || idSite <= 0) throw new Error('не задан MATOMO_ROBOTS_SITE_ID');
  if (arg('--emit-backfill')) return emitBackfill(idSite);

  const now = new Date();
  const dryRun = flag('--dry-run');
  const statePath = process.env.BOTS_STATE_FILE ?? `${dirOf()}/state.json`;
  const baseUrl = process.env.MATOMO_URL ?? 'https://stats.openqareer.com';

  if (flag('--init-coverage')) {
    const { coverage } = await updateCoverage({ now, sinceEpoch: Math.floor(now.getTime() / 1000) - 4 * 86_400, dryRun, googlebotLog: arg('--googlebot-log') });
    for (const [key, entry] of Object.entries(coverage.robots)) {
      console.log(`bots-matomo: ${key}: с ${entry.since}, обойдено ${Object.keys(entry.pages).length} из ${coverage.mainPages.length}`);
    }
    return;
  }

  const state = loadState(statePath, now, arg('--first-day'));
  const retry = arg('--retry-day');
  if (retry) {
    if (state.days[retry]?.status !== 'sending') throw new Error(`день ${retry} не в состоянии «отправляю»`);
    delete state.days[retry];
  }
  const plan = planDays({ state, now, firstDay: state.firstDay });
  for (const day of plan.missed) state.days[day] = { status: 'missed', at: now.toISOString() };
  for (const warning of plan.warnings) console.error(`bots-matomo: ВНИМАНИЕ ${warning}`);
  let failed = plan.warnings.length > 0;

  // Один проход по журналу: обход накапливается каждый запуск, дни читаются, только если есть что отправлять.
  const sinceEpoch = plan.send[0] ? mskDayStart(plan.send[0]) : Math.floor(now.getTime() / 1000) - 7 * 3600;
  const { cov, coverage, text } = await updateCoverage({ now, sinceEpoch, dryRun });
  if (plan.send.length > 0) {
    const days = aggregateReports(parseJournal(text));
    const people = await import('./botsPeople.mjs');
    const peopleDays = people.aggregateHits(people.parseHitLines(text));
    for (const day of plan.send) {
      const entry = days.get(day);
      if (!entry) console.error(`bots-matomo: ВНИМАНИЕ день ${day}: в журнале нет сводок роботов (журнал мог ротироваться)`);
      const events = [...(entry ? dayEvents(entry) : []), ...cov.coverageEvents(coverage, day), ...people.hitEvents(peopleDays.get(day))];
      if (dryRun) {
        console.log(`bots-matomo: [dry-run] день ${day}: событий ${events.length}, запросов роботов ${events.filter((e) => !e.category.startsWith('Обход') && !e.category.startsWith('Не обойдено') && e.category !== OVERFLOW_CATEGORY && !e.category.startsWith('Люди')).reduce((s, e) => s + e.value, 0)}`);
        continue;
      }
      if (events.length === 0) {
        state.days[day] = { status: 'sent', at: now.toISOString(), events: 0 };
        saveState(statePath, state);
        continue;
      }
      state.days[day] = { status: 'sending', at: now.toISOString(), events: events.length };
      saveState(statePath, state);
      const result = await sendBulk({ baseUrl, requests: buildRequests({ idSite, day, events }) });
      if (result.outcome === 'sent') {
        state.days[day] = { status: 'sent', at: new Date().toISOString(), events: events.length };
        console.log(`bots-matomo: день ${day} отправлен, событий ${events.length}`);
      } else if (result.outcome === 'unsent') {
        delete state.days[day];
        console.error(`bots-matomo: день ${day} не отправлен (${result.detail}); повтор при следующем запуске`);
        failed = true;
      } else {
        console.error(`bots-matomo: ВНИМАНИЕ день ${day}: итог отправки неизвестен (${result.detail}); автоматически не повторяю`);
        failed = true;
      }
      saveState(statePath, state);
    }
  }
  if (!dryRun) saveState(statePath, state);
  if (failed) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`bots-matomo: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  });
}
