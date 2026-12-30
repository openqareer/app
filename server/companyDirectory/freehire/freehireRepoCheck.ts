/**
 * B644: boards imported from the freehire repo are checked one by one through the
 * provider's public API (no model). A board with jobs becomes the company's ATS
 * pair in `company_directory`, which is what puts it into polling; the daily cap
 * keeps the polled set growing in portions.
 */
import type { DatabaseSync } from 'node:sqlite';
import { boardJobs, PROVIDER_NAMES, type DiscoveredProvider } from '../siteDiscovery/atsBoards';

const CHECK_TABLE = `CREATE TABLE IF NOT EXISTS freehire_repo_check (
  placement_id TEXT PRIMARY KEY,
  jobs INTEGER NOT NULL,
  checked_at INTEGER NOT NULL
) STRICT`;

export type JobsCounter = (provider: string, slug: string) => Promise<number>;

const EXTRA_PROVIDERS = ['workday', 'bamboohr'] as const;
const CHECKED_PROVIDERS: readonly string[] = [...PROVIDER_NAMES, ...EXTRA_PROVIDERS];
const WORKDAY_SLUG = /^([a-z0-9-]+)\/(wd\d+)\/([A-Za-z0-9_-]+)$/i;

async function jsonOf(response: Response): Promise<Record<string, unknown> | undefined> {
  if (response.status !== 200) return undefined;
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

/** Workday CXS search: `total` of the board; -1 when it does not answer. */
export async function workdayJobs(slug: string, fetchImpl: typeof fetch): Promise<number> {
  const match = WORKDAY_SLUG.exec(slug);
  if (!match) return -1;
  const [, tenant, wd, site] = match;
  try {
    const body = await jsonOf(
      await fetchImpl(`https://${tenant}.${wd}.myworkdayjobs.com/wday/cxs/${tenant}/${site}/jobs`, {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify({ appliedFacets: {}, limit: 1, offset: 0, searchText: '' }),
        signal: AbortSignal.timeout(12_000),
      }),
    );
    return typeof body?.total === 'number' ? body.total : -1;
  } catch {
    return -1;
  }
}

/** BambooHR careers list: number of `result` rows; -1 when it does not answer. */
export async function bamboohrJobs(slug: string, fetchImpl: typeof fetch): Promise<number> {
  if (!/^[\w-]{2,80}$/.test(slug)) return -1;
  try {
    const body = await jsonOf(
      await fetchImpl(`https://${slug}.bamboohr.com/careers/list`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) }),
    );
    return Array.isArray(body?.result) ? body.result.length : -1;
  } catch {
    return -1;
  }
}

export function publicApiCounter(fetchImpl: typeof fetch): JobsCounter {
  return (provider, slug) => {
    if (provider === 'workday') return workdayJobs(slug, fetchImpl);
    if (provider === 'bamboohr') return bamboohrJobs(slug, fetchImpl);
    return boardJobs({ provider: provider as DiscoveredProvider, slug }, fetchImpl);
  };
}

interface Pending {
  placement_id: string;
  company_key: string;
  provider: string;
  slug: string;
}

export function confirmedToday(database: DatabaseSync, nowMs: number): number {
  database.exec(CHECK_TABLE);
  const dayStart = nowMs - (nowMs % 86_400_000);
  const row = database.prepare('SELECT count(*) AS n FROM freehire_repo_check WHERE jobs > 0 AND checked_at >= ?').get(dayStart) as { n: number };
  return row.n;
}

const FULL_PASS_EVERY_MS = 24 * 3_600_000;
/** Проход с начала: когда начат, докуда дошёл ключ, закончен ли. Хранится в базе, перезапуск его не теряет. */
const PASS_TABLE =
  'CREATE TABLE IF NOT EXISTS freehire_repo_pass (id INTEGER PRIMARY KEY CHECK (id = 1), started_at INTEGER NOT NULL, cursor TEXT NOT NULL, done INTEGER NOT NULL)';

/**
 * B878: ключ доски всегда начинается с `ats:` (`recordCompanyPlacements`). Без верхней границы запрос после
 * последней проверенной доски перебирал весь хвост таблицы — сайты, LinkedIn — около 3 с раз в полчаса.
 */
