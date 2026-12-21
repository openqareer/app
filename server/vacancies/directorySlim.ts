import { directoryBoard, type DirectoryCompany } from './companyDirectorySources';

/**
 * B901: в снимок реестра идёт только то, что читает `atsEvidenceAllows` (companyDirectorySources.ts) и
 * только у компаний, чья доска требует точного свидетельства: `evidence.ats{confirmed,value,how}`,
 * `evidence.freehireCandidate.boards[{provider,slug}]`, `evidence.verifiedAtsSources[{sourceId,provider,slug}]`.
 * Остальное свидетельство (≈1 КБ на компанию) планировщик не читает. Правишь `atsEvidenceAllows` — правь здесь.
 */
const EXTERNAL_EVIDENCE_PROVIDERS: ReadonlySet<string> = new Set(['gem', 'rippling', 'avature', 'mokahr']);

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

function pick(source: Json, keys: readonly string[]): Json {
  return Object.fromEntries(keys.filter((key) => key in source).map((key) => [key, source[key]]));
}

export function slimEvidence(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(parsed)) return null;
  const kept: Json = {};
  if (isObject(parsed.ats)) kept.ats = pick(parsed.ats, ['confirmed', 'value', 'how']);
  const candidate = parsed.freehireCandidate;
  if (isObject(candidate) && Array.isArray(candidate.boards)) {
    kept.freehireCandidate = {
      boards: candidate.boards.filter(isObject).map((board) => pick(board, ['provider', 'slug'])),
    };
  }
  if (Array.isArray(parsed.verifiedAtsSources)) {
    kept.verifiedAtsSources = parsed.verifiedAtsSources
      .filter(isObject)
      .map((source) => pick(source, ['sourceId', 'provider', 'slug']));
  }
  return Object.keys(kept).length > 0 ? JSON.stringify(kept) : null;
}

/** Компания для снимка; свидетельство нужно только доскам, которым планировщик его проверяет. */
export function slimCompany(company: DirectoryCompany): DirectoryCompany {
  const provider = directoryBoard(company)?.provider;
  const needsEvidence = provider !== undefined && EXTERNAL_EVIDENCE_PROVIDERS.has(provider);
  const { evidence: _evidence, ...rest } = company;
  const evidence = needsEvidence ? slimEvidence(company.evidence) : null;
  return evidence === null ? rest : { ...rest, evidence };
}

/**
 * Строка снимка: массив вместо объекта (без имён полей и `null` в хвосте). На проде 424 тыс. компаний:
 * объектами 109 МБ, массивами в разы меньше.
 */
export type CompanyRow = readonly [
  companyKey: string,
  companyName: string,
  websiteUrl: string | null,
  careersUrl: string | null,
  linkedinOrgId: string | null,
  atsProvider: string | null,
  atsSlug: string | null,
  atsPublicUrl: string | null,
  exact: 0 | 1,
  evidence: string | null,
];

export function companyToRow(company: DirectoryCompany): CompanyRow {
  const slim = slimCompany(company);
  return [
    slim.companyKey,
    slim.companyName,
    slim.websiteUrl,
    slim.careersUrl,
    slim.linkedinOrgId,
    slim.atsProvider,
    slim.atsSlug,
    slim.atsPublicUrl ?? null,
    slim.exactAtsSourceEvidence ? 1 : 0,
    slim.evidence ?? null,
  ];
}

export function rowToCompany(row: CompanyRow): DirectoryCompany {
  const [companyKey, companyName, websiteUrl, careersUrl, linkedinOrgId, atsProvider, atsSlug, atsPublicUrl, exact, evidence] = row;
  return {
    companyKey,
    companyName,
    websiteUrl,
    careersUrl,
    linkedinOrgId,
    atsProvider,
    atsSlug,
    atsPublicUrl,
    ...(exact === 1 ? { exactAtsSourceEvidence: true as const } : {}),
    ...(evidence === null ? {} : { evidence }),
  };
}
