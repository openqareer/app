import { t } from '../../shared/i18n/t';
import { publicEmployerName } from '../../shared/privateEmployer';
import type { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  MANUAL_APPLY_REASONS,
  manualApplyHost,
  manualApplyUrl,
  type ManualApplyItem,
  type ManualApplyReason,
} from '../../shared/manualApply';
import { preferredApplySource } from '../../shared/hhVacancySource';
import {
  SqliteManualApplyRepository,
  type StoredManualApply,
} from '../candidate/sqliteManualApplyRepository';
import { userDirectoryFor } from '../auth/userDirectory';
import { candidateFlagsFor } from '../candidate/hhRaiseQueue';
import { SqliteQuestionnaireRepository } from '../candidate/sqliteQuestionnaireRepository';
import { knownAnswers, skillYearAnswers, standardQuestions } from '../domain/manualApplyQuestions';
import { profileWorkplaces } from '../candidate/profileWorkplaces';
import { letterFactSource, type LetterFactSource } from '../domain/letterFreshness';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { resolveSendableCluster } from '../vacancies/recordLost';
import { snapshotWithDescription } from './applicationVacancyText';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { ApplicationView } from '../domain/applicationDerivedFields';
import { knownAtsAddress } from '../../shared/atsForm';
import { siteFormOf } from './autoApplyPorts';
import { archiveClosedCards } from './closedVacancyCard';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';
import { latestLetterApproval } from './letterApprovalRead';
import { goneBeforeApply, recheckQueue, withoutClosed } from './manualQueueLiveness';
import type { QueueLetterReader } from './queueLetter';
import { appliesOnHh } from '../vacancies/applyOnHh';
import { prepareVacancyLang } from './resumeDefaultLang';
import { prepareLetterResume } from './letterApprovalResume';
import { poolReader, questionnaireView, type Signed } from './questionnaireRoutes';
import { refuseWhenSent } from './sentApplicationGuard';
import type { ResumeEditDeps } from './resumeEditRoutes';
import { prepareTariffQuota, releaseTariffQuota } from './tariffQuotaGuard';

/**
 * B787: очередь «отправить вручную». Письмо, резюме и ответы собираются в фоне при постановке;
 * на площадку от имени кандидата ничего не отправляется.
 */
export interface ManualApplyService {
  /** Собранное для очереди письмо; если оно собирается — дождаться. `null` — его там нет. */
  preparedPitch(candidateId: string, vacancyId: string): Promise<object | null>;
}

export type QueuedLetterWriter = (
  deps: RouteDeps,
  request: Pick<FastifyRequest, 'log'>,
  candidateId: string,
  vacancyId: string,
  /** B1012: написать заново с этой добавкой к запросу, а не взять готовое. */
  wish?: string,
) => Promise<{ readonly text: string; readonly pitch: unknown } | null>;

/** Письма очереди: собрать новое и прочитать то, что сейчас показывает экран. */
export interface QueueLetters {
  readonly write: QueuedLetterWriter;
  readonly reader: (candidateId: string) => Promise<QueueLetterReader>;
}

