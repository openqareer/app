import { oracleNodeOf } from './oracleTwins';

interface OracleSource {
  readonly id: string;
  readonly targetUrl?: string;
  readonly lastSyncAt?: string;
}

/** Доски, не читанные с этого дня, обходятся вслед за старыми списками. */
const UNREAD_SINCE = '2026-12-15';

/** Вторая очередь — давно не читанные `ats-oracle`: закрытые есть и там (замер 25.12). */
export function sweepLists(sources: Iterable<OracleSource>): string[] {
  const old: string[] = [];
  const unread: string[] = [];
  for (const source of sources) {
    if (source.id.startsWith('src-fh-oracle-')) old.push(source.id);
    else if (source.id.startsWith('ats-oracle-') && (source.lastSyncAt ?? '') < UNREAD_SINCE) {
      unread.push(source.id);
    }
  }
  return [...old.sort(), ...unread.sort()];
}

const SITE = /^(https:\/\/[^/]+)\/hcmUI\/CandidateExperience\/[^/]+\/sites\/([^/?#]+)/u;

/** Все известные разделы узла, `origin|site`; регистр раздела Oracle не различает. */
export function oracleSections(sources: Iterable<OracleSource>, node: string): string[] {
  const sections = new Map<string, string>();
  for (const source of sources) {
    if (oracleNodeOf(source.id) !== node) continue;
    const match = SITE.exec(source.targetUrl ?? '');
    if (match) sections.set(`${match[1]}|${match[2]}`.toLowerCase(), `${match[1]}|${match[2]}`);
  }
  return [...sections.values()];
}
