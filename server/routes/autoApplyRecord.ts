import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { isRecordLost } from '../vacancies/recordLost';
import { linkedinJobId } from '../../shared/linkedinJobId';
import { parseVacancyLocation } from '../../shared/locationTree';
import { matchesWorkFormat } from '../../shared/workPreferences';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import { isSameVacancy, sameCompany, sameTitle } from '../domain/applyTarget/sameVacancy';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { geoConditionBlocks } from '../domain/vacancyGeoConditions';
import { withinCareerGeography } from '../vacancies/careerGeography';
import { cardOwnRecord } from '../vacancies/cardOwnRecord';
import { resolveCompanyFeatures } from '../vacancies/matchedVacancyPage';
import { resolvePoolVacancyCluster } from '../vacancies/poolVacancyCluster';
import { candidateRoleFunctionCodes } from '../vacancies/titleParse/candidateRoleFunctions';
import { createClusterFromVacancy, sourceMemberKey } from '../vacancies/vacancyDeduplicator';
import { sameVacancyTitle } from '../vacancies/vacancyIdentity';
import { evaluateTitleRole } from '../vacancies/vacancyMatcher';
import { mayWorkAt } from './autoApplyWorkRight';
import { readCampaign } from './campaignContext';
import type { RouteDeps } from './deps';
import { engineListReads } from './matchedVacancyList';
import { geoContext } from './vacancyFitGeoBlocks';

/**
 * B922: карточка объединяет записи одной должности в разных городах и местами — разные должности
 * (B752). Автоотклик уходит в одну запись, поэтому её город, формат и название сверяются отдельно:
 * при постановке в очередь и ещё раз перед самой отправкой.
 */
type EngineDeps = Pick<RouteDeps, 'multiSourceEngine'>;

const ROW_PREFIX = 'cluster-';
/** Больше записей у карточки — заведомо ложная склейка: читаются первые. */
const MAX_RECORDS = 100;

/** Почему отклик снят из очереди без отправки. */
export type RecordProblem = 'vacancy_closed' | 'role_mismatch' | 'place_mismatch' | 'place_unknown' | 'work_right';

export const isTargetRole = (title: string, roles: readonly string[]): boolean =>
  evaluateTitleRole(title, roles, candidateRoleFunctionCodes(roles)) === 'target';

export const rowIdOf = (record: Pick<UnifiedVacancy, 'id'>): string => ROW_PREFIX + record.id;

const recordIdOf = (rowId: string): string =>
  rowId.startsWith(ROW_PREFIX) ? rowId.slice(ROW_PREFIX.length) : rowId;

/** Все записи карточки: своя, источники и записи её городов. */
export function recordIdsOf(cluster: VacancyCluster): readonly string[] {
  const places = (cluster.places ?? []).flatMap(({ vacancyId, spare = [] }) => [vacancyId, ...spare]);
  const sources = cluster.sources.flatMap((source) => sourceMemberKey(source) ?? []);
  return [...new Set([recordIdOf(cluster.id), ...sources, ...places.map(recordIdOf)])];
}

/** Строки всех записей карточки: под любой из них мог быть сохранён отклик. */
export const cardRowIds = (cluster: VacancyCluster): readonly string[] => [
  ...new Set([cluster.id, ...recordIdsOf(cluster).map((id) => ROW_PREFIX + id)]),
];

/** Открытые записи: в пуле не сняты и на площадке не закрыты. */
function openRecords(deps: EngineDeps, ids: readonly string[], closed: ReadonlySet<string>): readonly UnifiedVacancy[] {
  return ids.slice(0, MAX_RECORDS).flatMap((id) => {
    const record = deps.multiSourceEngine.getVacancy?.(id);
    return record?.status === 'active' && !closed.has(id) ? [record] : [];
  });
}

/** Записи, которые площадка уже сняла: тот же набор, что отсеивает строки списка. */
export const closedRecords = (deps: EngineDeps): ReadonlySet<string> =>
  engineListReads(deps.multiSourceEngine).closedNow?.() ?? new Set<string>();

/** Место записи для сравнения; пустая строка — площадка его не назвала. */
function placeKey({ location, isRemote }: UnifiedVacancy): string {
  if (isRemote) return 'remote';
  const text = location?.trim() ?? '';
  return parseVacancyLocation({ location: text })?.city ?? text.toLocaleLowerCase('ru-RU');
}

