import { createHash } from 'node:crypto';
import { z } from 'zod';
import { residenceForVacancy, type ResidenceVacancy } from '../../shared/residenceForVacancy';
import { wasSent } from '../../shared/applicationSent';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import { isResumeDocument, type ResumeVersionContent } from '../domain/resumeVersions';
import type { ResumeDocument } from '../domain/resumeStudioTypes';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { withoutResidence } from '../domain/letterResidence';
import type { RouteDeps } from './deps';
import { canonicalJson } from './resumeMaster';

/** Общее резюме, одобренное с письмом (Free): уходит его снимок, а не то, что в профиле сейчас. */
export interface GeneralResumeSnapshot {
  readonly document: ResumeDocument;
  readonly digest: string;
}

const snapshotSchema = z.object({
  kind: z.literal('master'),
  vacancyId: z.string(),
  applicationId: z.string(),
  snapshot: z.object({ document: z.custom<ResumeDocument>(isResumeDocument) }),
});

type StoredGeneral = z.infer<typeof snapshotSchema>;

/** Служебные отметки резюме: после повторного импорта они другие, а текст тот же. */
const SERVICE_KEYS = new Set(['id', 'entryId', 'memoryId', 'sourceMessageIds', 'reviewFlags', 'unknowns']);

const printed = (document: ResumeDocument): unknown =>
  JSON.parse(JSON.stringify(document, (key, value: unknown) => (SERVICE_KEYS.has(key) ? undefined : value)));

export function withDigest(document: ResumeDocument): GeneralResumeSnapshot {
  return { document, digest: createHash('sha256').update(canonicalJson(printed(document))).digest('hex') };
}

/** Вакансии уже нет в подборке — города проживания в резюме тоже нет. */
export const residenceVacancy = (
  cluster: Pick<VacancyCluster, 'canonicalLocation' | 'isRemote'> | null | undefined,
): ResidenceVacancy => (cluster ? { location: cluster.canonicalLocation, isRemote: cluster.isRemote } : { isRemote: true });

/**
 * B641: город проживания остаётся в резюме, только если вакансия в этом же городе. B946: в «О себе» нет слов
 * о том, где кандидат живёт, о переезде и формате работы, и в переводе тоже.
 */
export function documentForVacancy(document: ResumeDocument, vacancy: ResidenceVacancy): ResumeDocument {
  const { contact, about } = document;
  const location = residenceForVacancy(contact.location, vacancy) ?? null;
  const ownAbout = about ? withoutResidence(about) : about;
  if (location === contact.location && ownAbout === about) return document;
  return { ...document, contact: { ...contact, location }, ...(about ? { about: ownAbout || null } : {}) };
}

/** Правка версии под вакансию: вакансия остаётся, а город проживания из профиля в неё не возвращается (B952). */
export function withoutForeignResidence(
  deps: RouteDeps,
  content: ResumeVersionContent,
  { vacancyId, vacancyCompany }: Pick<ResumeVersionContent, 'vacancyId' | 'vacancyCompany'>,
): ResumeVersionContent {
  if (!vacancyId) return content;
  const vacancy = residenceVacancy(resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId));
  const document = documentForVacancy(content.snapshot.document, vacancy);
  return { ...content, vacancyId, vacancyCompany, snapshot: { ...content.snapshot, document } };
}

/** Снимок общего резюме; удалён или не читается — `null`: текущее резюме его не заменяет. */
export function readGeneralSnapshot(deps: RouteDeps, candidateId: string, documentId: string): StoredGeneral | null {
  const stored = deps.candidateStore.getDocument(candidateId, documentId);
  if (!stored) return null;
  try {
    const parsed = snapshotSchema.safeParse(JSON.parse(Buffer.from(stored.contentBase64, 'base64').toString('utf8')));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Снимок, как он уйдёт: до отправки город проживания убирается и из прежних снимков (B641);
 * ушедший остаётся таким, каким его сохранили.
 */
export function approvedDocument(deps: RouteDeps, candidateId: string, documentId: string) {
  const stored = readGeneralSnapshot(deps, candidateId, documentId);
  if (!stored) return null;
  const { document } = stored.snapshot;
  const application = deps.candidateStore.getApplication(candidateId, stored.applicationId);
  if (application && wasSent(application)) return { document, vacancy: null };
  const vacancy = residenceVacancy(resolveRowVacancyCluster(deps.multiSourceEngine, stored.vacancyId));
  return { document: documentForVacancy(document, vacancy), vacancy };
}
