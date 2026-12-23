import { createHash } from 'node:crypto';
import type { SqliteLetterTextRepository } from '../candidate/sqliteLetterTextRepository';
import { letterFactSource } from '../domain/letterFreshness';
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
  readonly resumeAvailable?: boolean;
  readonly bodySource?: string;
  /** Из чего письмо собрано; у писем очереди, написанных до этого признака, его нет. */
  readonly sourceMark?: string;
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

/** То, из чего собирается письмо: имя, подтверждённые факты профиля, условия поиска, вакансия. */
export function letterSourceMark(
  snapshot: ReturnType<RouteDeps['candidateStore']['getSnapshot']>,
  conditions: readonly string[],
  vacancy: {
    readonly title?: string;
    readonly company?: string;
    readonly fullDescription?: string;
    readonly location?: string;
  },
): string {
  const facts = filterUsablePitchFacts(snapshot.memory ?? [])
    .map((fact) => `${fact.id}\n${fact.statement}`)
    .sort();
  const source = [
    snapshot.resume?.draft.candidate?.fullName ?? null,
    letterFactSource(snapshot).profileHash,
    facts,
    conditions,
    [vacancy.title, vacancy.company, vacancy.fullDescription, vacancy.location],
  ];
  return createHash('sha256').update(JSON.stringify(source)).digest('hex');
}

/** Уже написанное письмо (B869). Не отдаётся, когда изменилось то, из чего оно собрано. */
export function readReadyLetter(
  deps: ReadyLetterDeps,
  candidateId: string,
  key: string | null,
  sourceMark: string,
  /** Состояние резюме по тарифу: читается до вызова, чтобы чтение письма оставалось одним синхронным проходом. */
  resume: LetterResumeState,
): Record<string, unknown> | null {
  const stored = key ? deps.letterTexts.read(candidateId, key) : null;
  if (!stored) return null;
  const data = stored.data as LetterData;
  if (data.sourceMark !== sourceMark) return null;
  // Письмо говорит «резюме приложено», а прикладывать уже нечего.
  if (data.resumeAvailable !== false && !resume.available) return null;
  return { ...stored.data, resumeAvailable: resume.available, resumeKind: resume.kind };
}

/** Запоминается только письмо модели: шаблон ждёт фактов и должен смениться, когда они появятся. */
export function keepReadyLetter(
  deps: ReadyLetterDeps,
  candidateId: string,
  key: string | null,
  data: object,
  sourceMark: string,
): void {
  const letter = data as LetterData;
  if (!key || letter.bodySource !== 'model' || !letter.emailPitch?.body) return;
  deps.letterTexts.save(candidateId, key, {
    body: letter.emailPitch.body,
    data: { ...data, sourceMark: letter.sourceMark ?? sourceMark },
  });
}

/** Состояние резюме кандидата по его тарифу — для `readReadyLetter`. */
export async function currentLetterResume(deps: RouteDeps, candidateId: string): Promise<LetterResumeState> {
  return letterResumeState(deps, candidateId, masterProjectionOf(deps.candidateStore.getSnapshot(candidateId)).master);
}
