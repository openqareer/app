import type { ProfileItem } from './candidateProfileEdits';
import { textDigest } from './resumeDecidedFacts';
import type { ResumeDraft } from './resumeDraft';
import { isInternalField } from './profileChangeDiff';
import { isFilled } from './profileLeads';
import { matchKey } from './resumeGroundingText';

/** Разделы, которых нет в «Истории»: их записи узнаются по названию или автору с текстом. */
export const PLAIN_SECTIONS = ['tests', 'recommendations'] as const;
export type PlainSection = (typeof PLAIN_SECTIONS)[number];

/** Правки этих разделов в журнале: служебные, в «Истории» их нет. По ним импорт узнаёт убранное (B951). */
export const PLAIN_SECTION_PREFIX = 'plain.';

export const plainJournalSection = (section: PlainSection) => `${PLAIN_SECTION_PREFIX}${section}`;

export interface PlainRecord extends ProfileItem {
  readonly evidenceMemoryId?: string;
  readonly name?: string;
  readonly recommender?: string;
  readonly author?: string;
  readonly text?: string;
  readonly year?: string | number;
}

/** Отпечаток названия или автора с текстом: по нему запись узнаётся без самого текста. */
const plainKey = (item: PlainRecord) =>
  textDigest(matchKey([item.name, item.recommender, item.author, item.text].filter(Boolean).join(' ')));

/** Два теста с одним названием и разными годами — разные записи. */
export const samePlain = (left: PlainRecord, right: PlainRecord): boolean =>
  plainKey(left) === plainKey(right) && (!left.year || !right.year || String(left.year) === String(right.year));

/** След записи в журнале: отпечаток, год и какие поля заполнены. Самих текстов в нём нет. */
function traceOf(item: PlainRecord): string {
  const filled = Object.entries(item).filter(([key, value]) => key !== 'id' && !isInternalField(key) && isFilled(value));
  const fields = Object.fromEntries(filled.map(([key]) => [key, true]));
  return JSON.stringify({ id: item.id, key: plainKey(item), ...fields, ...(item.year ? { year: String(item.year) } : {}) });
}

/** Прежняя редакция записи профиля, известная по следу: год мог появиться позже. */
export const wasPlain = (item: PlainRecord, trace: ProfileItem): boolean =>
  plainKey(item) === trace.key && (!item.year || !trace.year || String(item.year) === trace.year);

/** Убранная запись — ровно та же: тот же тест с годом, которого не было, пересдан заново. */
export const isRemovedPlain = (item: PlainRecord, trace: ProfileItem): boolean =>
  plainKey(item) === trace.key && String(item.year ?? '') === String(trace.year ?? '');

export const plainRecords = (draft: ResumeDraft | undefined, section: PlainSection) =>
  (draft?.[section] ?? []) as unknown as readonly PlainRecord[];

interface PlainMark {
  readonly section: string;
  readonly itemId: string;
  readonly label: string;
  readonly previous: string;
  readonly applied: string;
}

/** Добавленные, изменённые и убранные тесты и рекомендации. */
export function plainMarks(previous: ResumeDraft | undefined, next: ResumeDraft): readonly PlainMark[] {
  return PLAIN_SECTIONS.flatMap((section) => {
    const was = new Map(plainRecords(previous, section).map((item) => [item.id, traceOf(item)]));
    const now = new Map(plainRecords(next, section).map((item) => [item.id, traceOf(item)]));
    return [...new Set([...was.keys(), ...now.keys()])]
      .map((itemId) => ({
        section: plainJournalSection(section),
        itemId,
        label: '',
        previous: was.get(itemId) ?? '',
        applied: now.get(itemId) ?? '',
      }))
      .filter((mark) => mark.previous !== mark.applied);
  });
}
