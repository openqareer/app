import type { AutoApplyVacancy } from '../candidate/autoApplyFill';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { hasWorkRightFacts, workRightProblem, type WorkRightFacts, type WorkRightTarget } from '../domain/vacancyWorkRight';
import { cardOwnRecord } from '../vacancies/cardOwnRecord';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import type { PlaceCheck } from './autoApplyRecord';
import type { RouteDeps } from './deps';

/**
 * B922: автоотклик не уходит в страну, где кандидат не вправе работать. Вручную откликнуться он может
 * всегда. Если из-за этого ничего не уходит, настройки просят назвать страны.
 */
const factsOf = (deps: Pick<RouteDeps, 'candidateStore'>, candidateId: string): WorkRightFacts =>
  deps.candidateStore.decisionProfileRepo?.get(candidateId);

const recordTarget = (record: UnifiedVacancy): WorkRightTarget => ({
  title: record.title,
  location: record.location,
  isRemote: Boolean(record.isRemote),
  remoteScope: record.remoteScope,
  description: record.fullDescription || record.description,
  currency: record.salary?.currency,
});

/** Записи в пуле нет: судим по тому, что сохранила карточка. */
const cardTarget = (cluster: VacancyCluster): WorkRightTarget => ({
  title: cluster.canonicalTitle,
  location: cluster.canonicalLocation,
  isRemote: Boolean(cluster.isRemote),
  remoteScope: cluster.remoteScope,
  description: cluster.descriptionSummary ?? '',
  currency: cluster.salary?.currency,
});

export const mayWorkAt = (deps: Pick<RouteDeps, 'candidateStore'>, candidateId: string, record: UnifiedVacancy): boolean =>
  workRightProblem(recordTarget(record), factsOf(deps, candidateId)) === null;

interface Pass {
  readonly facts: string;
  readonly skipped: number;
  readonly taken: number;
}
/** Итог последнего прохода живёт, пока жив сервер: следующий проход через десять минут его обновит. */
const passes = new WeakMap<object, Map<string, Pass>>();

const markOf = (facts: WorkRightFacts): string => JSON.stringify([facts?.citizenship ?? [], facts?.workRights ?? []]);

function savePass(store: object, candidateId: string, pass: Pass): void {
  const known = passes.get(store) ?? new Map<string, Pass>();
  passes.set(store, new Map([...known, [candidateId, pass]]));
}

/** Просить страны: из-за них есть пропуски, а кандидат ни одной не назвал или не прошло ничего. */
export function needsWorkCountries(deps: Pick<RouteDeps, 'candidateStore'>, candidateId: string): boolean {
  const pass = passes.get(deps.candidateStore)?.get(candidateId);
  const facts = factsOf(deps, candidateId);
  if (!pass || pass.skipped === 0 || pass.facts !== markOf(facts)) return false;
  return pass.taken === 0 || !hasWorkRightFacts(facts);
}

export interface WorkRightFilter {
  /** Место записи с учётом права на работу: из нескольких мест карточки берётся доступное. */
  suits(place: PlaceCheck): PlaceCheck;
  /** Вакансия, если кандидат вправе там работать; пропуски считаются. */
  choose(item: MatchedVacancyItem, read: () => AutoApplyVacancy | null): AutoApplyVacancy | null;
  done(): void;
}

export function createWorkRightFilter(
  deps: Pick<RouteDeps, 'candidateStore' | 'multiSourceEngine'>,
  candidateId: string,
): WorkRightFilter {
  const facts = factsOf(deps, candidateId);
  let refused = false;
  let skipped = 0;
  let taken = 0;
  const isOpen = (target: WorkRightTarget): boolean => {
    const open = workRightProblem(target, facts) === null;
    refused ||= !open;
    return open;
  };
  const ownTarget = (cluster: VacancyCluster): WorkRightTarget => {
    const own = cardOwnRecord(cluster, (id) => deps.multiSourceEngine.getVacancy?.(id));
    if (!own) return cardTarget(cluster);
    // Область удалёнки основной записи подборка уже посчитала: полный текст второй раз не разбираем.
    const scope = cluster.id.endsWith(own.id) ? cluster.remoteScope : undefined;
    return { ...recordTarget(own), remoteScope: own.remoteScope ?? scope };
  };
  return {
    suits: (place) => (record) => {
      const suits = place(record);
      return suits !== false && !isOpen(recordTarget(record)) ? false : suits;
    },
    choose: (item, read) => {
      refused = false;
      const vacancy = read();
      // У карточки с несколькими записями место уже сверено через `suits`.
      const chosen = vacancy && (vacancy.cardIds || isOpen(ownTarget(item.cluster))) ? vacancy : null;
      if (chosen) taken += 1;
      else if (refused) skipped += 1;
      return chosen;
    },
    done: () => savePass(deps.candidateStore, candidateId, { facts: markOf(facts), skipped, taken }),
  };
}
