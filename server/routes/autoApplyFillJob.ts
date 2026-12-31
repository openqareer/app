import { DatabaseSync } from 'node:sqlite';
import { setImmediate as nextTurn } from 'node:timers/promises';
import type { FastifyInstance } from 'fastify';
import type { AutoApplyPlatform } from '../../shared/autoApply';
import { knownAtsAddress } from '../../shared/atsForm';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { preferredApplySource } from '../../shared/hhVacancySource';
import { linkedinJobId } from '../../shared/linkedinJobId';
import { vacancyFitPercent } from '../../shared/vacancyFitPercent';
import { autoApplyEnabled } from '../auth/autoApplyAccess';
import { userDirectoryFor } from '../auth/userDirectory';
import { acceptedScope, hasAutoApplyMandate } from '../candidate/applyMandate';
import { fillAutoApplyQueue, type AutoApplyFillPorts, type AutoApplyVacancy } from '../candidate/autoApplyFill';
import { platformStopOf } from '../candidate/autoApplyStops';
import { type CandidateAutomationQueueItem, SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { SqliteManualApplyRepository } from '../candidate/sqliteManualApplyRepository';
import { SqliteQuestionnaireRepository } from '../candidate/sqliteQuestionnaireRepository';
import { autoApplyMinimumFit, mayHaveSent } from '../domain/autoApply';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { foreignSites, hasLetterContacts, letterSites } from '../domain/letterProfile';
import { candidateGenderOf } from '../domain/candidateGenderOf';
import { EMPTY_RESUME_DRAFT } from '../domain/resumeDraft';
import { russianTextProblems } from '../domain/russianText';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { rowIds } from '../domain/sentApplication';
import { sentVacancyKeys, vacancyKeys } from '../domain/vacancyKeys';
import { resolveSendableCluster } from '../vacancies/recordLost';
import { isSiteFormPaused, readSiteForm, type SiteFormReader } from '../vacancies/siteFormReader';
import type { CandidateAutomationRules } from '../domain/candidateAutomation';
import { ensureSavedApplication } from './automationSavedApplication';
import { hasMaxPlan, siteFormOf } from './autoApplyPorts';
import { cardRowIds, closedRecords, createPlaceCheck, isRecordAt, isTargetRole, rowIdOf, suitableRecords } from './autoApplyRecord';
import { hasAutoApplyResume, prepareAutoApplyResume } from './autoApplyResume';
import { handToCandidate, waitingForCheck } from './autoApplyHandOver';
import { formAnswersOf, holdVacancy, isHeld, keepHeld } from './autoApplyFormAnswers';
import { checkAutoApplyLetter, createLetterMarker, type LetterMarker } from './autoApplyLetterCheck';
import { byHandReason, siteFormVerdict } from './autoApplySiteForm';
import { createWorkRightFilter } from './autoApplyWorkRight';
import { readCampaign } from './campaignContext';
import { readB640PoolRows } from './b640MatchedVacancyRoutes';
import { readB640ListContext } from './b640VacancyContext';
import type { RouteDeps } from './deps';
import { prepareFormAnswers, type QueuedLetterWriter } from './manualApplyRoutes';
import type { ResumeEditDeps } from './resumeEditRoutes';

/** Очередь на день собирается порциями: по три письма за проход. */
const TICK_MS = 10 * 60_000;
/** Первый проход — не в окне здоровья выката. */
const FIRST_RUN_MS = 5 * 60_000;
/** Письмо не написалось — к этой вакансии возвращаемся через сутки, проход идёт к следующим. */
const LETTER_RETRY_MS = 24 * 60 * 60_000;

/** Источник на карточке отклика: площадка вакансии словами. */
const SOURCES: Readonly<Record<AutoApplyPlatform, string>> = {
  hh: 'hh.ru',
  linkedin: 'LinkedIn',
  site: 'сайт компании',
};

interface Route {
  readonly platform: AutoApplyPlatform;
  readonly url: string;
}

/**
 * Куда откликаться на вакансию: hh.ru, если она там есть, форма работодателя на узнанной площадке,
 * иначе LinkedIn, если вакансия только там.
 */
function routeOf(cluster: Pick<MatchedVacancyItem['cluster'], 'sources' | 'primaryUrl'>, platforms: readonly AutoApplyPlatform[]): Route | null {
  const { hh, url } = preferredApplySource(cluster);
  if (hh && platforms.includes('hh') && hhVacancyIdFromUrl(url) !== null) return { platform: 'hh', url };
  if (!hh && platforms.includes('site') && knownAtsAddress(url)) return { platform: 'site', url };
  if (!platforms.includes('linkedin')) return null;
  const linkedin = [...(hh ? [] : [url]), ...cluster.sources.flatMap(({ sourceUrl }) => sourceUrl ?? [])].find(
    (one) => linkedinJobId(one) !== null,
  );
  // Вакансия есть на сайте компании: там отклик ближе к работодателю, чем в LinkedIn.
  const elsewhere = !hh && linkedinJobId(url) === null;
  return linkedin && !elsewhere ? { platform: 'linkedin', url: linkedin } : null;
}

/** Записи карточки, на которые можно откликнуться, по местам; `null` — запись одна. */
type RecordGroups = readonly (readonly UnifiedVacancy[])[] | null;

/** Первое подходящее место, где откликнуться можно, и запись, на которую ведёт ссылка. */
function recordRoute(
  cluster: MatchedVacancyItem['cluster'],
  groups: NonNullable<RecordGroups>,
  platforms: readonly AutoApplyPlatform[],
): (Route & { readonly record: UnifiedVacancy }) | null {
  for (const records of groups) {
    const primary = records.find(({ url }) => url === cluster.primaryUrl) ?? records[0]!;
    const route = routeOf({ primaryUrl: primary.url, sources: records.map(({ provenance }) => provenance) }, platforms);
    const record = route && records.find((one) => isRecordAt(one, route.url));
    if (route && record) return { ...route, record };
  }
  return null;
}

const urlsOf = ({ primaryUrl, sources }: MatchedVacancyItem['cluster']): readonly string[] =>
  [...new Set([primaryUrl, ...sources.flatMap(({ sourceUrl }) => sourceUrl ?? [])])];

/** Условия, которые не сошлись; город и формат карточки не в счёт, когда записи сверены по одной. */
function hasBlocks({ fitView }: MatchedVacancyItem['explanation'], groups: RecordGroups): boolean {
  const blocks = fitView?.result?.conditionBlocks ?? [];
  return blocks.some(({ requirementId }) => groups === null || !requirementId.startsWith('geo:'));
}

/**
 * Строка подборки, на которую приложение откликается само по этому правилу; иначе `null`. У карточки
 * с несколькими записями отклик, письмо и резюме берутся по той записи, на которую ведёт ссылка.
 */
export function autoApplyVacancyOf(
  item: MatchedVacancyItem,
  roles: readonly string[],
  platforms: readonly AutoApplyPlatform[] = ['hh'],
  readGroups: () => RecordGroups = () => null,
): AutoApplyVacancy | null {
  const { cluster, explanation } = item;
  if (explanation.roleMatch !== 'target' || !isTargetRole(cluster.canonicalTitle, roles)) return null;
  const groups = readGroups();
  // Город, формат или занятость не подходят: такой отклик кандидат сам бы не отправил.
  if (hasBlocks(explanation, groups)) return null;
  const found = groups && recordRoute(cluster, groups, platforms);
  const route = groups ? found : routeOf(cluster, platforms);
  if (!route) return null;
  return {
    platform: route.platform,
    clusterId: found ? rowIdOf(found.record) : cluster.id,
    ...(found ? { cardIds: cardRowIds(cluster), cardUrls: urlsOf(cluster) } : {}),
    title: found?.record.title ?? cluster.canonicalTitle,
    company: cluster.canonicalCompany,
    targetUrl: route.url,
    fit: vacancyFitPercent(explanation.fitView),
    requirements: explanation.requirements ?? { matched: 0, total: 0 },
  };
}

/** Письма, которые не написались: ключ кандидата и вакансии — до какого времени не пробовать. */
class LetterRetries {
  private readonly until = new Map<string, number>();
  private readonly key = (candidateId: string, clusterId: string) => `${candidateId}\n${clusterId}`;

  postpone(candidateId: string, clusterId: string, now = Date.now()): void {
    for (const [key, time] of this.until) if (time <= now) this.until.delete(key);
    this.until.set(this.key(candidateId, clusterId), now + LETTER_RETRY_MS);
  }

  waits(candidateId: string, clusterId: string, now = Date.now()): boolean {
    return (this.until.get(this.key(candidateId, clusterId)) ?? 0) > now;
  }
}

/** Записи подборки читаются до секунды: столько подряд веб-поток занят, потом отвечает людям. */
const SLICE_MS = 20;

const errorName = (error: unknown): string => (error instanceof Error ? error.name : 'UnknownError');

/**
 * Только письмо модели по фактам профиля: шаблон без фактов сам не уходит. Ссылок и контактов модель
 * не получает, поэтому в письме они могли прийти лишь из чужого текста вакансии.
 */
function letterOf(written: Awaited<ReturnType<QueuedLetterWriter>>): string | null {
  const source = (written?.pitch as { bodySource?: string } | undefined)?.bodySource;
  return written && source === 'model' ? written.text : null;
}

/** Все строки черновика резюме, в каком бы поле они ни стояли. */
function stringsOf(value: unknown): readonly string[] {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(stringsOf) : [];
}

/** Адрес в письме, которого нет ни у кандидата, ни в названии компании: он пришёл из текста вакансии. */
function hasForeignSite(deps: RouteDeps, candidateId: string, clusterId: string, text: string): boolean {
  if (letterSites(text).length === 0) return false;
  const { memory, resume } = deps.candidateStore.getSnapshot(candidateId);
  const company = deps.multiSourceEngine.getActiveCluster(clusterId)?.canonicalCompany ?? '';
  const known = [...memory.map(({ statement }) => statement), ...stringsOf(resume), company];
  return foreignSites(text, known.join('\n')).length > 0;
}

/** B981: чужой род, «вы» с «ты» или «вырос выручку» — такое письмо отправляет только кандидат. */
function hasRussianProblems(deps: RouteDeps, candidateId: string, clusterId: string, text: string): boolean {
  const snapshot = deps.candidateStore.getSnapshot(candidateId);
  const facts = snapshot.memory.filter(({ status }) => status === 'confirmed' || status === 'corrected');
  const gender = candidateGenderOf(snapshot.resume?.draft ?? EMPTY_RESUME_DRAFT, facts);
  const cluster = deps.multiSourceEngine.getActiveCluster(clusterId);
  const names = [cluster?.canonicalTitle, cluster?.canonicalCompany].flatMap((name) => (name ? [name] : []));
  return russianTextProblems(text, { ...(gender ? { gender } : {}), names, informalAllowed: false }).length > 0;
}

/** Уйдёт без кандидата: ни контактов, ни чужого адреса, которые мог подставить текст вакансии. */
function goesAlone(deps: RouteDeps, candidateId: string, clusterId: string, text: string): boolean {
  return !hasLetterContacts(text) && !hasForeignSite(deps, candidateId, clusterId, text);
}

/** Площадка не ждёт шага кандидата и не выключена, а приложению есть что приложить к отклику. */
function isPlatformReady({ deps, hh }: { deps: RouteDeps; hh: SqliteHhSessionRepository }, candidateId: string, platform: AutoApplyPlatform): boolean {
  const actions = deps.candidateActionRepository;
  if (!actions || platformStopOf(actions, candidateId, platform)) return false;
  if (platform === 'hh') return Boolean(hh.getSnapshot(candidateId)?.resumes.length);
  return !actions.isKillSwitchActive(platform, candidateId) && hasAutoApplyResume(deps, candidateId);
}

/**
 * Один отклик на карточку: черновик, ручной, старый или автоотклик на любую её запись, в каком бы
 * городе она ни была, занимает всю карточку.
 */
export function isAnswered(
  { deps, hh }: { readonly deps: RouteDeps; readonly hh: SqliteHhSessionRepository },
  candidateId: string,
  { clusterId, cardIds = [], cardUrls = [], title, company, targetUrl }: AutoApplyVacancy,
): boolean {
  const ids = [...new Set([clusterId, ...cardIds])];
  const urls = [...new Set([targetUrl, ...cardUrls])];
  const rows = new Set(ids.flatMap(rowIds));
  const applications = deps.candidateStore.listApplications(candidateId);
  if (applications.some((card) => card.clusterId !== null && rows.has(card.clusterId))) return true;
  if (deps.candidateStore.findSentApplication(candidateId, { clusterId, title, urls }) !== null) return true;
  const keys = vacancyKeys({ clusterId, cardIds: ids, title, company, urls });
  const sent = sentVacancyKeys(applications);
  // Пустой владелец: закрепить вакансию мог и кандидат, и прежний автоотклик.
  if (keys.some((key) => sent.has(key)) || deps.candidateActionRepository?.isVacancyTaken(candidateId, '', keys)) return true;
  return urls.some((url) => {
    const vacancyId = hhVacancyIdFromUrl(url);
    return vacancyId !== null && hh.attemptsFor(candidateId, vacancyId).some(mayHaveSent);
  });
}

function saveCard(
  app: Pick<FastifyInstance, 'log'>,
  deps: RouteDeps,
  candidateId: string,
  { clusterId, platform, targetUrl }: AutoApplyVacancy,
): string | null {
  // Карточка отклика — та запись, на которую он уходит, а не главный город склейки.
  const cluster = resolveSendableCluster(deps.multiSourceEngine, clusterId);
  return cluster ? ensureSavedApplication(deps, app.log, candidateId, { cluster, source: SOURCES[platform], url: targetUrl }) : null;
}

interface FillStores {
  readonly repository: SqliteCandidateAutomationRepository;
  readonly hh: SqliteHhSessionRepository;
  readonly forms: SqliteQuestionnaireRepository;
  /** Очередь откликов, которые кандидат отправляет сам. */
  readonly manual: SqliteManualApplyRepository;
}

/** Пишет письмо и оставляет его на экране письма: кандидат одобряет ровно тот текст, что уйдёт. */
export type AutoApplyLetterWriter = QueuedLetterWriter;

/** Письмо, которое можно отправить без кандидата; `null` — не написалось или в нём чужой адрес. */
async function safeLetter(
  app: Pick<FastifyInstance, 'log'>,
  deps: ResumeEditDeps,
  writeLetter: AutoApplyLetterWriter,
  candidateId: string,
  clusterId: string,
  wish?: string,
): Promise<string | null> {
  const letter = letterOf(
    await writeLetter(deps, app, candidateId, clusterId, wish).catch((error: unknown) => {
      app.log.warn({ errorName: errorName(error), clusterId }, 'auto-apply-letter-failed');
      return null;
    }),
  );
  return letter && goesAlone(deps, candidateId, clusterId, letter) ? letter : null;
}

export async function readVacancies(
  app: Pick<FastifyInstance, 'log'>,
  deps: RouteDeps,
  candidateId: string,
  { roles, minimumMatchPercent }: CandidateAutomationRules,
  platforms: readonly AutoApplyPlatform[],
  /** Счёт для экрана по черновику правил отметку последнего прохода не меняет. */
  isPass = true,
): Promise<readonly AutoApplyVacancy[]> {
  const rows = (await readB640PoolRows(deps, app, candidateId, readB640ListContext(deps, candidateId), {})) ?? [];
  const minimum = autoApplyMinimumFit(minimumMatchPercent);
  const workRight = createWorkRightFilter(deps, candidateId);
  const choice = {
    roles,
    suits: workRight.suits(createPlaceCheck(deps, candidateId)),
    closed: closedRecords(deps),
    wished: readCampaign(deps.candidateStore, candidateId).careerGeography?.labels,
  };
  // Записи читаются только у карточек, которые проходят по проценту.
  const fitting = rows.filter(({ explanation }) => (vacancyFitPercent(explanation.fitView) ?? -1) >= minimum);
  const found: AutoApplyVacancy[] = [];
  let sliceStart = performance.now();
  for (const item of fitting) {
    const vacancy = workRight.choose(item, () =>
      autoApplyVacancyOf(item, roles, platforms, () => suitableRecords(deps, item.cluster, choice)));
    if (vacancy) found.push(vacancy);
    if (performance.now() - sliceStart < SLICE_MS) continue;
    await nextTurn();
    sliceStart = performance.now();
  }
  if (isPass) workRight.done();
  return found;
}

/** Отклики, где последнее нажатие за кандидатом: они ждут его в ручной очереди. */
function byHandPorts(deps: RouteDeps, manual: SqliteManualApplyRepository): AutoApplyFillPorts['byHand'] {
  const reasonOf = (candidateId: string, clusterId: string) =>
    byHandReason(siteFormOf(deps, clusterId)?.url, acceptedScope(deps.capabilityConsentStore, candidateId).terms);
  return {
    isFor: (candidateId, { clusterId }) => reasonOf(candidateId, clusterId) !== null,
    waiting: (candidateId) => waitingForCheck(manual, candidateId),
    handOver: (candidateId, vacancy, applicationId, now) => {
      const reason = reasonOf(candidateId, vacancy.clusterId);
      return reason !== null && handToCandidate(deps, manual, candidateId, vacancy, applicationId, now, reason);
    },
  };
}

/** Вакансии прохода; ждущие ответов, которых среди них уже нет, забываются. */
async function passVacancies(
  app: Pick<FastifyInstance, 'log'>,
  source: Parameters<typeof isAnswered>[0] & { readonly deps: RouteDeps },
  candidateId: string,
  rules: CandidateAutomationRules,
  platforms: readonly AutoApplyPlatform[],
): Promise<readonly AutoApplyVacancy[]> {
  const found = await readVacancies(app, source.deps, candidateId, rules, platforms);
  if (!platforms.includes('site')) return found;
  const open = new Map(found.map((vacancy) => [vacancy.clusterId, vacancy]));
  keepHeld(source.deps, candidateId, (clusterId) => {
    const vacancy = open.get(clusterId);
    return vacancy !== undefined && !isAnswered(source, candidateId, vacancy);
  });
  return found;
}

interface FormSource extends Pick<FillStores, 'repository' | 'forms'> {
  readonly app: Pick<FastifyInstance, 'log'>;
  readonly deps: ResumeEditDeps;
  readonly readForm: SiteFormReader;
  readonly retries: LetterRetries;
}

/** Форма спрашивает то, на что отвечает только кандидат. */
async function asksCandidate(
  { app, deps, repository, forms, readForm, retries }: FormSource,
  candidateId: string,
  { platform, clusterId }: AutoApplyVacancy,
): Promise<boolean> {
  if (platform !== 'site') return false;
  const verdict = await siteFormVerdict(deps, forms, readForm, candidateId, clusterId, (problem) =>
    app.log.warn({ clusterId, ...problem }, 'auto-apply-form-unread'),
    formAnswersOf(repository, candidateId),
  );
  if (typeof verdict === 'object') holdVacancy(deps, candidateId, clusterId, verdict.waitsFor);
  // Сбой чтения не откладывает вакансию: форма читается снова в следующий проход.
  if (verdict === 'candidate') retries.postpone(candidateId, clusterId);
  return verdict !== 'goes';
}

export function createAutoApplyFillPorts(
  app: Pick<FastifyInstance, 'log'>,
  deps: ResumeEditDeps,
  { repository, hh, forms, manual }: FillStores,
  writeLetter: AutoApplyLetterWriter,
  readForm: SiteFormReader = readSiteForm,
  markLetter: LetterMarker = createLetterMarker(app, deps),
): AutoApplyFillPorts {
  const retries = new LetterRetries();
  return {
    repository,
    isAllowed: async (candidateId) =>
      hasAutoApplyMandate(deps.capabilityConsentStore, candidateId) && (await hasMaxPlan(deps, candidateId)),
    isReady: (candidateId, platform) => isPlatformReady({ deps, hh }, candidateId, platform),
    vacancies: (candidateId, rules, platforms) => passVacancies(app, { deps, hh }, candidateId, rules, platforms),
    fitsRoles: ({ payload }, roles) => isTargetRole(payload.title, roles),
    applications: (candidateId) => deps.candidateStore.listApplications(candidateId),
    isTaken: (candidateId, vacancy) =>
      retries.waits(candidateId, vacancy.clusterId) ||
      isHeld(deps, candidateId, vacancy.clusterId, () => formAnswersOf(repository, candidateId)) ||
      isAnswered({ deps, hh }, candidateId, vacancy),
    saveCard: (candidateId, vacancy) => saveCard(app, deps, candidateId, vacancy),
    isGone: (clusterId) => goneBeforeLetter(app, deps, clusterId),
    writeLetter: async (candidateId, clusterId) => {
      const letter = await safeLetter(app, deps, writeLetter, candidateId, clusterId);
      if (!letter) retries.postpone(candidateId, clusterId);
      return letter;
    },
    checkLetter: (candidateId, clusterId, letter) =>
      checkAutoApplyLetter(
        (text) => markLetter(candidateId, text),
        (wish) => safeLetter(app, deps, writeLetter, candidateId, clusterId, wish),
        letter,
      ),
    letterWaits: (candidateId, { clusterId }, letter) => hasRussianProblems(deps, candidateId, clusterId, letter),
    isFormPaused: ({ clusterId }) => {
      const form = siteFormOf(deps, clusterId);
      return form !== null && isSiteFormPaused(form.url);
    },
    asksCandidate: (candidateId, vacancy) => asksCandidate({ app, deps, repository, forms, readForm, retries }, candidateId, vacancy),
    prepareForm: async (candidateId, { platform, clusterId, targetUrl }) => {
      if (platform === 'hh') return;
      await prepareFormAnswers(deps, forms, candidateId, { vacancyId: clusterId, url: targetUrl });
      await prepareAutoApplyResume(deps, candidateId, clusterId);
    },
    byHand: byHandPorts(deps, manual),
  };
}

/** B909: та же проверка, что у открытой карточки. Сбой сверки подготовку не останавливает. */
async function goneBeforeLetter(app: Pick<FastifyInstance, 'log'>, deps: RouteDeps, clusterId: string): Promise<boolean> {
  if (deps.config.livenessBeforeApply !== true) return false;
  const cluster = resolveSendableCluster(deps.multiSourceEngine, clusterId);
  if (!cluster) return false;
  try {
    return (await deps.multiSourceEngine.openedVacancyGone?.(cluster, true)) ?? false;
  } catch (error: unknown) {
    app.log.warn({ errorName: errorName(error) }, 'auto-apply-liveness-failed');
    return false;
  }
}

async function flaggedCandidates(deps: RouteDeps, ids: readonly string[]): Promise<readonly string[]> {
  if (ids.length === 0) return [];
  const database = new DatabaseSync(deps.config.databasePath, { readOnly: true });
  try {
    const users = await userDirectoryFor(deps.config, database).usersOfCandidates(ids);
    return ids.filter((id) => {
      const user = users.get(id);
      return user?.role === 'candidate' && autoApplyEnabled(deps.config, user.username);
    });
  } finally {
    database.close();
  }
}

/** Проход по всем, у кого автоотклики включены; сбой одного кандидата остальных не держит. */
export async function runAutoApplyFill(
  app: Pick<FastifyInstance, 'log'>,
  deps: RouteDeps,
  ports: AutoApplyFillPorts,
): Promise<void> {
  const enabled = ports.repository.listEnabledCandidateIds(new Date().toISOString());
  for (const candidateId of await flaggedCandidates(deps, enabled)) {
    try {
      const added = await fillAutoApplyQueue(ports, candidateId);
      if (added > 0) app.log.info({ candidateId, added }, 'auto-apply-filled');
    } catch (error) {
      app.log.error({ errorName: errorName(error), candidateId }, 'auto-apply-fill-failed');
    }
  }
}

export interface AutoApplyLetters {
  /** Кандидат одобрил письмо отклика: отклик из очереди уходит с этим текстом. */
  approved(candidateId: string, clusterId: string, text: string): void;
  /** Одобрено новое резюме: уходит отклик, который ждал только его, с этим же письмом. */
  resumeApproved(candidateId: string, clusterId: string, text: string): void;
  /** Письмо собрали заново: в очереди тот же текст. С контактом или чужим адресом он ждёт одобрения. */
  replaced(candidateId: string, clusterId: string, text: string): void;
  /** Письмо, с которым уходит этот отклик: его одобрил кандидат или его правило. */
  goingText(candidateId: string, clusterId: string, applicationId: string): string | null;
}

export function goingLetterText(
  item: Pick<CandidateAutomationQueueItem, 'applicationId' | 'payload'> | null,
  applicationId: string,
): string | null {
  if (item?.applicationId !== applicationId || !item.payload.approvalType) return null;
  return item.payload.letterText.trim() ? item.payload.letterText : null;
}

/** Письмо собрали заново. Без итога сверки отклик по правилу не уходит, поэтому экран её не ждёт. */
const replacedLetter =
  (app: Pick<FastifyInstance, 'log'>, deps: ResumeEditDeps, repository: FillStores['repository'], markLetter: LetterMarker): AutoApplyLetters['replaced'] =>
  (candidateId, clusterId, text) => {
    const goes = goesAlone(deps, candidateId, clusterId, text) && !hasRussianProblems(deps, candidateId, clusterId, text);
    if (!repository.replaceLetter(candidateId, clusterId, text, goes)) return;
    void markLetter(candidateId, text)
      .then((mark) => mark && repository.markLetter(candidateId, clusterId, mark))
      .catch((error: unknown) => app.log.warn({ errorName: errorName(error), clusterId }, 'auto-apply-letter-check-failed'));
  };

/**
 * B922: наполнение очереди автооткликов. Без имён в `OPENQAREER_AUTO_APPLY_USERNAMES` ничего не
 * запускается и не открывается.
 */
export function startAutoApplyFill(
  app: FastifyInstance,
  deps: ResumeEditDeps,
  writeLetter: AutoApplyLetterWriter,
): AutoApplyLetters | null {
  if (!deps.config.autoApplyUsernames?.length) return null;
  const options = { databasePath: deps.config.databasePath, encryptionKey: deps.config.dataEncryptionKey };
  const database = new DatabaseSync(deps.config.databasePath);
  const stores = {
    manual: new SqliteManualApplyRepository(database, deps.config.dataEncryptionKey),
    repository: new SqliteCandidateAutomationRepository(options),
    hh: new SqliteHhSessionRepository(options),
    forms: new SqliteQuestionnaireRepository(options),
  };
  const markLetter = createLetterMarker(app, deps);
  const ports = createAutoApplyFillPorts(app, deps, stores, writeLetter, readSiteForm, markLetter);
  let running: Promise<void> | null = null;
  const run = () => {
    running ??= runAutoApplyFill(app, deps, ports)
      .catch((error: unknown) => app.log.error({ errorName: errorName(error) }, 'auto-apply-fill-pass-failed'))
      .finally(() => {
        running = null;
      });
  };
  const first = setTimeout(run, FIRST_RUN_MS);
  const timer = setInterval(run, TICK_MS);
  first.unref();
  timer.unref();
  app.addHook('onClose', async () => {
    clearTimeout(first);
    clearInterval(timer);
    await running;
    stores.repository.close();
    stores.hh.close();
    stores.forms.close();
    database.close();
  });
  return {
    approved: (candidateId, clusterId, text) => void stores.repository.approveLetter(candidateId, clusterId, text),
    goingText: (candidateId, clusterId, applicationId) =>
      goingLetterText(stores.repository.getQueueItemByCluster(candidateId, clusterId), applicationId),
    resumeApproved: (candidateId, clusterId, text) => stores.repository.approveResume(candidateId, clusterId, text),
    replaced: replacedLetter(app, deps, stores.repository, markLetter),
  };
}
