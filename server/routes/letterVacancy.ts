import { isShownPlace } from '../domain/applyTarget/sameVacancy';
import { isRecordLost } from '../vacancies/recordLost';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import { z } from 'zod';
import { namedEmployerOrNone } from '../../shared/privateEmployer';
import type { CandidateLetterSource, LetterSource } from '../domain/letterBasis';
import { unbackedLetterNumbers } from '../domain/letterModelGate';
import { isLetterFactual } from '../domain/letterTruth';
import { withoutResidence } from '../domain/letterResidence';
import type { RouteDeps } from './deps';
import { letterVacancyTexts } from './letterDraftRoutes';
import {
  candidateLetterSource,
  currentLetterResume,
  finishedLetterText,
  letterHolds,
  letterSource,
  readyLetterKey,
  type LetterCheck,
  type ReadyLetterDeps,
} from './readyLetter';

/** Что просит экран письма. */
export const vacancyPitchInputSchema = z
  .object({
    tone: z.enum(['executive', 'confident', 'technical']).optional(),
    /** Overrides language auto-detected from the vacancy's own text (B266). */
    language: z.enum(['en', 'ru']).optional(),
    /** Saved, candidate-owned cover letter for an application card (B251). */
    applicationId: z.string().trim().min(1).max(200).optional(),
    /** B869: кандидат просит новый текст; без этого отдаётся уже написанный. */
    regenerate: z.boolean().optional(),
    recipient: z
      .object({
        name: z.string().trim().min(1).max(200).optional(),
        role: z.string().trim().max(200).optional(),
      })
      .optional(),
    vacancy: z
      .object({
        title: z.string().trim().min(1).optional(),
        company: z.string().trim().optional(),
        description: z.string().optional(),
        requiredSkills: z.array(z.string()).optional(),
        responsibilities: z.array(z.string()).optional(),
        location: z.string().optional(),
        isRemote: z.boolean().optional(),
      })
      .optional(),
  })
  .optional();

export type PitchBody = z.infer<typeof vacancyPitchInputSchema>;

export function resolvePitchVacancy(
  body: PitchBody,
  vacancyId: string,
  storedCluster: ReturnType<RouteDeps['multiSourceEngine']['getActiveCluster']>,
  poolVacancy: ReturnType<NonNullable<RouteDeps['multiSourceEngine']['getVacancy']>> | undefined,
) {
  // B778 (прод 23.11): строка подборки `cluster-<запись>` по ключу `member` находит сохранённый кластер,
  // склеенный вокруг другого основателя (Arootah → Himalayas «Fractional CAO»). Его название и требования
  // не берём: кластер годится, только если он и есть выбранная вакансия.
  const cluster = storedCluster?.id === vacancyId ? storedCluster : undefined;
  // B922: у склейки место бывает от записи другого города — письмо называет место своей записи.
  const isOwnRecord = poolVacancy !== undefined && poolVacancy.id === pitchSourceId(vacancyId);
  const placed = cluster && isOwnRecord && !isShownPlace({ location: cluster.canonicalLocation, isRemote: cluster.isRemote }, poolVacancy)
    ? undefined
    : cluster;
  return {
    id: vacancyId,
    title: body?.vacancy?.title ?? cluster?.canonicalTitle ?? poolVacancy?.title,
    // B815: ФИО частного работодателя в письмо не идёт — ни из клиента, ни из пула.
    company: namedEmployerOrNone(
      body?.vacancy?.company ?? cluster?.canonicalCompany ?? poolVacancy?.company,
      cluster?.employerIsPerson ?? poolVacancy?.employerIsPerson,
    ),
    description:
      body?.vacancy?.description ?? cluster?.descriptionSummary ?? poolVacancy?.description,
    // Письмо модели пишется по полному тексту из пула: экран письма присылает в description сводку (B601).
    fullDescription:
      poolVacancy?.fullDescription ?? poolVacancy?.description ?? body?.vacancy?.description ?? cluster?.descriptionSummary,
    // У склейки навыки собраны со всех записей: письмо берёт их из той, чей текст читает.
    requiredSkills:
      body?.vacancy?.requiredSkills ?? poolVacancy?.requiredSkills ?? cluster?.skills ?? [],
    responsibilities: body?.vacancy?.responsibilities ?? poolVacancy?.responsibilities ?? [],
    location: body?.vacancy?.location ?? placed?.canonicalLocation ?? poolVacancy?.location,
    isRemote: body?.vacancy?.isRemote ?? placed?.isRemote ?? poolVacancy?.isRemote ?? false,
    recipient: body?.recipient,
  };
}

