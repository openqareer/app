import { createHmac } from 'node:crypto';
import {
  hhPlacesUnchecked,
  hhSectionsRead,
  type HhResumeSections,
  type HhResumeSnapshot,
} from '../../shared/hhCandidateSession';
import { hhSectionsAsRead, hhSpoiledCopyIds } from './hhSpoiledCopies';
import type { ResumeExperience } from './resumeStudioTypes';

/**
 * B982: на hh.ru автоотклик уходит только с резюме, которое кандидат видел и подтвердил. Подтверждение
 * держится, пока не изменились текст этого резюме и опыт в профиле.
 */
export interface HhResumeConfirmation {
  readonly resumeId: string;
  readonly textMark: string;
  readonly experienceMark: string;
  readonly confirmedAt: string;
}

/** `unread` — текста нет или он виден не весь; `changed` — подтверждали другой текст или другой опыт. */
export type HhConfirmationState = 'unread' | 'unconfirmed' | 'changed' | 'confirmed';

const plain = (text: string | undefined): string => (text ?? '').normalize('NFKC').replace(/\s+/gu, ' ').trim();

/** Пробелы и порядок строк отпечаток не меняют. */
const lines = (...texts: readonly (string | undefined)[]): string[] =>
  texts.flatMap((text) => (text ?? '').split('\n')).map(plain).filter(Boolean).sort();

const unordered = (items: readonly unknown[]): string[] => items.map((item) => JSON.stringify(item)).sort();

function markOf(key: Buffer, purpose: string, value: unknown): string {
  return createHmac('sha256', key).update(`${purpose}\u0000${JSON.stringify(value)}`).digest('base64url');
}

/** Разделы резюме, прочитанные целиком: только их можно показать и подтвердить. */
export function hhWholeSections(snapshot: HhResumeSnapshot, resumeId: string): HhResumeSections | null {
  const sections = hhSectionsAsRead(snapshot, resumeId);
  if (!hhSectionsRead(sections) || sections.placesComplete === false || hhPlacesUnchecked(sections)) return null;
  return sections;
}

export function hhResumeTextMark(key: Buffer, { title, about, skills, places }: HhResumeSections): string {
  return markOf(key, 'hh-resume-text', [
    plain(title),
    lines(about),
    skills.map(plain).sort(),
    unordered(places.map((place) => [plain(place.employer), plain(place.title), plain(place.period), lines(place.text)])),
  ]);
}

/** Опыт профиля: компании, должности, даты, описания и достижения. Навыки, контакты и «О себе» не в счёт. */
export function profileExperienceMark(key: Buffer, experience: readonly ResumeExperience[]): string {
  return markOf(
    key,
    'profile-experience',
    unordered(
      experience.map((place) => [
        plain(place.employer?.value),
        plain(place.title?.value),
        plain(place.startDate?.value),
        plain(place.endDate?.value),
        place.current.value,
        lines(place.description?.value, ...place.bullets.map((bullet) => bullet.value)),
      ]),
    ),
  );
}

export interface HhConfirmationInput {
  readonly key: Buffer;
  readonly snapshot: HhResumeSnapshot;
  readonly confirmations: readonly HhResumeConfirmation[];
  /** Читается, только когда есть что сверять. */
  readonly experienceMark: () => string;
}

export function hhConfirmationState(input: HhConfirmationInput, resumeId: string): HhConfirmationState {
  const sections = hhWholeSections(input.snapshot, resumeId);
  if (!sections) return 'unread';
  const confirmation = input.confirmations.find((item) => item.resumeId === resumeId);
  if (!confirmation) return 'unconfirmed';
  const isSame =
    confirmation.textMark === hhResumeTextMark(input.key, sections) &&
    confirmation.experienceMark === input.experienceMark();
  return isSame ? 'confirmed' : 'changed';
}

/** Номера резюме, с которыми автоотклик может уйти сам. */
export function confirmedHhResumeIds(input: HhConfirmationInput): ReadonlySet<string> {
  if (input.confirmations.length === 0) return new Set();
  const spoiled = hhSpoiledCopyIds(input.snapshot);
  return new Set(
    input.snapshot.resumes
      .map(({ id }) => id)
      .filter((id) => !spoiled.has(id) && hhConfirmationState(input, id) === 'confirmed'),
  );
}
