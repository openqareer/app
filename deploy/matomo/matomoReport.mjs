#!/usr/bin/env node
// B864: утренняя сводка Matomo владельцу в Telegram. Запускается на de-1 (там бот; с ru-1 Telegram
// недоступен). Читает отчёты Matomo по HTTPS пользователем «только просмотр»: токен берётся из
// отдельного файла 0600 и уходит в теле POST, не в адресе и не в журнале. Только агрегаты.
// Сбой чтения — это сообщение «не получилось», а не нули.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SITE_ID = 1;
export const DASHBOARD_URL =
  'https://stats.openqareer.com/index.php?module=CoreHome&action=index&idSite=1&period=day&date=yesterday';
// Цели Matomo (см. README): 3 регистрация, 4 резюме, 7 отклик, 9 оплата.
export const FUNNEL_GOALS = [
  { id: 3, label: 'регистрация' },
  { id: 4, label: 'резюме' },
  { id: 7, label: 'отклик' },
  { id: 9, label: 'оплата' },
];

const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addDays = (iso, days) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDay(d);
};

/** Дата и день недели в Москве (0 — воскресенье) для момента `now`. */
export function moscowToday(now) {
  const shifted = new Date(now.getTime() + 3 * 3_600_000);
  return { date: isoDay(shifted), weekday: shifted.getUTCDay() };
}

/** Окна сравнения: день (вчера и тот же день неделей раньше) или неделя (пн–вс и предыдущая). */
export function reportWindows(now, mode) {
  const today = moscowToday(now).date;
  if (mode === 'week') {
    const end = addDays(today, -1);
    const start = addDays(end, -6);
    return {
      mode,
      current: { period: 'range', date: `${start},${end}`, from: start, to: end },
      previous: { period: 'range', date: `${addDays(start, -7)},${addDays(end, -7)}` },
    };
  }
  const yesterday = addDays(today, -1);
  return {
    mode: 'day',
    current: { period: 'day', date: yesterday, from: yesterday, to: yesterday },
    previous: { period: 'day', date: addDays(yesterday, -7) },
  };
}

export function reportMode(now, forced) {
  if (forced === 'day' || forced === 'week') return forced;
  return moscowToday(now).weekday === 1 ? 'week' : 'day';
}

const bulkUrl = (method, window, extra = '') =>
  `method=${method}&idSite=${SITE_ID}&period=${window.period}&date=${window.date}&format=json${extra}`;

/** Запросы одного окна: сводка визитов, источники, цели воронки. */
export function windowRequests(window) {
  return [
    bulkUrl('VisitsSummary.get', window),
    bulkUrl('Referrers.getReferrerType', window, '&language=ru'),
    ...FUNNEL_GOALS.map((goal) => bulkUrl('Goals.get', window, `&idGoal=${goal.id}`)),
  ];
}

const isFailure = (value) =>
  value === null ||
  typeof value !== 'object' ||
  (!Array.isArray(value) && value.result === 'error');

const SOURCE_LABELS = {
  'Direct Entry': 'прямые заходы',
  'Search Engines': 'поисковые системы',
  Websites: 'другие сайты',
  'Social Networks': 'соцсети',
  Campaigns: 'кампании',
  'AI Assistants': 'ИИ-ассистенты',
};
const sourceLabel = (label) => SOURCE_LABELS[String(label)] ?? String(label);

/** Разбор ответа getBulkRequest для одного окна. Любой сбой отчёта — исключение, не нули. */
export function parseWindow(parts) {
  if (parts.some(isFailure)) throw new Error('Matomo вернул ошибку на один из отчётов');
  const [summary, referrers, ...goals] = parts;
  const sources = [...referrers]
    .filter((row) => Number(row.nb_visits) > 0)
    .sort((a, b) => Number(b.nb_visits) - Number(a.nb_visits))
    .slice(0, 3)
    .map((row) => ({ label: sourceLabel(row.label), visits: Number(row.nb_visits) }));
  return {
    visits: Number(summary.nb_visits ?? 0),
    // За неделю Matomo уникальных посетителей не считает: тогда поля нет, и это «нет данных», а не ноль.
    visitors: summary.nb_uniq_visitors === undefined ? null : Number(summary.nb_uniq_visitors),
    sources,
    goals: FUNNEL_GOALS.map((goal, index) => ({
      label: goal.label,
      conversions: Number(goals[index].nb_conversions ?? 0),
    })),
  };
}

export function formatDelta(current, previous) {
  if (previous === 0) return current === 0 ? 'без изменений' : 'раньше 0';
  const pct = Math.round(((current - previous) / previous) * 100);
  return pct === 0 ? 'без изменений' : `${pct > 0 ? '+' : ''}${pct}%`;
}

const ruDate = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;

