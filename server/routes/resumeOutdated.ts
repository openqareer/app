import { NO_EDIT_CHOICES, type ResumeEditChoices } from '../../shared/resumeVacancyEdits';
import { resumeHolds } from '../domain/resumeFacts';
import { buildTargetedResumeSlice } from '../domain/resumeStudio';
import type { ResumeDocument } from '../domain/resumeStudioTypes';
import { documentLang, knownTranslation, translatedDocument } from '../domain/resumeTranslation';
import type { RouteDeps } from './deps';
import { readGeneralSnapshot } from './generalResume';
import { nameSources, type AttachedResume } from './letterApprovalResume';
import { masterProjectionOf } from './resumeMaster';

export type ResumeTexts = RouteDeps & {
  readonly resumeEdits: { read(candidateId: string, vacancyId: string): ResumeEditChoices };
};

/** Текст приложенного резюме и когда он собран; своё резюме кандидата или снимок не читается — `null`. */
function attachedText(deps: RouteDeps, candidateId: string, resume: AttachedResume) {
  if (resume.kind === 'general') return null;
  if (resume.kind === 'master') {
    const stored = readGeneralSnapshot(deps, candidateId, resume.documentId);
    return stored && { document: stored.snapshot.document, builtAt: resume.snapshotAt, vacancyId: stored.vacancyId };
  }
  const version = resume.versionId ? deps.candidateStore.getResumeVersion(candidateId, resume.versionId) : null;
  return version ? { document: version.snapshot.document, builtAt: version.createdAt, vacancyId: version.vacancyId } : null;
}

type AttachedText = NonNullable<ReturnType<typeof attachedText>>;

/** Нынешнее резюме на языке одобренного: переводы те же, что при сборке. */
function inLanguageOf(
  deps: ResumeTexts,
  candidateId: string,
  { document, vacancyId }: AttachedText,
  { document: current, lang: own, inOwnLang }: CurrentResume,
  names: readonly string[],
): ResumeDocument {
  const lang = documentLang(document);
  if (lang === own) return inOwnLang;
  const { translations } = vacancyId ? deps.resumeEdits.read(candidateId, vacancyId) : NO_EDIT_CHOICES;
  return knownTranslation(current, lang, translations ?? {}, current, names);
}

/** Одно из нынешних резюме: язык и написание имён у него общие для всех откликов. */
function currentResume(document: ResumeDocument, names: readonly string[]) {
  const lang = documentLang(document);
  return { document, lang, inOwnLang: translatedDocument(document, lang, {}, document, names) };
}

type CurrentResume = ReturnType<typeof currentResume>;

/** Профиль, с которым сверяются резюме: для списка откликов он собирается один раз. */
function currentProfile(deps: RouteDeps, candidateId: string) {
  const snapshot = deps.candidateStore.getSnapshot(candidateId);
  const { memory } = snapshot;
  // Без номера редакции: он считается по всему профилю, а сверке нужен только текст.
  const document = masterProjectionOf(snapshot).master;
  const names = nameSources({ document }, memory);
  // Под вакансию «О себе» и описания мест правятся при сборке: строка та же, вид другой.
  const targeted = buildTargetedResumeSlice(document, { requirements: [] }).document;
  return { memory, names, current: [document, targeted].map((item) => currentResume(item, names)) };
}

type CurrentProfile = ReturnType<typeof currentProfile>;

function differs(deps: ResumeTexts, candidateId: string, attached: AttachedText, profile: CurrentProfile): boolean {
  const { memory, names, current } = profile;
  return !resumeHolds(attached.document, {
    documents: [
      ...current.map(({ document }) => document),
      ...current.map((resume) => inLanguageOf(deps, candidateId, attached, resume, names)),
    ],
    // Повторный импорт тоже двигает дату факта, но текст меняет только исправление.
    unchangedFacts: new Set(
      memory.filter(({ status, updatedAt }) => status !== 'corrected' || updatedAt <= attached.builtAt).map(({ id }) => id),
    ),
  });
}

/** Проверка резюме одного кандидата: профиль читается, только когда есть что сверять. */
export function resumeOutdatedCheck(deps: ResumeTexts, candidateId: string) {
  let profile: CurrentProfile | null = null;
  return (resume: AttachedResume | null | undefined): boolean => {
    const attached = resume ? attachedText(deps, candidateId, resume) : null;
    if (!attached) return false;
    profile ??= currentProfile(deps, candidateId);
    return differs(deps, candidateId, attached, profile);
  };
}

/** B955: в резюме стоит строка, которую кандидат после одобрения убрал из профиля или исправил. */
export function isResumeOutdated(deps: ResumeTexts, candidateId: string, resume: AttachedResume | null | undefined): boolean {
  return resumeOutdatedCheck(deps, candidateId)(resume);
}