export function pitchSourceId(vacancyId: string): string {
  return vacancyId.startsWith('cluster-') ? vacancyId.slice('cluster-'.length) : vacancyId;
}

/** Места и переезд из условий поиска и резюме: только их письмо может назвать. */
export function letterConditions(
  deps: RouteDeps,
  candidateId: string,
  relocation: string | undefined,
): string[] {
  const profile = deps.candidateStore.decisionProfileRepo?.get(candidateId);
  return [
    ...(profile?.searchLocations ?? []),
    ...(profile?.workFormats?.includes('relocation') ? ['Релокация'] : []),
    ...(relocation ? [relocation] : []),
  ];
}

function currentCandidateSource(deps: RouteDeps, candidateId: string): CandidateLetterSource {
  const snapshot = deps.candidateStore.getSnapshot(candidateId);
  const relocation = snapshot.resume?.draft.additional?.relocation;
  const memory = deps.candidateStore.profileChangeLog.factsForWriting(candidateId, snapshot);
  return candidateLetterSource({ ...snapshot, memory }, letterConditions(deps, candidateId, relocation));
}

/** Из чего письмо собралось бы сейчас: по уже прочитанному, без похода к площадке. */
function currentSource(
  deps: RouteDeps,
  candidate: CandidateLetterSource,
  vacancyId: string,
  body: PitchBody,
): LetterSource {
  const founder = pitchSourceId(vacancyId);
  // B891: письмо пишется по записи, заменившей снятую основную: пометка сверяется по ней же.
  const sourceId = deps.multiSourceEngine.textRecordIdFor?.(founder) ?? founder;
  const vacancy = resolvePitchVacancy(
    body,
    vacancyId,
    isRecordLost(deps.multiSourceEngine, vacancyId) ? undefined : deps.multiSourceEngine.getActiveCluster(vacancyId),
    deps.multiSourceEngine.getVacancy?.(sourceId),
  );
  return letterSource(candidate, vacancy);
}

/**
 * B952: письмо, одобренное правилом, верно прямо перед отправкой. Его основа — имя, вакансия и строки —
 * сверяется, как на экране письма; у текста, для которого она не записана, — числа.
 */
export function isQueuedLetterTrue(
  deps: ReadyLetterDeps,
  candidateId: string,
  vacancyId: string,
  letterText: string,
): boolean {
  const source = currentSource(deps, currentCandidateSource(deps, candidateId), vacancyId, {});
  const vacancyTexts = letterVacancyTexts(deps, vacancyId);
  const key = readyLetterKey(vacancyId, {});
  const written = key ? deps.letterTexts.read(candidateId, key) : null;
  const text = withoutResidence(letterText);
  // Письма, собранные до B965, лежат в очереди без имени.
  if (written && (text === written.body || text === finishedLetterText(written.data))) return letterHolds(written.data, source, vacancyTexts);
  return unbackedLetterNumbers(letterText, source.lines, vacancyTexts).length === 0;
}

/**
 * B1012: под письмом можно подтвердить «сведения верны» без кандидата. Письмо написала модель и прошло
 * проверку при написании, его основа в профиле прежняя, а должности и числа прописью сверены здесь.
 */
export function isQueuedLetterFactual(
  deps: ReadyLetterDeps,
  candidateId: string,
  vacancyId: string,
  letterText: string,
): boolean {
  const candidate = currentCandidateSource(deps, candidateId);
  const vacancyTexts = letterVacancyTexts(deps, vacancyId);
  const key = readyLetterKey(vacancyId, {});
  const written = key ? deps.letterTexts.read(candidateId, key) : null;
  const text = withoutResidence(letterText);
  if (!written || (text !== written.body && text !== finishedLetterText(written.data))) return false;
  if ((written.data as { bodySource?: string }).bodySource !== 'model') return false;
  if (!letterHolds(written.data, currentSource(deps, candidate, vacancyId, {}), vacancyTexts)) return false;
  const cluster = resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId);
  return isLetterFactual(letterText, {
    candidate: candidate.lines,
    vacancy: vacancyTexts,
    ...(cluster ? { title: cluster.canonicalTitle, company: cluster.canonicalCompany } : {}),
  });
}

/** Чем сверяются письма кандидата: профиль и резюме читаются один раз на все вакансии. */
export async function letterChecks(deps: RouteDeps, candidateId: string) {
  const resume = await currentLetterResume(deps, candidateId);
  const candidate = currentCandidateSource(deps, candidateId);
  return (vacancyId: string, body: PitchBody = {}): LetterCheck => ({
    source: currentSource(deps, candidate, vacancyId, body),
    vacancyTexts: letterVacancyTexts(deps, vacancyId),
    resume,
  });
}