type Bound = ResumeEditDeps & {
  readonly queue: SqliteManualApplyRepository;
  readonly hh: SqliteHhSessionRepository;
  readonly forms: SqliteQuestionnaireRepository;
  readonly letters: QueueLetters;
  readonly inFlight: Map<string, Promise<void>>;
  /** B649: фоновая задача кандидата без флага нового кабинета не берёт. */
  readonly flagsFor: (candidateIds: readonly string[]) => Promise<(candidateId: string) => boolean>;
};
/** Фону нужен только журнал запроса. */
type LogContext = Pick<FastifyRequest, 'log'>;
type Handler = (deps: Bound, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const BASE = '/api/v1/candidate/manual-applications';
const VACANCY_ID_MAX_LENGTH = 200;
/** Сбой письма повторяется сам, но не бесконечно: модель не зовётся на каждое открытие. */
const MAX_ATTEMPTS = 3;
export const MAX_OPEN_MANUAL = 200;
/** Прерванный сбор (перезапуск сервера) продолжает фоновый такт. */
const TICK_MS = 60_000;
const STALE_MS = 5 * 60_000;
const TICK_LIMIT = 10;

const enqueueSchema = z
  .object({
    vacancyId: z.string().trim().min(1).max(VACANCY_ID_MAX_LENGTH),
    reason: z.enum(MANUAL_APPLY_REASONS),
    host: z
      .string()
      .trim()
      .max(253)
      .regex(/^[a-z0-9.-]+$/iu)
      .optional(),
  })
  .strict();

/** Дата отправки, которую назвала площадка: отклик ушёл раньше, чем о нём узнали. */
const sentSchema = z.object({ appliedAt: z.string().datetime().optional() });

/** Нечитаемая дата или дата из будущего — отмечаем нынешним временем. */
function sentAt(body: unknown, now = Date.now()): string {
  const given = sentSchema.safeParse(body ?? {}).data?.appliedAt;
  return given && Date.parse(given) <= now ? given : new Date(now).toISOString();
}

type Who = Omit<Signed, 'vacancyId'>;

/** `requireCabinetB640` отклоняет и изменяющий запрос с чужого origin. */
async function signed(
  deps: Bound,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<Who | null> {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return null;
  if (!principal.candidate) {
    sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия кандидата.'), false);
    return null;
  }
  return {
    candidateId: principal.candidate.id,
    accountEmail: principal.emailVerified === false ? null : principal.email,
  };
}

const flightKey = (candidateId: string, vacancyId: string): string =>
  `${candidateId}\n${vacancyId}`;

/** Вопросы формы: прочитанные у площадки или типовые, с уже известными ответами. */
async function prepareQuestions(
  deps: Bound,
  candidateId: string,
  item: StoredManualApply,
): Promise<void> {
  // Анкету hh.ru присылает приложение; прочитанную раньше не трогаем. У письма и Telegram
  // формы нет — спрашивать нечего.
  const noForm = item.host === 'hh.ru' || item.reason === 'email' || item.reason === 'telegram';
  if (!noForm) await prepareFormAnswers(deps, deps.forms, candidateId, item);
}

/** Вопросы формы и известные ответы; прочитанную раньше анкету не трогает. Нужны и автоотклику (B922). */
export async function prepareFormAnswers(
  deps: RouteDeps,
  forms: SqliteQuestionnaireRepository,
  candidateId: string,
  { vacancyId, url }: { readonly vacancyId: string; readonly url: string },
): Promise<void> {
  if (forms.get(candidateId, vacancyId)) return;
  const source = await poolReader(deps)(vacancyId);
  const cluster = resolveSendableCluster(deps.multiSourceEngine, vacancyId);
  const skills = cluster?.skills ?? [];
  const questions =
    source?.questions ??
    standardQuestions({ vacancyId, skills, location: cluster?.canonicalLocation });
  if (forms.get(candidateId, vacancyId)) return;
  forms.saveQuestions(candidateId, vacancyId, {
    questions,
    formUrl: manualApplyUrl(url),
    readAt: new Date().toISOString(),
  });
  const places = profileWorkplaces(deps.candidateStore.getSnapshot(candidateId));
  const previous = forms.exportAll(candidateId).flatMap((form) => form.answers);
  const answers = knownAnswers(questions, previous, skillYearAnswers(skills, places, new Date()));
  if (answers.length > 0) forms.saveAnswers(candidateId, vacancyId, answers);
}

/** Резюме под вакансию заранее; не собралось — письмо и ответы всё равно готовятся. */
async function prepareResume(
  deps: Bound,
  request: LogContext,
  candidateId: string,
  vacancyId: string,
): Promise<void> {
  const cluster = resolveSendableCluster(deps.multiSourceEngine, vacancyId);
  if (!cluster || appliesOnHh(deps, candidateId, vacancyId, cluster)) return;
  try {
    const choices = await prepareVacancyLang(deps, candidateId, cluster);
    await prepareLetterResume(deps, candidateId, cluster, choices);
  } catch (error) {
    request.log.warn({ err: error, vacancyId }, 'manual-apply-resume-failed');
  }
}

function factSource(deps: RouteDeps, candidateId: string): LetterFactSource {
  return letterFactSource(deps.candidateStore.getSnapshot(candidateId));
}

async function prepare(
  deps: Bound,
  request: LogContext,
  candidateId: string,
  item: StoredManualApply,
): Promise<void> {
  const { vacancyId } = item;
  // B909: снятой вакансии письмо и резюме не готовим, единицу квоты возвращаем.
  if (await goneBeforeApply(deps, request.log, vacancyId)) {
    if (!item.letter) releaseTariffQuota(deps, candidateId, 'applications', vacancyId, request);
    deps.queue.markPrepared(candidateId, vacancyId);
    return;
  }
  await prepareQuestions(deps, candidateId, item);
  await prepareResume(deps, request, candidateId, vacancyId);
  const source = factSource(deps, candidateId);
  if (!item.letter && !latestLetterApproval(deps, candidateId, vacancyId, source)) {
    const letter = await deps.letters.write(deps, request, candidateId, vacancyId);
    if (!letter) throw new Error('manual_apply_letter_failed');
    deps.queue.saveLetter(candidateId, vacancyId, letter.text, letter.pitch);
  }
  deps.queue.markPrepared(candidateId, vacancyId);
}

/** Попытки кончились: единица квоты возвращается ровно один раз. */
function giveUp(deps: Bound, request: LogContext, candidateId: string, vacancyId: string): void {
  const left = deps.queue.get(candidateId, vacancyId);
  if (!left || left.attempts !== MAX_ATTEMPTS) return;
  if (!deps.queue.claimAttempt(candidateId, left, new Date().toISOString())) return;
  if (!left.letter) releaseTariffQuota(deps, candidateId, 'applications', vacancyId, request);
}

/** Один сбор на отклик: параллельные запросы присоединяются к идущему. */
function startPreparing(
  deps: Bound,
  request: LogContext,
  candidateId: string,
  item: StoredManualApply,
): void {
  const { vacancyId } = item;
  const key = flightKey(candidateId, vacancyId);
  if (item.prepared || item.attempts >= MAX_ATTEMPTS || deps.inFlight.has(key)) return;
  if (!deps.queue.claimAttempt(candidateId, item, new Date().toISOString())) return;
  const job = prepare(deps, request, candidateId, item)
    .catch((error: unknown) => {
      request.log.warn({ err: error, vacancyId }, 'manual-apply-prepare-failed');
      giveUp(deps, request, candidateId, vacancyId);
    })
    .finally(() => deps.inFlight.delete(key));
  deps.inFlight.set(key, job);
}

/** Фоновый такт: сбор, прерванный перезапуском, продолжается без участия кандидата. */
export async function resumeStalled(deps: Bound, request: LogContext, now: number): Promise<void> {
  const before = new Date(now - STALE_MS).toISOString();
  const flagged = await deps.flagsFor(deps.queue.staleCandidateIds(before, MAX_ATTEMPTS));
  const stale = deps.queue.listStale(before, MAX_ATTEMPTS, TICK_LIMIT, flagged);
  for (const { candidateId, item } of stale) {
    if (deps.inFlight.has(flightKey(candidateId, item.vacancyId))) continue;
    if (item.attempts >= MAX_ATTEMPTS) giveUp(deps, request, candidateId, item.vacancyId);
    else startPreparing(deps, request, candidateId, item);
  }
}

function startTick(app: FastifyInstance, deps: Bound): void {
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    void resumeStalled(deps, app, Date.now())
      .catch((error: unknown) => app.log.warn({ err: error }, 'manual-apply-tick-failed'))
      .finally(() => {
        running = false;
      });
  }, TICK_MS);
  timer.unref();
  app.addHook('onClose', async () => clearInterval(timer));
}

