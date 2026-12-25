import type { ProfileItem } from './candidateProfileEdits';
import { isInternalField } from './profileChangeDiff';
import type { ResumeExperienceInput } from './resumeDraft';
import { matchKey } from './resumeGroundingText';
import { savedBackToFront } from './resumeSwappedPlace';

/** B951: профиль в openqareer главный. Что при обновлении с площадки остаётся из профиля. */

const PERIOD_END_FIELDS = ['endDate', 'current'];
const SWAPPED_FIELDS = ['title', 'employer'];
const WORK_FORMAT_FIELDS = ['workplaceType', 'employmentType'];
const REMOTE_LOCATION = /^\s*(?:remote|удал[её]нн?о)\s*$/iu;

export function isFilled(value: unknown): boolean {
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  return value !== undefined && value !== null && value !== false;
}

/** Заполненные поля записи. Конец периода и «по настоящее время» — одно поле. */
function filledFields(old: ProfileItem): readonly string[] {
  const filled = Object.keys(old).filter(
    (key) => key !== 'id' && key !== 'bulletMemoryIds' && !isInternalField(key) && isFilled(old[key]),
  );
  return filled.some((key) => PERIOD_END_FIELDS.includes(key)) ? [...filled, ...PERIOD_END_FIELDS] : filled;
}

/** Поля, которых площадка не меняет. Перепутанные при старом разборе должность и компанию она чинит. */
export function heldFields(section: string, fresh: ProfileItem, old: ProfileItem): readonly string[] {
  const filled = filledFields(old);
  if (section !== 'experience') return filled;
  const [saved, role] = [old, fresh] as unknown as [ResumeExperienceInput, ResumeExperienceInput];
  return savedBackToFront(saved, role) ? filled.filter((key) => !SWAPPED_FIELDS.includes(key)) : filled;
}

/** Описанное место площадка форматом не дополняет; «Remote» вместо города — тоже формат. */
export function formatFields(fresh: ProfileItem): readonly string[] {
  const remote = REMOTE_LOCATION.test(String(fresh.location ?? ''));
  return remote ? [...WORK_FORMAT_FIELDS, 'location'] : WORK_FORMAT_FIELDS;
}

/** Запись с заполненными полями профиля и тем, чего в них не было. */
export function supplemented(fresh: ProfileItem, old: ProfileItem): ProfileItem {
  const held = filledFields(old);
  return {
    ...Object.fromEntries(Object.entries(fresh).filter(([key]) => !held.includes(key))),
    ...Object.fromEntries(Object.entries(old).filter(([key]) => held.includes(key))),
    id: old.id,
  };
}

const RENAMED_BY: Readonly<Record<string, readonly string[]>> = {
  education: ['qualification', 'startDate', 'endDate'],
  certifications: ['issuedAt', 'credentialId'],
};
const REQUIRED: Readonly<Record<string, readonly string[]>> = {
  education: ['qualification', 'endDate'],
  certifications: ['issuedAt', 'credentialId'],
};

function sameUnderOtherName(section: string, left: ProfileItem, right: ProfileItem): boolean {
  const same = (key: string) => matchKey(String(left[key] ?? '')) === matchKey(String(right[key] ?? ''));
  return REQUIRED[section]!.every((key) => isFilled(left[key])) && RENAMED_BY[section]!.every(same);
}

/**
 * Вуз или сертификат, который на площадке переименовали: прежней записи там нет, а новая совпала
 * с ней по датам и степени (у сертификата — по дате и номеру). Только если такая пара одна.
 */
export function renamedPairs(
  section: string,
  fresh: readonly ProfileItem[],
  gone: readonly ProfileItem[],
): readonly (readonly [ProfileItem, ProfileItem])[] {
  if (!RENAMED_BY[section]) return [];
  return fresh.flatMap((item) => {
    const olds = gone.filter((old) => sameUnderOtherName(section, item, old));
    const rivals = fresh.filter((other) => sameUnderOtherName(section, item, other));
    return olds.length === 1 && rivals.length === 1 ? [[item, olds[0]!] as const] : [];
  });
}
