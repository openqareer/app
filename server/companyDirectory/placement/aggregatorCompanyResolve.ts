import type { DatabaseSync } from 'node:sqlite';
import { cleanWebsite, isAggregator, nameKey } from '../freehire/freehireImport';
import { isGenericEmployerName, type LinkHow } from './aggregatorLinkage';
import { PLACEMENT_TABLES } from './placementSchema';
import { recordCompanyPlacements } from './placementWriter';
import { PRIVATE_EMPLOYER, publicEmployerName } from '../../../shared/privateEmployer';
import { transliterateToLatin } from '../../outreach/recruiterIntelligenceService';

export interface AggregatorCompanyCandidate {
  readonly company: string;
  readonly site?: string | null;
  readonly employerId?: string | number | null;
  readonly sourceId: string;
  readonly sampleVacancyId?: string | null;
  readonly employerIsPerson?: boolean;
}

export interface AutoResolvedCompany {
  readonly companyKey: string;
  readonly how: LinkHow;
  /** B907: only this vacancy keeps its earlier link; the name itself links nothing new. */
  readonly keptLink?: true;
}

interface FreehireCardEvidence {
  slug?: string;
  name?: string | null;
  website?: string | null;
  careers?: string | null;
  employerSite?: { origin?: string | null } | null;
  boards?: readonly { provider: string; slug: string }[];
}

const LEGAL_FORM = /(?:^|[^a-z0-9а-яё])(inc|llc|ltd|limited|gmbh|ag|sa|sas|bv|corp|corporation|co|plc|oy|ab|as|srl|spa|pty|ооо|оао|зао|пао|ао)(?:\.|\b|$|[^a-z0-9а-яё])/gi;

/** «Agrícola» → «Agricola»: transliteration would drop the whole letter. Cyrillic й and ё stay. */
function foldLatinAccents(name: string): string {
  return name.normalize('NFC').replace(/\p{Script=Latin}\p{M}*/gu, (letter) =>
    letter.normalize('NFKD').replace(/\p{M}/gu, ''));
}

export function companyKeyFromName(name: string): string {
  return keyWithoutLegalForm(foldLatinAccents(name)) || nameKey(name);
}

/** The key made before accents were folded («slc-agrcola»); companies created then still carry it. */
function keyWithLostLetters(name: string): string {
  return keyWithoutLegalForm(name) || nameKey(name);
}

function keyWithoutLegalForm(name: string): string {
  const withoutLegal = name.replace(LEGAL_FORM, ' ').trim();
  const latin = transliterateToLatin(withoutLegal);
  return nameKey(latin);
}

const LEGAL_TAIL = /(?: (?:inc|llc|ltd|limited|gmbh|ag|sa|sas|bv|corp|corporation|co|plc|oy|ab|as|srl|spa|pty|ooo|oao|zao|pao|ao))+$/;
const RUSSIAN_LEGAL_HEAD = /^(?:ooo|oao|zao|pao|ao) (?=.)/;

/** The whole name without its legal form: «SA Recycling» and «Alchemy Group» keep every word. */
function wholeName(name: string): string {
  return transliterateToLatin(foldLatinAccents(name).toLowerCase())
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\./g, '')
    .replace(/&/g, ' and ')
    .replace(/\+/g, ' plus ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(LEGAL_TAIL, '')
    .replace(RUSSIAN_LEGAL_HEAD, '');
}

/**
 * B907: only the company's own card, and the names must agree in full. The key alone is not enough: it
 * drops words («SA Recycling» → `recycling`). A card found by the first word of the name gave thousands
 * of companies the site and boards of another employer («Wave Logistic» got wave.com).
 */
function findFreehireSiteAndBoards(
  database: DatabaseSync,
  name: string,
  keys: readonly string[],
): { site: string | null; boards: readonly { provider: string; slug: string }[] } | null {
  const table = database.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='freehire_company_source_candidates'").get();
  if (!table) return null;

  const select = database.prepare('SELECT evidence FROM freehire_company_source_candidates WHERE slug = ?');
  for (const k of keys) {
    if (!k || k.length < 2) continue;
    const row = select.get(k) as { evidence: string } | undefined;
    if (!row) continue;
    try {
      const card = JSON.parse(row.evidence) as FreehireCardEvidence;
      if (typeof card.name !== 'string' || wholeName(card.name) !== wholeName(name)) continue;
      const site = cleanWebsite(card.website ?? null) ??
        cleanWebsite(card.employerSite?.origin ?? null) ??
        cleanWebsite(card.careers ?? null);
      const boards = (card.boards ?? []).filter((b) => b && typeof b.provider === 'string' && typeof b.slug === 'string');
      if (site || boards.length > 0) return { site, boards };
    } catch {
      continue;
    }
  }
  return null;
}

