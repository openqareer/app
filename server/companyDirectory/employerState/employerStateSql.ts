import {
  BOARD_PLATFORMS,
  CLOSED_PLATFORMS,
  PLATFORM_READERS,
  type PlatformReader,
} from '../companySources/platformReaders';
import type { EmployerState, SourceState } from './employerStates';

/**
 * B910: the state of every source and the one state of every company, as SQL. Each source gets a
 * rank, a company takes the lowest rank of its sources. The read-only census (`sostoyaniya.sh` next
 * to the block's measurements) runs this same text on production.
 */
const RANKS = {
  open: 10,
  empty: 11,
  platform: 12,
  unread: 13,
  error: 14,
  stale: 15,
  off: 16,
  partial: 20,
  notStarted: 21,
  shared: 22,
  unconfirmed: 23,
  stopped: 24,
  boardUnknown: 25,
  noConnector: 26,
  closed: 27,
  site: 28,
  nothing: 99,
} as const;

const STATE_OF_RANK: readonly (readonly [number, EmployerState, SourceState])[] = [
  [RANKS.open, 'reading_open', 'reading'],
  [RANKS.empty, 'reading_empty', 'reading'],
  [RANKS.platform, 'reading_platform', 'reading'],
  [RANKS.unread, 'connected_unread', 'unread'],
  [RANKS.error, 'connected_error', 'stopped'],
  [RANKS.stale, 'connected_stale', 'stopped'],
  [RANKS.off, 'connected_off', 'stopped'],
  [RANKS.partial, 'platform_partial', 'partial'],
  [RANKS.notStarted, 'board_not_started', 'not_started'],
  [RANKS.shared, 'board_shared', 'unconfirmed'],
  [RANKS.unconfirmed, 'owner_unconfirmed', 'unconfirmed'],
  [RANKS.stopped, 'platform_stopped', 'stopped'],
  [RANKS.boardUnknown, 'board_unknown', 'unconfirmed'],
  [RANKS.noConnector, 'no_connector', 'no_connector'],
  [RANKS.closed, 'platform_closed', 'closed'],
];

const quoted = (value: string): string => `'${value.replaceAll("'", "''")}'`;
const list = (values: readonly string[]): string => values.map(quoted).join(',');

/** The SQL twin of `atsBoardSourceId`: three platforms name the source by a part of the address. */
export function boardSourceIdSql(provider: string, slug: string): string {
  const tail = `substr(${slug}, instr(${slug}, '/') + 1)`;
  return `('ats-' || ${provider} || '-' || CASE ${provider}
      WHEN 'ukgready' THEN ${tail}
      WHEN 'dayforce' THEN CASE instr(${tail}, '/') WHEN 0 THEN ${slug}
        ELSE substr(${slug}, 1, instr(${slug}, '/') + instr(${tail}, '/') - 1) END
      WHEN 'gusto' THEN CASE WHEN ${slug} LIKE '%-________-____-____-____-____________'
        THEN lower(substr(${slug}, -36)) ELSE ${slug} END ELSE ${slug} END)`;
}

/** A site is polled daily at the slowest; four days of silence mean its reader stands still. */
const FRESH = `last_status = 'healthy' AND last_sync_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days')`;

function readerRank({ sourceId, whole }: PlatformReader): string {
  const prefix = sourceId.endsWith('*') ? sourceId.slice(0, -1) : undefined;
  const which =
    prefix === undefined
      ? `source_id = ${quoted(sourceId)}`
      : `source_id >= ${quoted(prefix)} AND source_id < ${quoted(`${prefix}\u{10ffff}`)}`;
  // Not tied to the row, so SQLite runs it once per query however many companies carry the label.
  return `(SELECT CASE WHEN COUNT(*) > 0 THEN ${whole ? RANKS.platform : RANKS.partial} ELSE ${RANKS.stopped} END
      FROM vacancy_source_state WHERE ${which} AND ${FRESH})`;
}

/** Rank of a job site by its label. */
const labelRank = (label: string): string => `CASE ${label}
      ${PLATFORM_READERS.map((reader) => `WHEN ${quoted(reader.label)} THEN ${readerRank(reader)}`).join('\n      ')}
      ELSE CASE WHEN ${label} IN (${list(CLOSED_PLATFORMS)}) THEN ${RANKS.closed}
        WHEN ${label} IN (${list(BOARD_PLATFORMS)}) THEN ${RANKS.boardUnknown} ELSE ${RANKS.noConnector} END END`;

/** Own boards go round more slowly than sites: a week without a reading is a halt, whatever the last one said. */
const READ_LATELY = `s.last_sync_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')`;
const SWITCHED_OFF = `(EXISTS (SELECT 1 FROM vacancy_source_switch w WHERE w.source_id = s.source_id AND w.polled = 0)
      OR EXISTS (SELECT 1 FROM company_link_admin a WHERE a.polled = 0 AND a.placement_id = (
        SELECT o.placement_id FROM company_placement o WHERE o.source_id = s.source_id)))`;

const SOURCE_RANK = `CASE WHEN ${SWITCHED_OFF} THEN ${RANKS.off} WHEN s.last_sync_at IS NULL THEN ${RANKS.unread}
      WHEN s.last_status <> 'healthy' OR s.last_status IS NULL THEN ${RANKS.error}
      WHEN NOT ${READ_LATELY} THEN ${RANKS.stale}
      WHEN s.items_active_total > 0 THEN ${RANKS.open} ELSE ${RANKS.empty} END`;