export function formatReport(windows, current, previous) {
  const title =
    windows.mode === 'week'
      ? `Matomo: неделя ${ruDate(windows.current.from)}–${ruDate(windows.current.to)}`
      : `Matomo: ${ruDate(windows.current.from)}`;
  const base = windows.mode === 'week' ? 'прошлой недели' : 'того же дня неделей раньше';
  const lines = [title];
  lines.push(
    current.visitors === null || previous.visitors === null
      ? 'Посетители: Matomo за неделю их не считает, смотрите визиты'
      : `Посетители: ${current.visitors} (${formatDelta(current.visitors, previous.visitors)} против ${base})`,
  );
  lines.push(
    `Визиты: ${current.visits} (${formatDelta(current.visits, previous.visits)}${current.visitors === null ? ` против ${base}` : ''})`,
  );
  if (current.visits === 0) lines.push('За период визитов нет.');
  lines.push(
    current.sources.length
      ? `Откуда: ${current.sources.map((s) => `${s.label} ${s.visits}`).join(', ')}`
      : 'Откуда: данных нет',
  );
  lines.push(
    `Шаги: ${current.goals
      .map((g, i) => `${g.label} ${g.conversions} (${previous.goals[i].conversions})`)
      .join(', ')}`,
  );
  lines.push(`В скобках — ${windows.mode === 'week' ? 'прошлая неделя' : 'неделей раньше'}.`);
  lines.push(DASHBOARD_URL);
  return lines.join('\n');
}

export function formatFailure(windows, reason) {
  const title =
    windows.mode === 'week'
      ? `Matomo: неделя ${ruDate(windows.current.from)}–${ruDate(windows.current.to)}`
      : `Matomo: ${ruDate(windows.current.from)}`;
  return `${title}\nСводку получить не удалось: ${reason}.\nЭто сбой чтения, а не нулевая посещаемость.\n${DASHBOARD_URL}`;
}

/** Убирает токен из любого текста перед записью в журнал или сообщение. */
export function scrub(text, secrets) {
  return secrets
    .filter(Boolean)
    .reduce((out, secret) => out.split(secret).join('<скрыто>'), String(text));
}

export async function fetchBulk(baseUrl, token, urls, fetchImpl = fetch) {
  const body = new URLSearchParams({
    module: 'API',
    method: 'API.getBulkRequest',
    format: 'json',
    token_auth: token,
  });
  urls.forEach((url, index) => body.append(`urls[${index}]`, url));
  const response = await fetchImpl(`${baseUrl}/index.php`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Matomo ответил кодом ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Matomo вернул не список отчётов');
  return data;
}

/** Собирает сводку; при любом сбое возвращает текст сбоя, не бросает. */
export async function buildMessage({ now, mode, baseUrl, token, fetchImpl }) {
  const windows = reportWindows(now, reportMode(now, mode));
  try {
    const currentUrls = windowRequests(windows.current);
    const all = await fetchBulk(
      baseUrl,
      token,
      [...currentUrls, ...windowRequests(windows.previous)],
      fetchImpl,
    );
    if (all.length !== currentUrls.length * 2)
      throw new Error('Matomo вернул неполный набор отчётов');
    const current = parseWindow(all.slice(0, currentUrls.length));
    const previous = parseWindow(all.slice(currentUrls.length));
    return { ok: true, text: formatReport(windows, current, previous) };
  } catch (error) {
    const reason = scrub(error instanceof Error ? error.message : 'неизвестная ошибка', [token]);
    return { ok: false, text: formatFailure(windows, reason) };
  }
}

export function envValue(text, name) {
  const match = text
    .split('\n')
    .filter((l) => l.startsWith(`${name}=`))
    .pop();
  if (!match) return '';
  return match.slice(name.length + 1).replace(/^(["'])(.*)\1$/u, '$2');
}

export async function sendTelegram({ botToken, chatId, text, fetchImpl = fetch }) {
  const response = await fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Telegram ответил кодом ${response.status}`);
}

async function main() {
  const args = process.argv.slice(2);
  const modeArg = args.find((a) => a.startsWith('--mode='))?.slice(7);
  const dryRun = args.includes('--dry-run');
  const tokenFile = process.env.MATOMO_REPORT_ENV ?? '/etc/openqareer/matomo-report.env';
  const appEnv = process.env.OPENQAREER_APP_ENV ?? '/etc/openqareer/openqareer.env';
  const baseUrl = process.env.MATOMO_URL ?? 'https://stats.openqareer.com';
  const token = envValue(readFileSync(tokenFile, 'utf8'), 'OPENQAREER_MATOMO_REPORT_TOKEN');
  const app = readFileSync(appEnv, 'utf8');
  const botToken = envValue(app, 'OPENQAREER_TELEGRAM_BOT_TOKEN');
  const chatId = envValue(app, 'OPENQAREER_TELEGRAM_OWNER_CHAT_ID');
  const result = token
    ? await buildMessage({ now: new Date(), mode: modeArg, baseUrl, token })
    : {
        ok: false,
        text: formatFailure(
          reportWindows(new Date(), reportMode(new Date(), modeArg)),
          'нет токена чтения Matomo',
        ),
      };
  if (dryRun || !botToken || !chatId) {
    console.log(result.text);
    if (!dryRun) {
      console.error('matomo-report: нет настроек бота, сообщение выше только в журнале');
      process.exitCode = 1;
    }
    return;
  }
  await sendTelegram({ botToken, chatId, text: result.text });
  console.log(result.ok ? 'matomo-report: sent' : 'matomo-report: failure notice sent');
  if (!result.ok) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`matomo-report: ${scrub(error instanceof Error ? error.message : error, [])}`);
    process.exitCode = 1;
  });
}