function toItem(
  deps: Bound,
  who: Who,
  item: StoredManualApply,
  letterOf: QueueLetterReader,
): ManualApplyItem {
  const { vacancyId, applicationId, title, company, url, reason, host, createdAt } = item;
  const preparing = !item.prepared && item.attempts <= MAX_ATTEMPTS;
  const stored = deps.forms.get(who.candidateId, vacancyId);
  const missingAnswers = stored
    ? questionnaireView(deps, { ...who, vacancyId }, stored, { state: 'ready', formUrl: null })
        .missingRequired
    : 0;
  const letter = letterOf(item);
  const ready = missingAnswers > 0 ? 'needs_answer' : 'ready';
  // Вопросы видны сразу, как прочитаны: кандидат отвечает, пока остальное собирается.
  const state = preparing && missingAnswers === 0 ? 'preparing' : ready;
  return {
    vacancyId,
    applicationId,
    title,
    company: publicEmployerName(company),
    url: manualApplyUrl(url),
    reason,
    host,
    state,
    preparing,
    missingAnswers,
    letter,
    createdAt,
  };
}

const listQueue: Handler = async (deps, request, reply) => {
  const who = await signed(deps, request, reply);
  if (!who) return reply;
  const open = withoutClosed(deps, who.candidateId, deps.queue.listOpen(who.candidateId));
  recheckQueue(deps, request.log, who.candidateId, open);
  const letterOf = await deps.letters.reader(who.candidateId);
  return {
    data: open.map((item) => toItem(deps, who, item, letterOf)),
    meta: { requestId: request.id },
  };
};

