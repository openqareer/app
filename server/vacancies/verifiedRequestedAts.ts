import { DatabaseSync } from 'node:sqlite';
import { ATS_PROVIDERS, atsBoardSourceId } from './atsBoardAdapters';
import { atsBoardSource } from './atsBoardSources';
import type { RegisteredVacancySource } from './defaultVacancySources';

const SEGMENT = /^(?:[A-Za-z0-9_-]|[.]|%20){1,100}$/;

interface VerifiedBoard {
  readonly company_key: string;
  readonly company_name: string;
  readonly ats_provider: string;
  readonly ats_slug: string;
}

/** An indexed lookup for an operator-imported ATS already queued in the native sync table. */
export function readVerifiedRequestedAts(path: string, sourceId: string): RegisteredVacancySource | undefined {
  if (!sourceId.startsWith('ats-')) return undefined;
  const database = new DatabaseSync(path, { readOnly: true });
  try {
    const row = database.prepare(`SELECT d.company_key, d.company_name, d.ats_provider, d.ats_slug
      FROM company_placement p JOIN company_directory d ON d.company_key = p.company_key
      WHERE p.source_id = ? AND p.type = 'ats' AND d.status = 'active'
        AND p.provider = d.ats_provider AND p.slug = d.ats_slug COLLATE NOCASE
        AND CASE WHEN json_valid(p.evidence) THEN json_type(p.evidence,'$.verifiedImport') END = 'object'`)
      .get(sourceId) as VerifiedBoard | undefined;
    const provider = row && ATS_PROVIDERS.find((entry) => entry.provider === row.ats_provider)?.provider;
    const slug = row?.ats_slug ?? '';
    const validSlug =
      provider === 'ukgready'
        ? /^[a-z0-9.-]+\/(?:[a-z0-9._-]+)$/i.test(slug)
        : provider === 'ukg'
          ? /^[a-z0-9.-]+\/[a-z0-9-]+\/[a-z0-9-]+$/i.test(slug)
          : provider === 'adp'
            ? /^[a-z0-9._~-]+:[a-z0-9._~-]+$/i.test(slug)
            : SEGMENT.test(slug);
    if (!row || !provider || (provider === 'gupy' && /^\d+$/.test(slug)) ||
        !validSlug || /^[.]+$/.test(slug) ||
        (provider !== 'ashby' && slug.includes('%')) ||
        atsBoardSourceId(provider, slug) !== sourceId) return undefined;
    const source = atsBoardSource({
      provider, board: slug, company: row.company_name, jobs: 0,
      observedAt: '', lists: ['verified-company-directory'],
    });
    return source.enabled ? { ...source, channelTier: 2, companyKey: row.company_key } : undefined;
  } finally {
    database.close();
  }
}
