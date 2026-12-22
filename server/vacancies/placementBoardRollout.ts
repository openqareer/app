import type { DatabaseSync } from 'node:sqlite';
import type { DirectoryCompany } from './companyDirectorySources';
import { ATS_PROVIDERS } from './atsBoardAdapters';
import {
  SITE_BOARD_FINGERPRINT,
  SITE_BOARD_NOT_SWITCHED_OFF,
  SITE_BOARD_PLACEMENTS,
  admittedSiteBoards,
  isOwnSourceId,
} from './verifiedSiteBoards';

/** FreeHire family readers can be canaried from exact company-to-board evidence while readiness is pending. */
const FREEHIRE_FAMILY_PROVIDER_LIST = [
  'deel',
  'hrsmart',
  'humanbit',
  'huntflow',
  'inploi',
  'intervieweb',
  'ismartrecruit',
  'northstone',
  'peoplesoft',
  'prospective',
  'rapyd',
  'scalis',
  'selfrecruit',
] as const;
const FREEHIRE_FAMILY_PROVIDERS: ReadonlySet<string> = new Set(FREEHIRE_FAMILY_PROVIDER_LIST);

/**
 * B646-5: exact placements enter bounded daily batches. FreeHire family readers
 * may be canaried while readiness is pending because ownership is exact and the
 * reader targets the exact tenant endpoint. Contracts marked `robots_forbidden`
 * stay out of rollout (Paycom is allowed by the owner, B805); ADP MyJobs remains
 * unregistered.
 */
export const PLACEMENT_ROLLOUT_PROVIDERS = ATS_PROVIDERS.filter(
  (provider) =>
    provider.crawlPermission === 'allowed' &&
    (provider.adapterReadiness !== 'pending' || FREEHIRE_FAMILY_PROVIDERS.has(provider.provider)),
).map((provider) => provider.provider);
export const PLACEMENT_ROLLOUT_START_MS = Date.UTC(2026, 10, 11);
export const PLACEMENT_BOARDS_PER_DAY = 300;

export function admittedPlacementBoards(nowMs: number): number {
  const days = Math.floor((nowMs - PLACEMENT_ROLLOUT_START_MS) / 86_400_000);
  return days < 0 ? 0 : (days + 1) * PLACEMENT_BOARDS_PER_DAY;
}

/** Already polled in production before verifiedImport existed; the old admission rule stays. */
const LEGACY_PROVIDERS: ReadonlySet<string> = new Set(['paylocity', 'join']);
const LEGACY_PLACEMENTS = `SELECT p.company_key,
    COALESCE(d.company_name, p.company_key) AS company_name, d.evidence AS company_evidence,
    p.provider, p.slug
  FROM company_placement p LEFT JOIN company_directory d ON d.company_key = p.company_key
  WHERE p.type = 'ats' AND p.provider = ? AND p.slug IS NOT NULL AND p.slug != ''
  ORDER BY p.placement_id LIMIT ?`;

/** Public-endpoint providers whose source ownership must be tied to an exact board. */
const VERIFIED_IMPORT_PROVIDERS: readonly string[] = ['gem', 'rippling', 'avature', 'mokahr'];

/**
 * PR #1525 providers share one global ramp (not per provider): about 132k
 * placements wait on a 4-vCPU host, so they enter at a bounded daily total.
 */
export const NEW_PROVIDER_ROLLOUT_START_MS = Date.UTC(2026, 11, 7);
export const NEW_PROVIDER_BOARDS_PER_DAY = 2_000;
export const NEW_BOARDS_PER_DAY_ENV = 'OPENQAREER_PLACEMENT_NEW_BOARDS_PER_DAY';

/** Env override; 0 switches the new providers off. Anything unparsable fails closed to 0. */
export function newBoardsPerDay(env: NodeJS.ProcessEnv = process.env): number {
  const raw = env[NEW_BOARDS_PER_DAY_ENV]?.trim();
  if (raw === undefined || raw === '') return NEW_PROVIDER_BOARDS_PER_DAY;
  return /^\d{1,7}$/.test(raw) ? Number(raw) : 0;
}