const notFound = (request: FastifyRequest, reply: FastifyReply) =>
  sendError(reply, request, 404, 'manual_application_not_found', t('Отклик не найден.'), false);

function openItem(
  deps: Bound,
  request: FastifyRequest,
  candidateId: string,
): StoredManualApply | null {
  const item = deps.queue.get(candidateId, (request.params as { id: string }).id);
  return item?.status === 'open' ? item : null;
}

const readItem: Handler = async (deps, request, reply) => {
  const who = await signed(deps, request, reply);
  if (!who) return reply;
  const item = openItem(deps, request, who.candidateId);
  if (!item) return notFound(request, reply);
  const letterOf = await deps.letters.reader(who.candidateId);
  return { data: toItem(deps, who, item, letterOf), meta: { requestId: request.id } };
};

export function vacancyFacts(
  cluster: VacancyCluster,
  reason: ManualApplyReason,
  host: string | undefined,
) {
  const route = preferredApplySource(cluster);
  return {
    title: cluster.canonicalTitle,
    company: publicEmployerName(cluster.canonicalCompany, cluster.employerIsPerson),
    url: manualApplyUrl(route.url) ?? '',
    source: route.source ?? cluster.sources[0]?.sourceType ?? '',
    reason,
    host: host?.toLowerCase() || manualApplyHost(route.url),
  };
}

/** Карточка отклика; после «Не откликаюсь» — возвращённая из архива. */
function savedApplication(
  deps: Bound,
  candidateId: string,
  vacancyId: string,
  facts: ReturnType<typeof vacancyFacts>,
  known: StoredManualApply | null,
) {
  const application = deps.candidateStore.createApplication(candidateId, {
    clusterId: vacancyId,
    stage: 'saved',
    draft: true,
    manualVacancy: snapshotWithDescription(deps.multiSourceEngine, vacancyId, {
      title: facts.title,
      company: facts.company,
      url: facts.url,
      source: facts.source,
    }),
  });
  // «Не откликаюсь» положил отклик в архив; снова нажали «Откликнуться» — он возвращается.
  return application.stage === 'archived' && known?.status === 'skipped'
    ? deps.candidateStore.restoreApplication(candidateId, application.id, application.version)
    : application;
}