const hasSeveralPlaces = (records: readonly UnifiedVacancy[]): boolean =>
  new Set(records.map(placeKey)).size > 1;

/** Место одной записи против условий кандидата; `null` — условия мест не называют. */
export type PlaceCheck = (record: UnifiedVacancy) => boolean | null;

/** Та же проверка географии и формата, что отбирает подборку, но для одной записи, а не для карточки. */
export function createPlaceCheck(deps: RouteDeps, candidateId: string): PlaceCheck {
  const campaign = readCampaign(deps.candidateStore, candidateId);
  const formats = deps.candidateStore.decisionProfileRepo?.get(candidateId)?.workFormats ?? [];
  const geography = campaign.careerGeography;
  const conditions = geoContext(deps, candidateId);
  return (record) => {
    const isRemote = Boolean(record.isRemote);
    if (campaign.remoteOnly && !isRemote) return false;
    if (!matchesWorkFormat(isRemote, formats)) return false;
    if (!geography) return null;
    const own = createClusterFromVacancy(record);
    const companyFeatures = resolveCompanyFeatures(own);
    if (!withinCareerGeography({ cluster: { ...own, companyFeatures } }, geography)) return false;
    const description = record.fullDescription ?? record.description;
    return !conditions || geoConditionBlocks({ description, location: record.location, isRemote }, conditions).length === 0;
  };
}

const fold = (city: string): string => city.trim().toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');

/** Город, названный кандидатом раньше, идёт первым — как у ручного отклика. */
function byWishedCity(records: readonly UnifiedVacancy[], wished: readonly string[]): readonly UnifiedVacancy[] {
  const order = wished.map(fold);
  const rank = (record: UnifiedVacancy) => {
    const index = order.indexOf(fold(placeKey(record)));
    return index < 0 ? order.length : index;
  };
  return [...records].sort((left, right) => rank(left) - rank(right));
}

/** Та же вакансия, что своя запись карточки: текст совпал, а город у записи может быть другим. */
const isOwnVacancy = (own: UnifiedVacancy, record: UnifiedVacancy): boolean =>
  record.id === own.id || isSameVacancy({ ...own, location: record.location }, record);

/** Записи карточки, на которые можно откликнуться, по местам; `null` — запись одна, сверять нечего. */
export function suitableRecords(
  deps: EngineDeps,
  cluster: VacancyCluster,
  { roles, suits, closed, wished = [] }: {
    readonly roles: readonly string[];
    readonly suits: PlaceCheck;
    readonly closed: ReadonlySet<string>;
    readonly wished?: readonly string[];
  },
): readonly (readonly UnifiedVacancy[])[] | null {
  const ids = recordIdsOf(cluster);
  if (ids.length <= 1 && cluster.sources.length <= 1) return null;
  const records = openRecords(deps, ids, closed);
  const own = cardOwnRecord(cluster, (id) => deps.multiSourceEngine.getVacancy?.(id));
  // Процент карточки посчитан по тексту её своей записи: у другой должности он чужой.
  if (!own || !sameTitle(own.title, cluster.canonicalTitle)) return [];
  const several = hasSeveralPlaces(records);
  const fitting = records.filter(
    (record) =>
      isOwnVacancy(own, record) &&
      sameTitle(record.title, cluster.canonicalTitle) &&
      sameCompany(record.company, cluster.canonicalCompany) &&
      isTargetRole(record.title, roles) &&
      (several ? suits(record) === true : suits(record) !== false),
  );
  const groups = new Map<string, readonly UnifiedVacancy[]>();
  for (const record of byWishedCity(fitting, wished)) {
    const key = placeKey(record);
    groups.set(key, [...(groups.get(key) ?? []), record]);
  }
  return [...groups.values()];
}

/** Запись стоит по этому адресу: он сам или тот же номер вакансии hh.ru или LinkedIn. */
export function isRecordAt(record: UnifiedVacancy, url: string): boolean {
  const hh = hhVacancyIdFromUrl(url);
  const linkedin = linkedinJobId(url);
  return [record.url, record.provenance.sourceUrl].some(
    (own) =>
      own !== undefined &&
      own !== '' &&
      (own === url ||
        (hh !== null && hhVacancyIdFromUrl(own) === hh) ||
        (linkedin !== null && linkedinJobId(own) === linkedin)),
  );
}

