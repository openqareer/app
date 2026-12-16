import { createHash } from 'node:crypto';
import type { SqliteLetterTextRepository } from '../candidate/sqliteLetterTextRepository';
import { letterFactMark, letterFactSource, letterFreshness } from '../domain/letterFreshness';
import { filterUsablePitchFacts } from '../domain/vacancyPitchService';
import type { RouteDeps } from './deps';
import { letterResumeState } from './letterApprovalResume';
import { letterVacancyTexts } from './letterDraftRoutes';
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
  readonly contactMessage?: string;
  readonly linkedInNote?: string;
  readonly resumeAvailable?: boolean;
  readonly usedEvidenceIds?: readonly string[];
  readonly profileHash?: string;
  readonly bodySource?: string;
}

/**
 * Где лежит письмо с этими настройками; у каждого тона, языка и адресата оно своё. Письмо в
 * карточку отклика и по присланному тексту вакансии не запоминается.
 */
export function readyLetterKey(vacancyId: string, settings: LetterSettings | undefined): string | null {
  if (settings?.applicationId || settings?.vacancy) return null;
  const chosen = [settings?.tone ?? 'executive', settings?.language ?? null, settings?.recipient ?? null];
  return `${vacancyId}#${createHash('sha256').update(JSON.stringify(chosen)).digest('hex').slice(0, 16)}`;
}

/** Все тексты ответа: знакомому показывают сообщение, а не письмо, и его факты тоже сверяются. */
function shownTexts({ emailPitch, contactMessage, linkedInNote }: LetterData): string {
  return [emailPitch?.body, contactMessage, linkedInNote].filter(Boolean).join('\n');
}

/**
 * Уже написанное письмо (B869). Не отдаётся, когда его факт перестал быть верным: число или переход
 * больше не подтверждены профилем, либо факт, на который письмо опиралось, убран.
 */
export function readReadyLetter(
  deps: ReadyLetterDeps,
  candidateId: string,
  vacancyId: string,
  key: string | null,
): Record<string, unknown> | null {
  const stored = key ? deps.letterTexts.read(candidateId, key) : null;
  if (!stored) return null;
  const snapshot = deps.candidateStore.getSnapshot(candidateId);
  const texts = letterVacancyTexts(deps, vacancyId);
  if (letterFreshness(letterFactSource(snapshot), stored.body, texts, stored.mark).factsChanged) return null;
  const usable = new Set(filterUsablePitchFacts(snapshot.memory).map((fact) => fact.id));
  const data = stored.data as LetterData;
  if ((data.usedEvidenceIds ?? []).some((id) => !usable.has(id))) return null;
  const resume = letterResumeState(deps, candidateId, masterProjectionOf(snapshot).master);
  // Письмо говорит «резюме приложено», а прикладывать уже нечего.
  if (data.resumeAvailable !== false && !resume.available) return null;
  // Признаки — нынешние: с прежними одобрение отказало бы годному письму.
  return {
    ...stored.data,
    profileHash: letterFactSource(snapshot).profileHash,
    resumeAvailable: resume.available,
    resumeKind: resume.kind,
  };
}

/** Запоминается только письмо модели: шаблон ждёт фактов и должен смениться, когда они появятся. */
export function keepReadyLetter(
  deps: ReadyLetterDeps,
  candidateId: string,
  vacancyId: string,
  key: string | null,
  data: object,
): void {
  const { emailPitch, bodySource, profileHash } = data as LetterData;
  if (!key || bodySource !== 'model' || !emailPitch?.body) return;
  const body = shownTexts(data as LetterData);
  const source = letterFactSource(deps.candidateStore.getSnapshot(candidateId));
  deps.letterTexts.save(candidateId, key, {
    body,
    data: data as Record<string, unknown>,
    mark: letterFactMark(source, body, letterVacancyTexts(deps, vacancyId), profileHash),
  });
}