const enqueue: Handler = async (deps, request, reply) => {
  const who = await signed(deps, request, reply);
  if (!who) return reply;
  const parsed = enqueueSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    return sendError(
      reply,
      request,
      400,
      'invalid_manual_application',
      t('Проверьте вакансию.'),
      false,
    );
  }
  if (deps.hh.vacancyInProgress(who.candidateId, parsed.data.vacancyId, new Date())) {
    return sendError(
      reply,
      request,
      409,
      'hh_apply_in_progress',
      t('Отклик уже отправляется через hh.ru.'),
      false,
    );
  }
  return enqueueVacancy(deps, request, reply, who, parsed.data);
};

async function enqueueVacancy(
  deps: Bound,
  request: FastifyRequest,
  reply: FastifyReply,
  who: Who,
  { vacancyId, reason, host }: z.infer<typeof enqueueSchema>,
) {
  const { candidateId } = who;
  // Тариф читаем до проверок: от `refuseWhenSent` и предела MAX_OPEN_MANUAL до `enqueue` `await` нет.
  const quota = await prepareTariffQuota(deps, candidateId);
  const cluster = resolveSendableCluster(deps.multiSourceEngine, vacancyId);
  if (!cluster)
    return sendError(reply, request, 404, 'vacancy_not_found', t('Вакансия не найдена.'), false);
  if (refuseWhenSent(deps, request, reply, candidateId, vacancyId)) return reply;
  const known = deps.queue.get(candidateId, vacancyId);
  const facts = vacancyFacts(cluster, reason, host);
  if (known?.status !== 'open' && deps.queue.listOpen(candidateId).length >= MAX_OPEN_MANUAL) {
    return sendError(
      reply,
      request,
      409,
      'manual_queue_full',
      t('Сначала отправьте отклики из очереди.'),
      false,
    );
  }
  const application = savedApplication(deps, candidateId, vacancyId, facts, known);
  if (application.stage !== 'saved') {
    // prettier-ignore
    return sendError(reply, request, 409, 'already_applied', t('Отклик уже отправлен.'), false, undefined, {
      applicationId: application.id,
    });
  }
  if (
    !known?.prepared &&
    !quota.consume(request, reply, 'applications', vacancyId)
  ) {
    return reply;
  }
  // Прежние попытки кончились и единица квоты возвращена: эта постановка даёт новые.
  if (known && known.attempts > MAX_ATTEMPTS) deps.queue.resetAttempts(candidateId, vacancyId);
  const item = deps.queue.enqueue(candidateId, vacancyId, {
    ...facts,
    applicationId: application.id,
    at: new Date().toISOString(),
  });
  startPreparing(deps, request, candidateId, item);
  return reply.code(known ? 200 : 201).send({
    data: toItem(deps, who, item, await deps.letters.reader(who.candidateId)),
    meta: { requestId: request.id },
  });
}

const markSent: Handler = async (deps, request, reply) => {
  const who = await signed(deps, request, reply);
  if (!who) return reply;
  const { candidateId } = who;
  const item = openItem(deps, request, candidateId);
  if (!item) return notFound(request, reply);
  const { vacancyId, title, company, url, source } = item;
  const vacancy = { title, company, url, source };
  const at = sentAt(request.body);
  deps.candidateStore.recordVacancyApplication(candidateId, {
    appliedAt: at,
    clusterId: vacancyId,
    status: 'applied',
    vacancy: snapshotWithDescription(deps.multiSourceEngine, vacancyId, vacancy) ?? vacancy,
  });
  deps.forms.markSubmitted(candidateId, vacancyId, at);
  deps.queue.close(candidateId, vacancyId, 'sent', at);
  return { data: { applicationId: item.applicationId }, meta: { requestId: request.id } };
};