export function admittedNewProviderBoards(nowMs: number, perDay: number): number {
  const days = Math.floor((nowMs - NEW_PROVIDER_ROLLOUT_START_MS) / 86_400_000);
  return days < 0 || perDay <= 0 ? 0 : (days + 1) * perDay;
}

const NEW_PROVIDER_PLACEMENTS = `SELECT p.company_key, d.company_name, d.evidence AS company_evidence,
    d.careers_url, p.provider, p.slug, p.url
  FROM company_placement p JOIN company_directory d ON d.company_key = p.company_key
  WHERE p.type = 'ats' AND p.slug IS NOT NULL AND p.slug != ''
    AND (d.status = 'active' OR (d.status = 'dormant' AND p.discovered_by = 'freehire'))
    AND length(trim(d.company_name)) > 1
    -- A short tenant already owns this feed. Never reassign it through a full-host alias.
    AND NOT (p.provider = 'teamtailor' AND p.slug LIKE '%.teamtailor.com' AND EXISTS (
      SELECT 1 FROM company_placement canonical
      WHERE canonical.placement_id = 'ats:teamtailor:' || substr(p.slug, 1, length(p.slug) - length('.teamtailor.com'))
        AND canonical.type = 'ats'
    ))
    AND p.provider IN (SELECT value FROM json_each(?))
    AND (
      (p.source_id = 'ats-' || p.provider || '-' || p.slug
        AND (p.provider NOT IN (SELECT value FROM json_each(?)) OR p.discovered_by = 'freehire' OR (
          CASE WHEN json_valid(p.evidence) THEN json_type(p.evidence,'$.verifiedImport') END = 'object'
          AND CASE WHEN json_valid(p.evidence) THEN json_extract(p.evidence,'$.verifiedImport.sourceId') END = p.source_id
          AND CASE WHEN json_valid(p.evidence) THEN json_extract(p.evidence,'$.verifiedImport.provider') END = p.provider
          AND CASE WHEN json_valid(p.evidence) THEN json_extract(p.evidence,'$.verifiedImport.slug') END = p.slug
        ) OR EXISTS (
          SELECT 1 FROM json_each(CASE WHEN json_valid(d.evidence) THEN d.evidence ELSE '{}' END,
                                  '$.freehireCandidate.boards') AS b
           WHERE lower(json_extract(b.value,'$.provider')) = lower(p.provider)
             AND lower(json_extract(b.value,'$.slug')) = lower(p.slug)
        )))
      OR (p.source_id IS NULL AND p.discovered_by = 'freehire')
    )
  ORDER BY CASE WHEN p.provider IN (SELECT value FROM json_each(?)) THEN 0 ELSE 1 END,
    CASE WHEN p.discovered_by = 'freehire' THEN 0 ELSE 1 END,
    p.updated_at DESC, p.placement_id LIMIT ?`;

interface PlacementRow {
  company_key: string;
  company_name: string;
  company_evidence: string | null;
  careers_url?: string | null;
  provider: string;
  slug: string;
  url?: string | null;
}

function toCompany(row: PlacementRow): DirectoryCompany {
  return {
    companyKey: row.company_key,
    companyName: row.company_name,
    evidence: row.company_evidence,
    websiteUrl: null,
    careersUrl: row.careers_url ?? null,
    atsPublicUrl: row.url ?? null,
    exactAtsSourceEvidence: true,
    linkedinOrgId: null,
    atsProvider: row.provider,
    atsSlug: row.slug,
  };
}

