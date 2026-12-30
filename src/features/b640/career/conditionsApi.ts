import type { CandidateDecisionProfile, WorkRight } from '../../../../shared/workPreferences';
import {
  addCandidateStopCompany,
  listCandidateStopCompanies,
  removeCandidateStopCompany,
} from '../../automation/automationApi';
import {
  decisionProfileToSearchConditions,
  searchConditionsToDecisionProfile,
} from '../../career-map/careerConditionsStorage';
import type { SearchConditionsDraft } from '../../career-map/careerScreenTypes';
import { getDecisionProfile, putDecisionProfile } from '../../coach/coachApi';

export interface ConditionsData {
  readonly conditions: SearchConditionsDraft;
  /** Профиль ограничений как на сервере: поля вне условий сохраняются нетронутыми. */
  readonly profile: CandidateDecisionProfile | null;
  /** Прежние ответы о странах, которые правка заменила: «Отменить» возвращает их. */
  readonly replacedRights?: readonly WorkRight[];
}

const isOpen = ({ status }: WorkRight): boolean => status === 'authorized';

export async function loadConditions(signal: AbortSignal): Promise<ConditionsData> {
  const [profile, stop] = await Promise.all([
    getDecisionProfile(signal),
    listCandidateStopCompanies(),
  ]);
  const stopList = stop.map((row) => ({ id: row.company, name: row.company, origin: row.origin }));
  const workCountries = (profile?.workRights ?? []).filter(isOpen).map(({ country }) => country);
  return {
    profile,
    conditions: { ...decisionProfileToSearchConditions(profile, stopList), workCountries },
  };
}

const names = (draft: SearchConditionsDraft): readonly string[] =>
  draft.stopList.map((company) => company.name);

/** Стоп-лист сверяется с сервером, а не с прошлым экраном: повтор после сбоя ничего не дублирует. */
async function saveStopList(
  before: SearchConditionsDraft,
  after: SearchConditionsDraft,
): Promise<void> {
  const target = names(after);
  if (JSON.stringify(names(before)) === JSON.stringify(target)) return;
  const current = (await listCandidateStopCompanies()).map((row) => row.company);
  const key = (name: string) => name.trim().toLocaleLowerCase('ru');
  const has = (list: readonly string[], name: string) => list.some((x) => key(x) === key(name));
  for (const name of target) if (!has(current, name)) await addCandidateStopCompany(name);
  for (const name of current) if (!has(target, name)) await removeCandidateStopCompany(name);
}

const sameProfilePart = (a: SearchConditionsDraft, b: SearchConditionsDraft): boolean =>
  JSON.stringify([
    a.geography,
    a.salaryFrom.amountRubles,
    a.salaryFrom.currency,
    a.salaryFrom.showWithoutSalary,
    a.format,
  ]) ===
  JSON.stringify([
    b.geography,
    b.salaryFrom.amountRubles,
    b.salaryFrom.currency,
    b.salaryFrom.showWithoutSalary,
    b.format,
  ]);

/**
 * Право на работу после правки; `null` — его не меняли. Меняются только тронутые страны: остальное
 * берётся с сервера заново, его пишут и анкеты.
 */
async function editedRights(
  { conditions: { workCountries: before = [] }, replacedRights = [] }: ConditionsData,
  { workCountries: after = [] }: SearchConditionsDraft,
): Promise<
  (Required<Pick<ConditionsData, 'replacedRights'>> & { workRights: readonly WorkRight[] }) | null
> {
  const added = after.filter((country) => !before.includes(country));
  const removed = before.filter((country) => !after.includes(country));
  if (added.length + removed.length === 0) return null;
  const touched = new Set([...added, ...removed]);
  const stored = (await getDecisionProfile())?.workRights ?? [];
  return {
    workRights: [
      ...stored.filter(({ country }) => !touched.has(country)),
      ...replacedRights.filter(({ country }) => removed.includes(country)),
      ...added.map((country) => ({ country, status: 'authorized' as const })),
    ],
    replacedRights: [
      ...replacedRights.filter(({ country }) => !touched.has(country)),
      ...stored.filter((right) => added.includes(right.country) && !isOpen(right)),
    ],
  };
}

/** Сохраняет переход `before → after`: профиль ограничений и стоп-лист — только изменённое. */
export async function saveConditions(
  data: ConditionsData,
  after: SearchConditionsDraft,
): Promise<ConditionsData> {
  let profile = data.profile;
  const edited = await editedRights(data, after);
  const workRights = edited?.workRights;
  if (workRights || !sameProfilePart(data.conditions, after)) {
    const next = searchConditionsToDecisionProfile(after, data.profile);
    await putDecisionProfile(next, workRights);
    profile = workRights ? { ...next, workRights } : next;
  }
  await saveStopList(data.conditions, after);
  const replacedRights = edited?.replacedRights ?? data.replacedRights;
  return { profile, conditions: after, ...(replacedRights?.length ? { replacedRights } : {}) };
}