const skip: Handler = async (deps, request, reply) => {
  const who = await signed(deps, request, reply);
  if (!who) return reply;
  const item = openItem(deps, request, who.candidateId);
  if (!item) return notFound(request, reply);
  const application = deps.candidateStore.getApplication(who.candidateId, item.applicationId);
  if (application?.stage === 'saved') {
    deps.candidateStore.patchApplication(who.candidateId, application.id, {
      expectedVersion: application.version,
      stage: 'archived',
    });
  }
  deps.queue.close(who.candidateId, item.vacancyId, 'skipped', new Date().toISOString());
  return { data: { applicationId: item.applicationId }, meta: { requestId: request.id } };
};

/** Старое приложение причину не присылает: у этого адреса она одна. */
const closedSchema = z.object({ failureCode: z.literal('vacancy_closed').optional() });

/**
 * B868, B922: окно LinkedIn или формы компании в приложении показало, что вакансия закрыта. Верим ему
 * только про неотправленный отклик самого кандидата; отклик может и не стоять в очереди. С кодом
 * причины — на любом сайте, без кода — только на LinkedIn и известных площадках.
 */
const markClosed: Handler = async (deps, request, reply) => {
  const who = await signed(deps, request, reply);
  if (!who) return reply;
  const report = closedSchema.safeParse(request.body ?? {});
  if (!report.success)
    return sendError(reply, request, 400, 'invalid_manual_application', t('Проверьте вакансию.'), false);
  const vacancyId = (request.params as { id: string }).id;
  const item = openItem(deps, request, who.candidateId);
  const isThis = (card: ApplicationView) =>
    item ? card.id === item.applicationId : card.clusterId === vacancyId;
  const isOurs = (url: string | null | undefined) => isLinkedinPosting(url ?? '') || knownAtsAddress(url) !== null;
  // Закрытая вакансия из каталога уходит первой: тогда площадку называет адрес самого отклика.
  const known =
    report.data.failureCode === 'vacancy_closed' || isOurs(item?.url) || siteFormOf(deps, vacancyId) !== null;
  const archived = archiveClosedCards(
    deps,
    who.candidateId,
    (card) => isThis(card) && (known || isOurs(card.vacancy?.url)),
  );
  if (item && known) deps.queue.close(who.candidateId, item.vacancyId, 'skipped', new Date().toISOString());
  const applicationId = archived ?? (known ? item?.applicationId : null);
  if (!applicationId) return notFound(request, reply);
  return { data: { applicationId }, meta: { requestId: request.id } };
};

function isLinkedinPosting(url: string): boolean {
  return /^https:\/\/([a-z0-9-]+\.)?linkedin\.com\/jobs\//iu.test(url);
}

export function registerManualApplyRoutes(
  app: FastifyInstance,
  deps: ResumeEditDeps,
  database: DatabaseSync,
  letters: QueueLetters,
): ManualApplyService {
  const key = deps.config.dataEncryptionKey;
  const bound: Bound = {
    ...deps,
    hh: new SqliteHhSessionRepository({
      databasePath: deps.config.databasePath,
      encryptionKey: key,
    }),
    queue: new SqliteManualApplyRepository(database, key),
    forms: new SqliteQuestionnaireRepository(database, key),
    letters,
    inFlight: new Map(),
    flagsFor: (ids) => candidateFlagsFor(userDirectoryFor(deps.config, database), deps.config, ids),
  };
  const write = { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } };
  startTick(app, bound);
  app.get(BASE, withDeps(bound, listQueue));
  app.post(BASE, write, withDeps(bound, enqueue));
  app.get(`${BASE}/:id`, withDeps(bound, readItem));
  app.post(`${BASE}/:id/sent`, write, withDeps(bound, markSent));
  app.post(`${BASE}/:id/skip`, write, withDeps(bound, skip));
  app.post(`${BASE}/:id/closed`, write, withDeps(bound, markClosed));
  app.addHook('onClose', async () => {
    await Promise.allSettled(bound.inFlight.values());
    bound.hh.close();
  });
  return {
    async preparedPitch(candidateId, vacancyId) {
      await bound.inFlight.get(flightKey(candidateId, vacancyId));
      return (bound.queue.get(candidateId, vacancyId)?.pitch ?? null) as object | null;
    },
  };
}