/** Только чтение: допущенные на сегодня доски, порядок по ключу места — партия не плавает. */
export function readRolloutPlacementBoards(
  database: DatabaseSync,
  nowMs: number,
  env: NodeJS.ProcessEnv = process.env,
): readonly DirectoryCompany[] {
  const table = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'company_placement'")
    .get();
  if (!table) return [];
  const legacyLimit = admittedPlacementBoards(nowMs);
  const legacy =
    legacyLimit === 0
      ? []
      : PLACEMENT_ROLLOUT_PROVIDERS.filter((provider) => LEGACY_PROVIDERS.has(provider)).flatMap(
          (provider) =>
            (
              database
                .prepare(LEGACY_PLACEMENTS)
                .all(provider, legacyLimit) as unknown as PlacementRow[]
            ).map(toCompany),
        );
  const newLimit = admittedNewProviderBoards(nowMs, newBoardsPerDay(env));
  if (newLimit === 0) return legacy;
  const newProviders = PLACEMENT_ROLLOUT_PROVIDERS.filter(
    (provider) => !LEGACY_PROVIDERS.has(provider),
  );
  const fresh = database
    .prepare(NEW_PROVIDER_PLACEMENTS)
    .all(
      JSON.stringify(newProviders),
      JSON.stringify(VERIFIED_IMPORT_PROVIDERS),
      JSON.stringify(FREEHIRE_FAMILY_PROVIDER_LIST),
      newLimit,
    ) as unknown as PlacementRow[];
  const result = [...legacy, ...fresh.map(toCompany)];
  const known = new Set(result.map((row) => row.atsProvider + ':' + row.atsSlug));
  const site = readSiteBoards(database, nowMs, newBoardsPerDay(env));
  for (const row of [...readRetainedBoards(database), ...site]) {
    const key = row.provider + ':' + row.slug;
    if (known.has(key)) continue;
    known.add(key);
    result.push(toCompany(row));
  }
  return result;
}

const RETAINED_BOARDS_SQL = `SELECT p.company_key, d.company_name,
      d.evidence AS company_evidence, d.careers_url, p.provider, p.slug, p.url
    FROM company_placement p JOIN company_directory d ON d.company_key = p.company_key
    WHERE p.type = 'ats' AND d.status = 'active'
      AND p.provider IN ('paylocity', 'workable', 'taleez', 'adp', 'hireology', 'herp',
                          'manatal', 'pandape', 'flatchr', 'trinethire', 'jobscore')
      AND p.source_id = 'ats-' || p.provider || '-' || p.slug
      AND CASE WHEN json_valid(p.evidence) THEN
        json_extract(p.evidence, '$.verifiedImport.sourceId') = p.source_id
        AND json_extract(p.evidence, '$.verifiedImport.companyKey') = p.company_key
        AND json_extract(p.evidence, '$.verifiedImport.provider') = p.provider
        AND json_extract(p.evidence, '$.verifiedImport.slug') = p.slug END`;

function readRetainedBoards(database: DatabaseSync): PlacementRow[] {
  // Keep previously verified, explicitly registered boards across restarts.
  // Daily discovery limits can otherwise drop a live source during pool pruning.
  return database.prepare(RETAINED_BOARDS_SQL).all() as unknown as PlacementRow[];
}

/** B910: доски с проверенным владельцем, порциями по суткам. */
function readSiteBoards(database: DatabaseSync, nowMs: number, perDay: number): PlacementRow[] {
  const admitted = admittedSiteBoards(nowMs, perDay);
  if (admitted.length === 0) return [];
  const switches = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'company_link_admin'")
    .get();
  const rows = database
    .prepare(switches ? SITE_BOARD_PLACEMENTS + SITE_BOARD_NOT_SWITCHED_OFF : SITE_BOARD_PLACEMENTS)
    .all(JSON.stringify(admitted)) as unknown as (PlacementRow & { source_id: string | null })[];
  return rows.filter((row) => isOwnSourceId(row.provider, row.slug, row.source_id));
}

/** B901: всё, от чего зависит выборка досок; снимок реестра с другим значением отбрасывается. */
export const PLACEMENT_READ_FINGERPRINT = JSON.stringify([
  LEGACY_PLACEMENTS,
  NEW_PROVIDER_PLACEMENTS,
  PLACEMENT_ROLLOUT_PROVIDERS,
  VERIFIED_IMPORT_PROVIDERS,
  FREEHIRE_FAMILY_PROVIDER_LIST,
  [...LEGACY_PROVIDERS],
  [PLACEMENT_ROLLOUT_START_MS, PLACEMENT_BOARDS_PER_DAY, NEW_PROVIDER_ROLLOUT_START_MS, NEW_PROVIDER_BOARDS_PER_DAY],
  RETAINED_BOARDS_SQL,
  SITE_BOARD_FINGERPRINT,
]);