function resolveSiteAndBoards(
  database: DatabaseSync,
  companyKey: string,
  name: string,
  candidateSite: string | null | undefined,
): { cleanSite: string | null; extraBoards: readonly { provider: string; slug: string }[] } {
  const site = cleanWebsite(candidateSite ?? null);
  if (site) return { cleanSite: site, extraBoards: [] };
  const freehire = findFreehireSiteAndBoards(database, name, [companyKey, nameKey(name)]);
  return { cleanSite: freehire?.site ?? null, extraBoards: freehire?.boards ?? [] };
}

/** B907: a missing site is no reason to take a vacancy away from the company it is already linked to. */
function linkedEarlier(database: DatabaseSync, vacancyId: string | null | undefined, companyKey: string): LinkHow | undefined {
  if (!vacancyId) return undefined;
  const row = database.prepare(`SELECT v.match_how AS how FROM vacancy_company v JOIN company_directory d ON d.company_key = v.company_key
    WHERE v.vacancy_id = ? AND v.company_key = ?`).get(vacancyId, companyKey) as { how: LinkHow } | undefined;
  return row?.how;
}

/** An existing company with the same whole name keeps its key, however the key was once made. */
function existingKey(database: DatabaseSync, name: string, companyKey: string): string | undefined {
  const select = database.prepare('SELECT company_name AS name FROM company_directory WHERE company_key = ?');
  if (select.get(companyKey)) return companyKey;
  return [nameKey(name), keyWithLostLetters(name)].find((key) => {
    const row = key.length < 2 ? undefined : (select.get(key) as { name: string } | undefined);
    return row !== undefined && wholeName(row.name) === wholeName(name);
  });
}

function upsertCompanyDirectory(
  database: DatabaseSync,
  key: string,
  name: string,
  cleanSite: string | null,
  sourceType: string,
  stamp: string,
  evidenceObj: object,
): void {
  const hasFullSchema = database.prepare("SELECT 1 FROM pragma_table_info('company_directory') WHERE name='source_type'").get();
  if (hasFullSchema) {
    database.prepare(`
      INSERT INTO company_directory (company_key, company_name, website_url, source_type, status, created_at, updated_at, evidence)
      VALUES (?, ?, ?, ?, 'active', ?, ?, ?)
      ON CONFLICT(company_key) DO UPDATE SET
        website_url = COALESCE(company_directory.website_url, excluded.website_url),
        updated_at = excluded.updated_at
    `).run(key, name, cleanSite, sourceType, stamp, stamp, JSON.stringify(evidenceObj));
  } else {
    database.prepare(`
      INSERT INTO company_directory (company_key, company_name, website_url)
      VALUES (?, ?, ?)
      ON CONFLICT(company_key) DO UPDATE SET
        website_url = COALESCE(company_directory.website_url, excluded.website_url)
    `).run(key, name, cleanSite);
  }
}

/**
 * Auto-resolves an unlinked company from an aggregator vacancy:
 * 1. Checks if company has a valid website (from vacancy employerSite or its own freehire card) or employer ID.
 * 2. If valid, registers the company in `company_directory` and `company_placement`.
 * 3. Enqueues into `company_discovery_queue` (pending if no site yet, resolved if site is recorded).
 */
