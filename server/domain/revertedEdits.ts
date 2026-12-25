import { lineIds, parsedItem, type ProfileEdit, type ProfileItem } from './candidateProfileEdits';
import { currentProfileValue, isInternalField, type ProfileValueChange } from './profileChangeDiff';
import { isFilled } from './profileLeads';
import type { ResumeDraft } from './resumeDraft';
import { matchKey } from './resumeGroundingText';

const PERIOD_END_FIELDS = ['endDate', 'current'];

/** То, что правка вписала в пустое: поля, строки и описание. Конец периода и «по настоящее время» — одно поле. */
function filledBy(before: ProfileItem, after: ProfileItem): Partial<ProfileItem> {
  const hadEnd = PERIOD_END_FIELDS.some((key) => isFilled(before[key]));
  const fields = Object.entries(after).filter(
    ([key, value]) =>
      key !== 'bulletMemoryIds' &&
      (key === 'descriptionMemoryId' || !isInternalField(key)) &&
      isFilled(value) &&
      !isFilled(before[key]) &&
      !(hadEnd && PERIOD_END_FIELDS.includes(key)),
  );
  const known = (before.bulletMemoryIds ?? []) as readonly string[];
  const added = ((after.bulletMemoryIds ?? []) as readonly string[]).filter((id) => !lineIds(before).includes(id));
  return {
    ...Object.fromEntries(fields),
    ...(added.length > 0 ? { bulletMemoryIds: [...known, ...added] } : {}),
  };
}

/**
 * «Вернуть» на добавленном — это «убрать»: запись, поле и строка из источника не возвращаются (B951).
 * Возвращённое прежнее значение кандидат не держит: отменённой правки как не было.
 */
export function removalByRevert(edit: ProfileEdit): readonly ProfileEdit[] {
  const removal = { ...edit, byCandidate: true, previous: edit.applied, applied: edit.previous };
  if (!edit.applied.trim()) return [];
  if (!edit.previous.trim()) return [removal];
  const [before, after] = [parsedItem(edit.previous), parsedItem(edit.applied)];
  if (!before || !after) return [];
  const filled = filledBy(before, after);
  return Object.keys(filled).length > 0
    ? [{ ...removal, previous: JSON.stringify({ ...before, ...filled }) }]
    : [];
}

/** Добавленное отменённым пакетом: служебные записи журнала, в «Истории» их нет. */
export const REMOVED_SECTION_PREFIX = 'removed.';

const NAME_FIELDS = ['name', 'title', 'employer', 'institution', 'qualification'] as const;

/** Нормализованные названия записи и дата начала: этого хватает, чтобы узнать её в источнике. */
function identityOf(item: ProfileItem): ProfileItem | undefined {
  const names = NAME_FIELDS.flatMap((key) => {
    const name = typeof item[key] === 'string' ? matchKey(item[key]).trim() : '';
    return name ? [[key, name] as const] : [];
  });
  if (names.length === 0) return undefined;
  const { startDate } = item;
  return { id: item.id, ...Object.fromEntries(names), ...(startDate ? { startDate } : {}) };
}

/**
 * Состав отменённого пакета стирается, поэтому журнал помнит сами записи: раздел и названия, без текстов.
 * Убранное отменой не возвращается; запись, которую кандидат после пакета исправил, дальше его собственная.
 */
export function tracesOfUndonePackage(
  changes: readonly ProfileValueChange[],
  undone: ResumeDraft,
): readonly Pick<ProfileEdit, 'section' | 'itemId' | 'previous' | 'applied'>[] {
  return changes.flatMap(({ section, itemId, previous, applied }) => {
    if (previous.trim() || !applied.trim()) return [];
    const stays = Boolean(currentProfileValue(undone, section, itemId)?.trim());
    const mark = { section: `${REMOVED_SECTION_PREFIX}${section}`, itemId, previous: '', applied: '' };
    if (itemId === null) return stays ? [] : [mark];
    const item = parsedItem(applied);
    const identity = item && identityOf(item);
    return identity ? [{ ...mark, [stays ? 'applied' : 'previous']: JSON.stringify(identity) }] : [];
  });
}

/** Служебная запись журнала → решение кандидата «убрать» о записи раздела. */
export function realSection(section: string): string {
  return section.startsWith(REMOVED_SECTION_PREFIX) ? section.slice(REMOVED_SECTION_PREFIX.length) : section;
}
