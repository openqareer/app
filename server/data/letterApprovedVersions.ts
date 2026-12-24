import type { StoredResumeVersion } from '../domain/resumeVersions';
import type { CandidateSnapshot, CandidateStore } from './candidateStore';

type Documents = CandidateSnapshot['documents'];
export type ApprovalRecordStore = Pick<CandidateStore, 'getSnapshot' | 'getDocument'>;

const LETTER_PREFIX = 'approved-letter-';
const RESUME_PREFIX = 'approved-resume-';
/** Версию под отклик собирает сервис: её id считается из содержимого, поэтому это UUID версии 5. */
const BUILT_VERSION_ID = /^[\da-f]{8}-[\da-f]{4}-5[\da-f]{3}-/iu;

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

/**
 * B952: раньше версия записывалась одобренной при сборке. В выгрузке одобренной названа только та, что
 * приложена к отклику, письмо которого кандидат одобрил; сами записи не меняются.
 */
export function withTrueApproval(
  store: ApprovalRecordStore,
  candidateId: string,
  versions: readonly StoredResumeVersion[],
): readonly StoredResumeVersion[] {
  if (!versions.some(({ id, status }) => status === 'approved' && BUILT_VERSION_ID.test(id))) return versions;
  const { documents } = store.getSnapshot(candidateId);
  const approvals = letterApprovals(store, candidateId, documents);
  const attached = documents.filter(({ fileName }) => fileName.startsWith(RESUME_PREFIX));
  // Снимок, приложенный после одобрения письма, — это «Одобрить резюме».
  const isApproved = (versionId: string) =>
    approvals.some(
      (approval) =>
        approval.versionId === versionId ||
        attached.some(
          ({ fileName, createdAt }) =>
            fileName === RESUME_PREFIX + approval.applicationId + '-' + versionId + '.json' &&
            createdAt >= approval.approvedAt,
        ),
    );
  return versions.map((version) =>
    version.status === 'approved' && BUILT_VERSION_ID.test(version.id) && !isApproved(version.id)
      ? { ...version, status: 'draft' as const }
      : version,
  );
}