export function resolveCompanyFromAggregator(
  database: DatabaseSync,
  candidate: AggregatorCompanyCandidate,
  nowMs: number,
): AutoResolvedCompany | null {
  const name = candidate.company?.trim() ?? '';
  if (!name || publicEmployerName(name, candidate.employerIsPerson) === PRIVATE_EMPLOYER) return null;
  if (isGenericEmployerName(name) || isAggregator(name)) return null;

  const companyKey = companyKeyFromName(name);
  if (companyKey.length < 2) return null;

  database.exec(PLACEMENT_TABLES);
  // Vacancies of a company created with the lost letter stay with it until such pairs are merged.
  const oldKey = keyWithLostLetters(name);
  const keptOld = oldKey === companyKey ? undefined : linkedEarlier(database, candidate.sampleVacancyId, oldKey);
  if (keptOld) return { companyKey: oldKey, how: keptOld, keptLink: true };
  const { cleanSite, extraBoards } = resolveSiteAndBoards(database, companyKey, name, candidate.site);
  const employerIdStr = candidate.employerId === null || candidate.employerId === undefined ? undefined : String(candidate.employerId).trim();
  if (!cleanSite && (!employerIdStr || employerIdStr.length === 0)) {
    const kept = linkedEarlier(database, candidate.sampleVacancyId, companyKey);
    if (kept) return { companyKey, how: kept, keptLink: true };
    recordUnlinkedInQueue(database, companyKey, name, candidate.sampleVacancyId ?? null, nowMs);
    return null;
  }

  const stamp = new Date(nowMs).toISOString();
  const resolvedKey = existingKey(database, name, companyKey) ?? companyKey;
  const sourceType = cleanSite ? 'corporate_portal' : 'aggregator';
  const evidenceObj = {
    placement: { value: candidate.sourceId, how: 'B643 aggregator vacancy auto-resolve' },
    ...(cleanSite ? { websiteUrl: { value: cleanSite, how: candidate.site ? 'aggregator employerSite' : 'freehire candidate' } } : {}),
  };

  upsertCompanyDirectory(database, resolvedKey, name, cleanSite, sourceType, stamp, evidenceObj);
  recordCompanyPlacements(database, resolvedKey, {
    boards: extraBoards,
    siteUrl: cleanSite ?? null,
    hhEmployerIds: employerIdStr ? [employerIdStr] : [],
    discoveredBy: 'aggregator_site',
  }, nowMs);
  recordResolvedQueue(database, companyKey, name, candidate.sampleVacancyId ?? null, nowMs);

  return { companyKey: resolvedKey, how: 'exact_name' };
}

function recordResolvedQueue(
  database: DatabaseSync,
  key: string,
  name: string,
  sampleVacancyId: string | null,
  nowMs: number,
): void {
  database.prepare(`
    INSERT INTO company_discovery_queue (name_key, company_name, vacancies_count, sample_vacancy_id, status, updated_at)
    VALUES (?, ?, 1, ?, 'resolved', ?)
    ON CONFLICT(name_key) DO UPDATE SET
      status = 'resolved',
      sample_vacancy_id = COALESCE(excluded.sample_vacancy_id, company_discovery_queue.sample_vacancy_id),
      updated_at = excluded.updated_at
  `).run(key, name, sampleVacancyId, nowMs);
}

export function updateCompanySiteFromAggregator(
  database: DatabaseSync,
  companyKey: string,
  rawSiteUrl: string,
  nowMs: number,
): void {
  const cleanSite = cleanWebsite(rawSiteUrl);
  if (!cleanSite) return;

  const hasUpdatedAt = database.prepare("SELECT 1 FROM pragma_table_info('company_directory') WHERE name='updated_at'").get();
  if (hasUpdatedAt) {
    const stamp = new Date(nowMs).toISOString();
    database.prepare(`
      UPDATE company_directory
         SET website_url = COALESCE(website_url, ?),
             updated_at = ?
       WHERE company_key = ? AND (website_url IS NULL OR website_url LIKE '%linkedin.com%')
    `).run(cleanSite, stamp, companyKey);
  } else {
    database.prepare(`
      UPDATE company_directory
         SET website_url = COALESCE(website_url, ?)
       WHERE company_key = ? AND (website_url IS NULL OR website_url LIKE '%linkedin.com%')
    `).run(cleanSite, companyKey);
  }

  recordCompanyPlacements(database, companyKey, {
    boards: [],
    siteUrl: cleanSite,
    discoveredBy: 'aggregator_site',
  }, nowMs);
}

function recordUnlinkedInQueue(
  database: DatabaseSync,
  nameKeyVal: string,
  companyName: string,
  sampleVacancyId: string | null,
  nowMs: number,
): void {
  database.prepare(`
    INSERT INTO company_discovery_queue (name_key, company_name, vacancies_count, sample_vacancy_id, status, updated_at)
    VALUES (?, ?, 1, ?, 'pending', ?)
    ON CONFLICT(name_key) DO UPDATE SET
      vacancies_count = company_discovery_queue.vacancies_count + 1,
      sample_vacancy_id = COALESCE(excluded.sample_vacancy_id, company_discovery_queue.sample_vacancy_id),
      updated_at = excluded.updated_at
  `).run(nameKeyVal, companyName, sampleVacancyId, nowMs);
}
