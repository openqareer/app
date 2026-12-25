import { createHash } from 'node:crypto';
import { signedLetter } from '../../shared/letterSignature';
import type { SqliteLetterTextRepository } from '../candidate/sqliteLetterTextRepository';
import {
  basisHolds,
  lineKey,
  sourceHash,
  type CandidateLetterSource,
  type LetterBasis,
  type LetterSource,
} from '../domain/letterBasis';
import { letterFactSource } from '../domain/letterFreshness';
import { unbackedLetterNumbers, unbackedLetterTransitions } from '../domain/letterModelGate';
import { letterEmployerNames } from '../domain/letterProfile';
import { EMPTY_RESUME_DRAFT } from '../domain/resumeDraft';
import { filterUsablePitchFacts } from '../domain/vacancyPitchService';
import type { RouteDeps } from './deps';
import { letterResumeState, type LetterResumeState } from './letterApprovalResume';
import { masterProjectionOf } from './resumeMaster';

export type ReadyLetterDeps = RouteDeps & { readonly letterTexts: SqliteLetterTextRepository };

interface LetterSettings {
  readonly tone?: string;
  readonly language?: string;
  readonly applicationId?: string;
  readonly recipient?: { readonly name?: string; readonly role?: string };
  readonly vacancy?: unknown;
}

/** Ответ экрану письма, в нужной здесь части. */
interface LetterData {
  readonly emailPitch?: { readonly body?: string };
  readonly senderName?: string;
  readonly resumeAvailable?: boolean;
  readonly bodySource?: string;
  /** Из чего письмо собрано; у писем очереди, написанных до этого признака, его нет. */
  readonly sourceMark?: string;
  readonly basis?: LetterBasis;
  readonly usedEvidenceIds?: readonly string[];
}

/** Текст, который видит кандидат и который уходит работодателю: тело письма с именем (B965). */
export function finishedLetterText(letter: object | null): string | null {
  const { emailPitch, senderName } = (letter ?? {}) as LetterData;
  return emailPitch?.body ? signedLetter(emailPitch.body, senderName) : null;
}

/**
 * Где лежит письмо с этими настройками; у каждого тона, языка и адресата оно своё. Письмо в
 * карточку отклика и по присланному тексту вакансии не запоминается.
 */
export function readyLetterKey(
  vacancyId: string,
  settings: LetterSettings | undefined,
): string | null {
  if (settings?.applicationId || settings?.vacancy) return null;
  const chosen = [
    settings?.tone ?? 'executive',
    settings?.language ?? null,
    settings?.recipient ?? null,
  ];
  return `${vacancyId}#${createHash('sha256').update(JSON.stringify(chosen)).digest('hex').slice(0, 16)}`;
}

/** Что письмо может взять о кандидате: имя, подтверждённые факты профиля и условия поиска. */
export function candidateLetterSource(
  snapshot: ReturnType<RouteDeps['candidateStore']['getSnapshot']>,
  conditions: readonly string[],
): CandidateLetterSource {
  const usable = filterUsablePitchFacts(snapshot.memory ?? []);
  const { profileHash, lines } = letterFactSource(snapshot);
  const name = snapshot.resume?.draft.candidate?.fullName ?? '';
  const facts = usable.map((fact) => `${fact.id}\n${fact.statement}`).sort();
  return {
    profile: sourceHash(JSON.stringify([name, profileHash, facts, conditions])),
    name: sourceHash(name),
    conditions,
    lines,
    lineKeys: new Set(lines.map(lineKey)),
    statements: new Map(usable.map((fact) => [fact.id, fact.statement])),
    employers: letterEmployerNames(snapshot.resume?.draft ?? EMPTY_RESUME_DRAFT, usable),
  };
}

export function letterSource(
  candidate: CandidateLetterSource,
  { title, company, fullDescription, location }: {
    readonly title?: string;
    readonly company?: string;
    readonly fullDescription?: string;
    readonly location?: string;
  },
): LetterSource {
  const vacancy = sourceHash(JSON.stringify([title, company, fullDescription, location]));
  return { ...candidate, vacancy, mark: sourceHash(`${candidate.profile}:${vacancy}`) };
}

/**
 * Письмо ещё верно (B952): то, на чём оно стоит, в профиле и вакансии не изменилось. У писем до этого
 * правила основы нет: у них сверяются факты, на которые они ссылаются, числа и переходы «с X до Y».
 */
export function letterHolds(
  letter: object,
  source: LetterSource,
  vacancyTexts: readonly string[],
): boolean {
  const data = letter as LetterData;
  if (data.sourceMark === source.mark) return true;
  if (data.basis) return basisHolds(data.basis, source);
  const body = data.emailPitch?.body ?? '';
  return (
    (data.usedEvidenceIds ?? []).every((id) => source.statements.has(id)) &&
    unbackedLetterNumbers(body, source.lines, vacancyTexts).length === 0 &&
    unbackedLetterTransitions(body, source.lines, vacancyTexts).length === 0
  );
}

/** Уже написанное письмо (B869). Не отдаётся, когда изменилось то, на чём оно стоит. */
export function readReadyLetter(
  deps: ReadyLetterDeps,
  candidateId: string,
  key: string | null,
  check: LetterCheck,
): Record<string, unknown> | null {
  const stored = key ? deps.letterTexts.read(candidateId, key) : null;
  return stored && isCurrentLetter(stored.data, check)
    ? { ...stored.data, resumeAvailable: check.resume.available, resumeKind: check.resume.kind }
    : null;
}

export interface LetterCheck {
  readonly source: LetterSource;
  readonly vacancyTexts: readonly string[];
  /** Состояние резюме по тарифу: читается заранее, чтобы чтение письма оставалось одним синхронным проходом. */
  readonly resume: LetterResumeState;
}

export function isCurrentLetter(letter: object, check: LetterCheck): boolean {
  // Письмо говорит «резюме приложено», а прикладывать уже нечего.
  if ((letter as LetterData).resumeAvailable !== false && !check.resume.available) return false;
  return letterHolds(letter, check.source, check.vacancyTexts);
}

/** Запоминается только письмо модели: шаблон ждёт фактов и должен смениться, когда они появятся. */
export function keepReadyLetter(
  deps: ReadyLetterDeps,
  candidateId: string,
  key: string | null,
  data: object,
): void {
  const letter = data as LetterData;
  if (!key || letter.bodySource !== 'model' || !letter.emailPitch?.body) return;
  deps.letterTexts.save(candidateId, key, {
    body: letter.emailPitch.body,
    data: { ...data },
  });
}

/** Состояние резюме кандидата по его тарифу — для `readReadyLetter`. */
export async function currentLetterResume(deps: RouteDeps, candidateId: string): Promise<LetterResumeState> {
  return letterResumeState(deps, candidateId, masterProjectionOf(deps.candidateStore.getSnapshot(candidateId)).master);
}
