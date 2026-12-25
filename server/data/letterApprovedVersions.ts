import { isBuiltVersion, type StoredResumeVersion } from '../domain/resumeVersions';
import type { CandidateSnapshot, CandidateStore } from './candidateStore';

type Documents = CandidateSnapshot['documents'];
export type ApprovalRecordStore = Pick<CandidateStore, 'getSnapshot' | 'getDocument'>;

const LETTER_PREFIX = 'approved-letter-';
/** `approved-resume-<отклик>-<версия>.json`. */
const ATTACHED_VERSION = /^approved-resume-(.+)-([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})\.json$/iu;

interface ApprovalRecord {
  readonly applicationId: string;
  readonly approvedAt: string;
  /** С каким резюме одобрено письмо; у записей до B711 его нет. */
  readonly versionId: string | null;
}

function parseRecord(contentBase64: string): ApprovalRecord | null {
  try {
    const { applicationId, approvedAt, resume } = JSON.parse(Buffer.from(contentBase64, 'base64').toString('utf8'));
    if (typeof applicationId !== 'string' || typeof approvedAt !== 'string') return null;
    return { applicationId, approvedAt, versionId: resume?.versionId ?? null };
  } catch {
    return null;
  }
}

function letterApprovals(store: ApprovalRecordStore, candidateId: string, documents: Documents): readonly ApprovalRecord[] {
  return documents
    .filter(({ kind, fileName }) => kind === 'cover_letter' && fileName.startsWith(LETTER_PREFIX))
    .flatMap(({ id }) => {
      const stored = store.getDocument(candidateId, id);
      const record = stored ? parseRecord(stored.contentBase64) : null;
      return record ? [record] : [];
    });
}

/** Версии из записей писем и снимки, приложенные после одобрения письма: это «Одобрить резюме». */
function approvedVersionIds(store: ApprovalRecordStore, candidateId: string): ReadonlySet<string> {
  const { documents } = store.getSnapshot(candidateId);
  const approvals = letterApprovals(store, candidateId, documents);
  const firstApproval = new Map(
    [...approvals]
      .sort((left, right) => right.approvedAt.localeCompare(left.approvedAt))
      .map(({ applicationId, approvedAt }) => [applicationId, approvedAt]),
  );
  const attachedLater = documents.flatMap(({ fileName, createdAt }) => {
    const [, applicationId, versionId] = ATTACHED_VERSION.exec(fileName) ?? [];
    const approvedAt = applicationId ? firstApproval.get(applicationId) : undefined;
    return versionId && approvedAt && createdAt >= approvedAt ? [versionId] : [];
  });
  return new Set([...approvals.flatMap(({ versionId }) => versionId ?? []), ...attachedLater]);
}

/**
 * B952: раньше версия записывалась одобренной при сборке. Для выгрузки и списка «Под вакансии» одобрена
 * только та, что приложена к отклику, письмо которого кандидат одобрил; сами записи не меняются.
 * Документы читаются один раз на весь список.
 */
export function withTrueApproval(
  store: ApprovalRecordStore,
  candidateId: string,
  versions: readonly StoredResumeVersion[],
): readonly StoredResumeVersion[] {
  if (!versions.some((version) => version.status === 'approved' && isBuiltVersion(version))) return versions;
  const approvedIds = approvedVersionIds(store, candidateId);
  return versions.map((version) =>
    version.status === 'approved' && isBuiltVersion(version) && !approvedIds.has(version.id)
      ? { ...version, status: 'draft' as const }
      : version,
  );
}
