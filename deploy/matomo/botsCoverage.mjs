// B906: накопительный счёт «обойдено N из M основных страниц» по роботам. Данные — из журнала приложения:
// `crawled` в 5-минутной сводке (новые пары робот × путь) и `seo_crawl_coverage_full` (полный список слота,
// раз в сутки, при старте и остановке). Пути — только из списка основных страниц. Состояние — файл coverage.json
// на de-1: перезапуск и потеря журнала его не обнуляют; пары объединяются.
import { readFileSync, existsSync, renameSync, writeFileSync } from 'node:fs';
import { addDays, botLabel, mskDay } from './botsToMatomo.mjs';

export const FULL_EVENT = 'seo_crawl_coverage_full';
export const COVERAGE_CATEGORY_PREFIX = 'Обход: ';
export const MISSING_CATEGORY_PREFIX = 'Не обойдено: ';
export const COVERED_ACTION = 'Обойдено основных страниц';
export const TOTAL_ACTION = 'Всего основных страниц';
/** Роботы, для которых всегда показываем линию и список необойдённых, даже при нуле. */
export const PRIMARY_ROBOTS = ['Googlebot', 'YandexBot', 'Bingbot'];
const PRIORITY = [...PRIMARY_ROBOTS, 'Applebot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'];

export const robotKey = (bot, kind) => `${bot}|${kind}`;
export const coverageLabel = (key) => {
  const [bot, kind] = key.split('|');
  return kind === 'header' ? `${botLabel(bot, 'na')}, адрес не проверен` : botLabel(bot, 'na');
};

export function emptyCoverage(today) {
  return { version: 1, mainPages: [], cursor: null, robots: {}, createdAt: today };
}

export function loadCoverage(path, today) {
  if (!existsSync(path)) return emptyCoverage(today);
  const value = JSON.parse(readFileSync(path, 'utf8'));
  if (value?.version !== 1 || typeof value.robots !== 'object') throw new Error('файл coverage.json повреждён');
  return value;
}

export function saveCoverage(path, coverage) {
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(coverage)}\n`, { mode: 0o600 });
  renameSync(tmp, path);
}

/** Разбирает строки журнала: дельты `crawled` и полные списки. Возвращает пары с датой и последний список страниц. */
export function parseCoverageLines(text) {
  const pairs = [];
  let mainPages = null;
  let mainPagesAt = '';
  for (const line of text.split('\n')) {
    if (!line.includes('seo_reported_bot_responses') && !line.includes(FULL_EVENT)) continue;
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      continue;
    }
    if (value?.event === FULL_EVENT && Array.isArray(value.mainPages) && Date.parse(value.at)) {
      if (value.at > mainPagesAt) {
        mainPagesAt = value.at;
        mainPages = value.mainPages.filter((p) => typeof p === 'string');
      }
      for (const pair of value.pairs ?? []) pairs.push({ ...pair, at: Date.parse(value.at) });
    } else if (value?.event === 'seo_reported_bot_responses' && Array.isArray(value.crawled)) {
      const at = Date.parse(value.endedAt ?? value.startedAt);
      for (const pair of value.crawled) pairs.push({ ...pair, at });
    }
  }
  return { pairs, mainPages };
}

const validPair = (pair) =>
  typeof pair?.bot === 'string' && typeof pair.path === 'string' && (pair.kind === 'verified' || pair.kind === 'header') && Number.isFinite(pair.at);

/** Объединяет пары в состояние: самая ранняя дата первого обхода; verified не вытесняется header. */
export function mergeCoverage(coverage, parsed, today) {
  const robots = { ...coverage.robots };
  const mainPages = parsed.mainPages ?? coverage.mainPages;
  const allowed = new Set(mainPages);
  for (const pair of parsed.pairs.filter(validPair)) {
    if (!allowed.has(pair.path)) continue;
    const key = robotKey(pair.bot, pair.kind);
    const day = mskDay(pair.at);
    const entry = robots[key] ?? { since: day, pages: {} };
    const known = entry.pages[pair.path];
    robots[key] = {
      since: day < entry.since ? day : entry.since,
      pages: { ...entry.pages, [pair.path]: known && known < day ? known : day },
    };
  }
  for (const bot of PRIMARY_ROBOTS) {
    const key = robotKey(bot, 'verified');
    if (!robots[key]) robots[key] = { since: today, pages: {} };
  }
  return { ...coverage, mainPages, robots };
}

/** События дня `day`: накопительно на конец дня, только страницы из текущего списка (убранная страница уходит из N и M). */
export function coverageEvents(coverage, day) {
  const total = coverage.mainPages.length;
  if (total === 0) return [];
  const listed = new Set(coverage.mainPages);
  const rank = (key) => {
    const index = PRIORITY.indexOf(key.split('|')[0]);
    return index === -1 ? PRIORITY.length : index;
  };
  const keys = Object.keys(coverage.robots).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const events = [];
  for (const key of keys) {
    const entry = coverage.robots[key];
    const label = coverageLabel(key);
    const crawled = Object.entries(entry.pages).filter(([path, first]) => listed.has(path) && first <= day).map(([path]) => path);
    const since = entry.since.slice(8, 10) + '.' + entry.since.slice(5, 7);
    events.push({ category: `${COVERAGE_CATEGORY_PREFIX}${label}`, action: COVERED_ACTION, name: `с ${since}`, value: crawled.length });
    events.push({ category: `${COVERAGE_CATEGORY_PREFIX}${label}`, action: TOTAL_ACTION, name: '-', value: total });
    if (PRIMARY_ROBOTS.includes(key.split('|')[0]) && key.endsWith('|verified')) {
      const seen = new Set(crawled);
      for (const path of coverage.mainPages) {
        if (!seen.has(path)) events.push({ category: `${MISSING_CATEGORY_PREFIX}${label}`, action: path, name: '-', value: 1 });
      }
    }
  }
  return events;
}

/** Начальное состояние Google из журнала Caddy: только ответы 200, пути из списка; адреса отбрасываются. */
export function googleFromCaddyLines(lines, mainPages) {
  const allowed = new Set(mainPages);
  const pages = {};
  let since = null;
  for (const line of lines) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    if (typeof entry?.ts !== 'number' || entry.status !== 200) continue;
    if (entry.request?.method && entry.request.method !== 'GET') continue;
    const day = mskDay(entry.ts * 1000);
    if (!since || day < since) since = day;
    const path = String(entry.request?.uri ?? '').split('?', 1)[0];
    if (!allowed.has(path)) continue;
    if (!pages[path] || day < pages[path]) pages[path] = day;
  }
  return { since, pages };
}

/** Подмешивает начало счёта Google (журнал Caddy с 05.11): дату начала берёт с первой записи журнала. */
export function seedGoogle(coverage, seed) {
  if (!seed.since) return coverage;
  const key = robotKey('Googlebot', 'verified');
  const entry = coverage.robots[key] ?? { since: seed.since, pages: {} };
  const pages = { ...entry.pages };
  for (const [path, day] of Object.entries(seed.pages)) pages[path] = pages[path] && pages[path] < day ? pages[path] : day;
  return { ...coverage, robots: { ...coverage.robots, [key]: { since: seed.since < entry.since ? seed.since : entry.since, pages } } };
}

export { addDays };