function pendingFrom(database: DatabaseSync, after: string, limit: number): readonly Pending[] {
  const providers = CHECKED_PROVIDERS.map((p) => `'${p}'`).join(',');
  return database
    .prepare(
      `SELECT p.placement_id, p.company_key, p.provider, p.slug FROM company_placement p
        WHERE p.placement_id > ? AND p.placement_id < 'ats;' AND p.discovered_by = 'freehire' AND p.type = 'ats' AND p.company_key IS NOT NULL
          AND p.provider IN (${providers})
          AND NOT EXISTS (SELECT 1 FROM freehire_repo_check c WHERE c.placement_id = p.placement_id)
        ORDER BY p.placement_id LIMIT ?`,
    )
    .all(after, limit) as unknown as Pending[];
}

/**
 * B901 21.12: проверка идёт по placement_id, и каждый вызов заново проходил весь уже проверенный префикс
 * (NOT EXISTS по каждой строке, 38,7 с одним вызовом на проде, время растёт с каждой проверкой).
 * Теперь с наибольшего проверенного ключа (максимум по первичному ключу, мгновенно). Размещения с меньшим
 * ключом ловит проход с начала до конца порциями по `limit`: курсор в `freehire_repo_pass`, новый проход
 * начинается раз в сутки; первый после выкатки не сразу, а через сутки.
 */
function pending(database: DatabaseSync, limit: number, nowMs: number): readonly Pending[] {
  const last = database.prepare('SELECT max(placement_id) AS id FROM freehire_repo_check').get() as { id: string | null };
  const ahead = pendingFrom(database, last.id ?? '', limit);
  if (ahead.length > 0 || last.id === null) return ahead;
  database.exec(PASS_TABLE);
  const pass = database.prepare('SELECT started_at AS startedAt, cursor, done FROM freehire_repo_pass WHERE id = 1').get() as
    | { startedAt: number; cursor: string; done: number }
    | undefined;
  const save = database.prepare(
    `INSERT INTO freehire_repo_pass (id, started_at, cursor, done) VALUES (1, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET started_at = excluded.started_at, cursor = excluded.cursor, done = excluded.done`,
  );
  if (pass === undefined) {
    save.run(nowMs, '', 1);
    return ahead;
  }
  if (pass.done === 1) {
    if (nowMs - pass.startedAt < FULL_PASS_EVERY_MS) return ahead;
    save.run(nowMs, '', 0);
    return pending(database, limit, nowMs);
  }
  const rows = pendingFrom(database, pass.cursor, limit);
  const finished = rows.length < limit;
  save.run(pass.startedAt, rows.length > 0 ? rows[rows.length - 1]!.placement_id : pass.cursor, finished ? 1 : 0);
  return rows;
}

export interface CheckTotals {
  readonly checked: number;
  readonly withJobs: number;
  readonly dead: number;
  readonly promoted: number;
}

/** Checks up to `limit` boards; stops early once today's confirmations reach `dailyCap`. */
export async function checkRepoBoards(
  database: DatabaseSync,
  count: JobsCounter,
  limit: number,
  dailyCap: number,
  now: () => number = Date.now,
): Promise<CheckTotals> {
  database.exec(CHECK_TABLE);
  if (confirmedToday(database, now()) >= dailyCap) return { checked: 0, withJobs: 0, dead: 0, promoted: 0 };
  const save = database.prepare('INSERT OR REPLACE INTO freehire_repo_check (placement_id, jobs, checked_at) VALUES (?, ?, ?)');
  const promote = database.prepare(
    `UPDATE company_directory SET ats_provider = ?, ats_slug = ?, source_type = 'ats_direct', updated_at = ?,
       evidence = json_patch(COALESCE(evidence, '{}'), ?)
     WHERE company_key = ? AND ats_provider IS NULL AND status = 'active'`,
  );
  let withJobs = 0;
  let dead = 0;
  let promoted = 0;
  const rows = pending(database, limit, now());
  for (const row of rows) {
    const jobs = await count(row.provider, row.slug);
    const at = now();
    save.run(row.placement_id, jobs, at);
    if (jobs < 0) dead += 1;
    if (jobs <= 0) continue;
    withJobs += 1;
    const day = new Date(at).toISOString().slice(0, 10);
    const evidence = JSON.stringify({ ats: { value: `${row.provider}:${row.slug}`, how: `freehire repo board; public API listed ${jobs} jobs on ${day}`, confirmed: true } });
    promoted += Number(promote.run(row.provider, row.slug, new Date(at).toISOString(), evidence, row.company_key).changes);
  }
  return { checked: rows.length, withJobs, dead, promoted };
}