/** Rank of a board outside the poll or of one read under another card; a shared one is a network's only by its `kind`. */
const boardRank = (id: string, platform: string): string =>
  `CASE WHEN EXISTS (SELECT 1 FROM vacancy_source_state s WHERE s.source_id = ${id})
        THEN ${RANKS.unconfirmed}
      WHEN ${platform} IN (${list(BOARD_PLATFORMS)}) THEN ${RANKS.notStarted} ELSE ${RANKS.noConnector} END`;

/** Platform of a board source id: no platform name has a hyphen. */
const PLATFORM_OF = `substr(x.source, 5, instr(substr(x.source, 5), '-') - 1)`;
const OWNS = `EXISTS (SELECT 1 FROM company_placement p WHERE p.source_id = x.source AND p.company_key = x.company_key)`;

/** Rank of one `company_source x` row. */
const CARD_RANK = `CASE WHEN x.kind = 'platform' THEN ${labelRank('x.source')}
      WHEN x.kind = 'same_company' OR ${OWNS} THEN COALESCE(
        (SELECT ${SOURCE_RANK} FROM vacancy_source_state s WHERE s.source_id = x.source), ${RANKS.unread})
      WHEN x.kind = 'network' THEN ${RANKS.shared} ELSE ${boardRank('x.source', PLATFORM_OF)} END`;

/** Rank of one `company_placement p` row. Unary plus: `source_id` is unique, `IS NULL` is not one row. */
const PLACEMENT_RANK = `CASE WHEN +p.source_id IS NOT NULL THEN COALESCE(
        (SELECT ${SOURCE_RANK} FROM vacancy_source_state s WHERE s.source_id = p.source_id), ${RANKS.unread})
      WHEN p.provider = 'hh' THEN ${labelRank("'hh'")}
      WHEN p.type = 'linkedin' THEN ${labelRank("'linkedin'")}
      WHEN p.type = 'ats_candidate' THEN ${RANKS.unconfirmed}
      WHEN p.type = 'ats' AND p.provider IS NOT NULL AND p.slug <> ''
        THEN ${boardRank(boardSourceIdSql('p.provider', 'p.slug'), 'p.provider')}
      WHEN p.type = 'employer_site' THEN ${RANKS.site} ELSE ${RANKS.nothing} END`;

const FILLED = (column: string): string => `COALESCE(c.${column}, '') <> ''`;
const COMPANY_RANK = `MIN(
      COALESCE((SELECT MIN(${PLACEMENT_RANK}) FROM company_placement p WHERE p.company_key = c.company_key), ${RANKS.nothing}),
      COALESCE((SELECT MIN(${CARD_RANK}) FROM company_source x WHERE x.company_key = c.company_key), ${RANKS.nothing}),
      CASE WHEN ${FILLED('linkedin_url')} OR ${FILLED('linkedin_org_id')} THEN ${labelRank("'linkedin'")}
        ELSE ${RANKS.nothing} END,
      CASE WHEN ${FILLED('website_url')} OR ${FILLED('careers_url')} THEN ${RANKS.site} ELSE ${RANKS.nothing} END)`;

/** Rows `company_key, state` for keys in (`:from`, `:to`]. */
export const EMPLOYER_STATE_SQL = `SELECT company_key, CASE WHEN rank IS NULL THEN 'hidden' ELSE CASE rank
    ${STATE_OF_RANK.map(([rank, state]) => `WHEN ${rank} THEN '${state}'`).join('\n    ')}
    WHEN ${RANKS.site} THEN 'site_only' WHEN ${RANKS.nothing} THEN 'no_source' END END AS state
  FROM (SELECT c.company_key, CASE WHEN c.status <> 'hidden' THEN ${COMPANY_RANK} END AS rank FROM (
      SELECT company_key, status, website_url, careers_url, linkedin_url, linkedin_org_id FROM company_directory
      WHERE company_key > :from AND company_key <= :to) c LIMIT -1)`;

const sourceState = (rank: string): string =>
  `CASE ${rank} ${STATE_OF_RANK.map(([n, , state]) => `WHEN ${n} THEN '${state}'`).join(' ')} END`;

/** Rows `company_key, source, kind, state` of `company_source` for keys in (`:from`, `:to`]. */
export const SOURCE_STATE_SQL = `SELECT x.company_key, x.source, x.kind, ${sourceState(CARD_RANK)} AS state
  FROM company_source x WHERE x.company_key > :from AND x.company_key <= :to`;

/** Every source of the company `:key`: its own ones first, then those of its card. */
export const COMPANY_SOURCES_SQL = `SELECT source, kind, jobs, example, state FROM (
    SELECT COALESCE(p.source_id, p.provider, p.type) AS source, 'own' AS kind, NULL AS jobs, p.url AS example,
      ${sourceState(PLACEMENT_RANK)} AS state, 0 AS n
    FROM company_placement p WHERE p.company_key = :key AND (p.source_id IS NOT NULL OR p.provider = 'hh' OR p.type = 'linkedin')
    UNION ALL
    SELECT x.source, x.kind, x.jobs, x.example, ${sourceState(CARD_RANK)}, 1
    FROM company_source x WHERE x.company_key = :key AND NOT ${OWNS})
  ORDER BY n, jobs DESC, source`;