/** Запись, на которую ведёт ссылка отклика, в каком бы состоянии она ни была. */
function targetRecord(deps: EngineDeps, ids: readonly string[], url: string): UnifiedVacancy | undefined {
  const engine = deps.multiSourceEngine;
  const hh = hhVacancyIdFromUrl(url);
  const records = [...(hh ? [`src-hh-search:${hh}`] : []), ...ids.slice(0, MAX_RECORDS)].flatMap(
    (id) => engine.getVacancy?.(id) ?? [],
  );
  return records.find((record) => isRecordAt(record, url));
}

/** Снятая вакансия иногда открывается снова: столько отклик ждёт, прежде чем выйти из очереди. */
const REOPEN_WAIT_MS = 24 * 60 * 60_000;

/** Записи в пуле нет: снята давно, снята недавно или просто не прочиталась; `null` — о снятии ничего не известно. */
function goneProblem(
  { multiSourceEngine: engine }: EngineDeps,
  { clusterId, targetUrl }: CandidateAutomationQueueItem['payload'],
  now: Date,
): 'vacancy_closed' | 'wait' | null {
  const hh = hhVacancyIdFromUrl(targetUrl);
  const goneAt = (hh && engine.goneSince?.(`${ROW_PREFIX}src-hh-search:${hh}`)) || engine.goneSince?.(clusterId);
  if (!goneAt) return null;
  return now.getTime() - Date.parse(goneAt) < REOPEN_WAIT_MS ? 'wait' : 'vacancy_closed';
}

/** Ссылка не ведёт ни на одну запись карточки: одна запись — страна сверяется по ней, остальное решают прежние проверки. */
function unmatchedProblem(deps: RouteDeps, candidateId: string, ids: readonly string[]): RecordProblem | null {
  if (ids.length > 1) return 'place_unknown';
  const only = deps.multiSourceEngine.getVacancy?.(ids[0] ?? '');
  return !only || mayWorkAt(deps, candidateId, only) ? null : 'work_right';
}

/**
 * Отклик из очереди нельзя отправлять: запись по его ссылке закрыта, другая или в другом месте. `wait` — судить
 * пока не по чему: отклик остаётся в очереди и сверяется снова.
 */
export function queuedRecordProblem(
  deps: RouteDeps,
  { candidateId, payload }: CandidateAutomationQueueItem,
  roles: readonly string[],
  now = new Date(),
): RecordProblem | 'wait' | null {
  const cluster = resolvePoolVacancyCluster(deps.multiSourceEngine, payload.clusterId);
  // Записи по отклику в базе нет, а карточка держит чужие объявления: не уходит, по сроку снимается с причиной.
  if (!cluster || isRecordLost(deps.multiSourceEngine, payload.clusterId)) return goneProblem(deps, payload, now) ?? 'wait';
  const ids = [...new Set([recordIdOf(payload.clusterId), ...recordIdsOf(cluster)])];
  const record = targetRecord(deps, ids, payload.targetUrl);
  if (!record) return goneProblem(deps, payload, now) ?? unmatchedProblem(deps, candidateId, ids);
  const closed = closedRecords(deps);
  if (record.status !== 'active') return 'vacancy_closed';
  // Набор снятых отстаёт на минуту: живая запись в нём — только что открытая снова.
  if (closed.has(record.id)) return 'wait';
  const isRenamed = !sameTitle(record.title, payload.title);
  if (isRenamed && !(sameVacancyTitle(record.title, payload.title) && isTargetRole(record.title, roles))) return 'role_mismatch';
  // Письмо и резюме собраны по записи карточки отклика: на другую вакансию они не уходят.
  const own = cardOwnRecord({ ...cluster, id: payload.clusterId }, (id) => deps.multiSourceEngine.getVacancy?.(id));
  if (!own) {
    // Закрыта — снимаем сразу. Пропала без следа — ждём, но не дольше срока одобрения (`removeNotFound`).
    const isClosed = deps.multiSourceEngine.getVacancy?.(recordIdOf(payload.clusterId)) !== undefined;
    return isClosed ? 'vacancy_closed' : (goneProblem(deps, payload, now) ?? 'wait');
  }
  if (!isOwnVacancy(own, record)) return 'role_mismatch';
  const suits = createPlaceCheck(deps, candidateId)(record);
  if (suits === false) return 'place_mismatch';
  if (suits === null && hasSeveralPlaces(openRecords(deps, ids, closed))) return 'place_unknown';
  return mayWorkAt(deps, candidateId, record) ? null : 'work_right';
}
