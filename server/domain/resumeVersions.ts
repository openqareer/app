import { z } from 'zod';
import type { ResumeDocument } from './resumeStudioTypes';
import type { TargetedResumeVolume } from './resumeTargetedVolume';

export type ResumeVersionStatus = 'draft' | 'approved' | 'sent';

export interface ResumeVersionContent {
  readonly title: string;
  readonly requirements: readonly string[];
  readonly status: ResumeVersionStatus;
  readonly snapshot: TargetedResumeVolume;
  /** Вакансия, под которую собрана версия; у прежних и созданных вручную её нет (B801). */
  readonly vacancyId?: string;
  /** Компания вакансии: версия переживает саму вакансию (B878). Название уже в `title`. */
  readonly vacancyCompany?: string;
  /** Отметка решений кандидата по резюме, с которыми версия собрана (B990). */
  readonly decisions?: string;
}

export interface StoredResumeVersion extends ResumeVersionContent {
  readonly id: string;
  readonly revision: number;
  readonly sourceMasterRevision: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const BUILT_VERSION_ID = /^[\da-f]{8}-[\da-f]{4}-5[\da-f]{3}-/iu;

/** Версию под отклик собрал сервис: её id считается из содержимого, поэтому это UUID версии 5 (B952). */
export function isBuiltVersion({ id, vacancyId }: Pick<StoredResumeVersion, 'id' | 'vacancyId'>): boolean {
  return Boolean(vacancyId) || BUILT_VERSION_ID.test(id);
}

export type ResumeVersionSummary = Omit<StoredResumeVersion, 'snapshot'>;

export interface ResumeVersionCursor {
  readonly updatedAt: string;
  readonly versionId: string;
}

export interface ResumeVersionPage {
  readonly items: readonly StoredResumeVersion[];
  readonly nextCursor: ResumeVersionCursor | null;
  readonly totalCount: number;
}

export type ResumeVersionCreateResult =
  | { readonly status: 'created' | 'replayed'; readonly version: StoredResumeVersion }
  | { readonly status: 'id_conflict' };

export type ResumeVersionUpdateResult =
  | { readonly status: 'updated'; readonly version: StoredResumeVersion }
  | {
      readonly status:
        | 'not_found'
        | 'revision_conflict'
        | 'source_conflict'
        | 'immutable';
    };

const resumeVersionStatusSchema = z.enum(['draft', 'approved', 'sent']);

export const resumeVersionContentSchema = z.object({
  title: z.string().trim().min(1).max(160),
  requirements: z.array(z.string().trim().min(1).max(160)).max(50),
  status: resumeVersionStatusSchema,
  snapshot: z.custom<TargetedResumeVolume>(isTargetedResumeVolume, {
    message: 'Invalid targeted resume snapshot.',
  }),
  vacancyId: z.string().min(1).optional(),
  vacancyCompany: z.string().min(1).max(300).optional(),
  decisions: z.string().max(100).optional(),
});

export function isResumeDocument(value: unknown): value is ResumeDocument {
  const document = record(value);
  const length = record(document?.length);
  return (
    document !== null &&
    record(document.contact) !== null &&
    (document.kind === 'master' || document.kind === 'country-role') &&
    Array.isArray(document.experience) &&
    Array.isArray(document.education) &&
    Array.isArray(document.languages) &&
    Array.isArray(document.unknowns) &&
    typeof length?.lines === 'number' &&
    typeof length.pages === 'number' &&
    typeof length.linesPerPage === 'number'
  );
}

export function isTargetedResumeVolume(value: unknown): value is TargetedResumeVolume {
  const volume = record(value);
  return (
    volume !== null &&
    isResumeDocument(volume.document) &&
    Array.isArray(volume.requirements) &&
    Array.isArray(volume.matchedRequirements) &&
    Array.isArray(volume.missingRequirements) &&
    Array.isArray(volume.detailedExperienceIds) &&
    Array.isArray(volume.compressedExperienceIds) &&
    Array.isArray(volume.highlightedProjectIds) &&
    Array.isArray(volume.trimmed) &&
    typeof volume.pages === 'number' &&
    typeof volume.estimatedPages === 'number' &&
    (volume.warning === null || typeof volume.warning === 'string')
  );
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}
