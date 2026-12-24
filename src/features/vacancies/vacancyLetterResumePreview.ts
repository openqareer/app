import { EMPTY_RESUME_DRAFT } from '../../../server/domain/resumeDraft';
import { formatResumeAsAtsText, formatTargetedResumeAsAtsText } from '../resume/resumeExport';
import { getResumeVersion } from '../resume/resumeVersionsApi';
import type { ResumeDocument } from '../resume/resumeTypes';
import {
  prepareVacancyLetterResume,
  readGeneralResume,
  type ApprovedVacancyLetterResult,
  type ShownResumeChoice,
} from './vacancyLetterApi';

export type LetterResumePreviewKind = 'targeted' | 'master' | 'general' | 'none';

/** What the panel over the letter shows: the resume that goes with this response (B631). */
export interface LetterResumePreview {
  readonly kind: LetterResumePreviewKind;
  readonly title: string;
  /** Plain ATS text, the same artifact the profile exports; empty when there is nothing to show. */
  readonly text: string;
  /** Документ, из которого собран текст: лист страницы и файл PDF/DOCX строятся из него. */
  readonly document?: ResumeDocument;
  /** Что именно показано: это и прикладывает «Одобрить резюме». */
  readonly choice?: ShownResumeChoice;
  /** `none`, но места работы есть и ждут проверки фактов (B845). */
  readonly awaitsReview?: boolean;
}

type ApprovedResume = NonNullable<ApprovedVacancyLetterResult['resume']>;

async function targetedPreview(versionId: string, signal?: AbortSignal) {
  const { version } = await getResumeVersion(versionId, signal);
  return {
    kind: 'targeted',
    title: 'Резюме под вакансию',
    text: formatTargetedResumeAsAtsText(version.snapshot),
    document: version.snapshot.document,
    choice: { versionId },
  } satisfies LetterResumePreview;
}

/** Одобренное общее резюме — это снимок; нет снимка — ошибка, а не то, что в профиле сейчас. */
async function masterPreview(
  vacancyId: string,
  of: 'approved' | 'current',
  signal?: AbortSignal,
): Promise<LetterResumePreview> {
  const { document, digest } = await readGeneralResume(vacancyId, of, signal);
  return {
    kind: 'master',
    title: 'Резюме',
    text: formatResumeAsAtsText(document, EMPTY_RESUME_DRAFT),
    document,
    choice: { digest },
  };
}

const GENERAL: LetterResumePreview = { kind: 'general', title: 'Ваше общее резюме', text: '' };
const NONE: LetterResumePreview = { kind: 'none', title: 'Резюме', text: '' };

/**
 * After approval the attached resume is read as it is; before approval the letter prepares the
 * targeted version it will attach (one per vacancy and master revision, so nothing duplicates).
 */
export async function loadLetterResumePreview(
  vacancyId: string,
  approved: ApprovedResume | null,
  signal?: AbortSignal,
): Promise<LetterResumePreview> {
  if (approved) {
    if (approved.kind === 'general') return GENERAL;
    return approved.kind === 'targeted' && approved.versionId
      ? targetedPreview(approved.versionId, signal)
      : masterPreview(vacancyId, 'approved', signal);
  }
  const prepared = await prepareVacancyLetterResume(vacancyId);
  if (!prepared.ready) return prepared.awaitsReview ? { ...NONE, awaitsReview: true } : NONE;
  return prepared.versionId
    ? targetedPreview(prepared.versionId, signal)
    : masterPreview(vacancyId, 'current', signal);
}
