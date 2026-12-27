import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  HH_APPLY_OUTCOMES,
  HH_CONSENTS_MAX,
  HH_COPY_KNOWN_MAX,
  HH_COPY_STAGES,
  HH_RESUME_ID,
  HH_RESUME_TEXT_MAX_LENGTH,
  HH_RESUME_TITLE_MAX_LENGTH,
  HH_RESUME_VISIBILITIES,
  HH_RESUMES_MAX,
  HH_SECTION_PLACES_MAX,
  HH_SECTION_SKILLS_MAX,
  HH_SECTION_TEXT_MAX_LENGTH,
  HH_REVIEW_RESUMES_MAX,
  HH_REVIEW_TEXT_MAX_LENGTH,
  HH_VACANCY_ID,
  hhSectionsRead,
  hhVacancyIdFromUrl,
  type HhResumeContent,
  type HhResumeEdit,
  type HhResumeSnapshot,
} from '../../shared/hhCandidateSession';
import { acceptedMandate, APPLY_MANDATE_REQUIRED, FIRST_APPLY_MANDATE, hasApplyMandate } from '../candidate/applyMandate';
import type { SqliteApplyConsentJournal } from '../candidate/sqliteApplyConsentJournal';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { hhApplyGate, hhCopyAsRead, type HhApplyRefusal } from '../domain/hhApplyGate';
import { hhSpoiledCopyIds, hhWithoutSpoiled } from '../domain/hhSpoiledCopies';
import { draftHhResumeEdits, hhResumeLanguage } from '../domain/hhResumeEdits';
import { localizeHhResumeEditsDetailed, type LocalizedHhEdits } from '../domain/hhResumeEditTranslation';
import { hasVariants, hhResumeVariantSubject } from '../domain/hhResumeVariant';
import { reviewHhResumes } from '../domain/hhResumeReview';
import {
  chooseHhResume,
  fullerContent,
  mergedContents,
  resumesForVacancy,
  reusableCopy,
  saveHhCopy,
  unsettleHhCopy,
  titleRank,
  withoutOtherCopies,
} from './hhVacancyResume';
import { withHhEmployerNames } from '../domain/hhAboutCleanup';
import { cachedEdits, editsCacheKey, hhEditsInput, rememberEdits, readWithSections, selectedWithSections, type SelectedWithSections } from './hhResumeEditsInput';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { resolvePoolVacancyCluster } from '../vacancies/poolVacancyCluster';
import { sameVacancyTitle } from '../vacancies/vacancyIdentity';
import { AUTO_APPLY_STALE_MS } from '../domain/autoApply';
import { vacancyKeys } from '../domain/vacancyKeys';
import { resolveHhLoginNotice } from './b640HhSessionState';
import { requireCabinetB640 } from './cabinetB640Flag';
import { archiveClosedCards } from './closedVacancyCard';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';

/**
 * B704: сессия кандидата hh.ru в приложении. Резюме читаются в окне hh.ru на машине
 * кандидата и сохраняются здесь запечатанными; отклик от его имени начинается только с его
 * подтверждения и в пределах суточного лимита, исход записывается один раз.
 */
type BoundDeps = RouteDeps & { readonly journal: SqliteApplyConsentJournal; readonly hh: SqliteHhSessionRepository };
type Handler = (deps: BoundDeps, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const resumeId = z.string().regex(HH_RESUME_ID);
const title = z.string().trim().min(1).max(HH_RESUME_TITLE_MAX_LENGTH);

const sectionText = z.string().trim().max(HH_SECTION_TEXT_MAX_LENGTH);
const sectionsSchema = z
  .object({
    title: z.string().trim().max(HH_RESUME_TITLE_MAX_LENGTH),
    about: sectionText,
    aboutRead: z.boolean().optional(),
    placesComplete: z.boolean().optional(),
    skills: z.array(z.string().trim().min(1).max(200)).max(HH_SECTION_SKILLS_MAX),
    places: z
      .array(
        z
          .object({ employer: z.string().trim().max(300), title: z.string().trim().max(300), period: z.string().trim().max(120), text: sectionText })
          .strict(),
      )
      .max(HH_SECTION_PLACES_MAX),
  })
  .strict();

const contentSchema = z
  .object({ id: resumeId, title, text: z.string().trim().min(1).max(HH_RESUME_TEXT_MAX_LENGTH), sections: sectionsSchema.optional(),
    /** B982: пришло обратно то, что сервер отдал раньше; прочитанное сейчас даты не несёт. */
    readAt: z.string().max(40).optional() })
  .strict();

const snapshotSchema = z
  .object({
    resumes: z
      .array(
        z.object({ id: resumeId, title, updatedLabel: z.string().trim().max(120).optional(),
          visibility: z.enum(HH_RESUME_VISIBILITIES).optional() }).strict(),
      )
      .min(1)
      .max(HH_RESUMES_MAX),
    selected: contentSchema.nullable(),
    /** B678: содержимое остальных резюме списка для сверки с вакансией. */
    contents: z
      .array(contentSchema.extend({ text: z.string().trim().min(1).max(HH_REVIEW_TEXT_MAX_LENGTH) }))
      .max(HH_REVIEW_RESUMES_MAX)
      .optional(),
    /** Отклик на вакансию: прочитанное сохраняется, общий выбор резюме не меняется. */
    vacancyId: z.string().trim().min(1).max(512).optional(),
    /** B704: `false` — выбор из прочитанного раньше, hh.ru не читали. */
    contentRead: z.literal(false).optional(),
  })
  .strict()
  .refine((value) => !value.selected || value.resumes.some((item) => item.id === value.selected?.id), {
    message: 'selected_not_listed',
  })
  .refine(
    (value) => (value.contents ?? []).every((content) => value.resumes.some((item) => item.id === content.id)),
    { message: 'content_not_listed' },
  );

const reviewQuerySchema = z.object({ vacancyId: z.string().trim().min(1).max(512) });

/** `edits=1` — лист выбора резюме: счёт правок может звать переводчика, карточке вакансии он не нужен. */
const reviewCountsSchema = reviewQuerySchema.extend({ edits: z.literal('1').optional() });

const choiceSchema = z.object({ vacancyId: z.string().trim().min(1).max(512), resumeId }).strict();

const copySchema = z
  .object({
    vacancyId: z.string().trim().min(1).max(512),
    copy: z
      .object({
        sourceId: resumeId,
        knownIds: z.array(resumeId).min(1).max(HH_COPY_KNOWN_MAX),
        stage: z.enum(HH_COPY_STAGES),
        copyId: resumeId.optional(),
        replaces: resumeId.optional(),
        afterDamage: z.literal(true).optional(),
        sourcePlaces: z.number().int().min(0).max(HH_SECTION_PLACES_MAX).optional(),
      })
      .strict()
      .refine((copy) => copy.knownIds.includes(copy.sourceId), { message: 'source_not_listed' })
      .refine((copy) => !copy.copyId || !copy.knownIds.includes(copy.copyId), { message: 'not_a_copy' })
      .refine((copy) => copy.stage === 'creating' || Boolean(copy.copyId), { message: 'copy_id_missing' })
      .nullable(),
  })
  .strict();

const attemptSchema = z
  .object({
    vacancyId: z.string().regex(HH_VACANCY_ID),
    resumeId,
    confirmed: z.literal(true),
    /** Название вакансии с экрана отклика: на вакансию hh.ru с другим названием отклик не уходит. */
    vacancyTitle: z.string().trim().min(1).max(500).optional(),
    /** Карточка платформы: пока отклик уходит, её цель не меняется (B787). */
    cardId: z.string().trim().min(1).max(200).optional(),
    /** B922: кандидат ответил, что неподтверждённый автоотклик не ушёл. */
    repeat: z.boolean().optional(),
  })
  .strict();

const resultSchema = z
  .object({
    outcome: z.enum(HH_APPLY_OUTCOMES),
    failureCode: z.string().regex(/^[a-z0-9_]{1,64}$/u).optional(),
    /** B708: вакансия, на странице которой виден отклик, завершённый кандидатом в окне hh.ru. */
    vacancyId: z.string().regex(HH_VACANCY_ID).optional(),
    /** B787: галочки согласия, поставленные в форме работодателя. */
    consents: z
      .array(z.object({ text: z.string().trim().min(1).max(500), url: z.url({ protocol: /^https$/u }).max(2048).nullish() }).strict())
      .max(HH_CONSENTS_MAX)
      .optional(),
    employer: z.string().trim().max(300).optional(),
    applicationId: z.string().min(1).max(100).optional(),
  })
  .strict();

const refusalReplies = (): Readonly<Record<HhApplyRefusal, readonly [number, string]>> => ({
  hh_resumes_not_read: [409, t('Сначала выберите резюме hh.ru.')],
  hh_resume_not_in_session: [409, t('Этого резюме нет среди ваших резюме на hh.ru. Выберите его заново.')],
  hh_copy_not_ready: [409, t('Резюме под вакансию ещё не готово. Повторите его создание.')],
  hh_apply_in_progress: [409, t('Отклик на эту вакансию уже отправляется.')],
  hh_already_applied: [409, t('Вы уже откликнулись на эту вакансию через hh.ru.')],
  hh_daily_limit_reached: [429, t('На сегодня отклики через hh.ru закончились. Завтра можно продолжить.')],
  hh_cooldown: [429, t('hh.ru просил проверку. Следующий отклик через hh.ru — через час.')],
});

export async function hhCandidateOf(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<string | null> {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return null;
  if (!principal.candidate) {
    sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия кандидата.'), false);
    return null;
  }
  return principal.candidate.id;
}

const getResumes: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const snapshot = deps.hh.getSnapshot(candidateId);
  const query = reviewQuerySchema.safeParse(request.query ?? {});
  const vacancyId = query.success ? query.data.vacancyId : undefined;
  return { data: snapshot ? visibleResumes(deps, candidateId, snapshot, vacancyId) : null, meta: { requestId: request.id } };
};

/** B678: тексты остальных резюме нужны только сверке на сервере, в интерфейс они не уходят. */
function visibleResumes(
  deps: BoundDeps,
  candidateId: string,
  snapshot: HhResumeSnapshot,
  vacancyId: string | undefined,
) {
  const spoiled = [...hhSpoiledCopyIds(snapshot)];
  const shown = vacancyId
    ? resumesForVacancy(deps, snapshot, vacancyId)
    : { ...snapshot, selected: hhWithoutSpoiled(snapshot).selected };
  const { contents: _contents, choices: _choices, replaced: _replaced, copies, ...rest } = shown;
  const visible = spoiled.length > 0 ? { ...rest, spoiled } : rest;
  if (!vacancyId) return visible;
  // B868: выбрана неготовая копия другой вакансии — здесь она тоже начата, а не готова.
  const held = Object.values(copies ?? {}).find(
    (copy) => copy.copyId === shown.selected?.id && hhCopyAsRead(shown, copy).stage !== 'ready',
  );
  const copy =
    copies?.[vacancyId] ??
    held ??
    reusableCopy(shown, vacancyId, sentCopyIds(deps, candidateId, copies));
  return copy ? { ...visible, copy: hhCopyAsRead(shown, copy) } : visible;
}

/** B787: копии, с которыми отклик по их вакансии уже ушёл. */
function sentCopyIds(
  deps: BoundDeps,
  candidateId: string,
  copies: HhResumeSnapshot['copies'],
): ReadonlySet<string> {
  const sent = Object.entries(copies ?? {}).flatMap(([vacancyId, copy]) =>
    copy.copyId &&
    deps.hh
      .attemptsFor(candidateId, vacancyId)
      .some((attempt) => attempt.outcome === 'sent' && attempt.resumeId === copy.copyId)
      ? [copy.copyId]
      : [],
  );
  return new Set(sent);
}

/** Выбор резюме для одной вакансии: другие вакансии и общий выбор не меняются. */
const putChoice: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const parsed = choiceSchema.safeParse(request.body ?? {});
  if (!parsed.success) return sendError(reply, request, 400, 'invalid_hh_choice', t('Выберите резюме hh.ru.'), false);
  const { vacancyId, resumeId: chosen } = parsed.data;
  const snapshot = deps.hh.getSnapshot(candidateId);
  if (!snapshot?.resumes.some((item) => item.id === chosen)) {
    const [status, message] = refusalReplies().hh_resume_not_in_session;
    return sendError(reply, request, status, 'hh_resume_not_in_session', message, false);
  }
  const next = chooseHhResume(snapshot, vacancyId, chosen);
  deps.hh.saveSnapshot(candidateId, next);
  return { data: visibleResumes(deps, candidateId, next, vacancyId), meta: { requestId: request.id } };
};

/** B787: что известно о копии под вакансию; `null` — копии больше нет. */
const putCopy: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const parsed = copySchema.safeParse(request.body ?? {});
  if (!parsed.success) return sendError(reply, request, 400, 'invalid_hh_copy', t('Резюме под вакансию не создано. Повторите.'), false);
  const snapshot = deps.hh.getSnapshot(candidateId);
  if (!snapshot) {
    const [status, message] = refusalReplies().hh_resumes_not_read;
    return sendError(reply, request, status, 'hh_resumes_not_read', message, false);
  }
  const { vacancyId, copy } = parsed.data;
  const next = saveHhCopy(snapshot, vacancyId, copy);
  deps.hh.saveSnapshot(candidateId, next);
  return { data: visibleResumes(deps, candidateId, next, vacancyId), meta: { requestId: request.id } };
};

const unsettledSchema = z.object({ resumeId }).strict();

/** B868: запись в резюме не подтвердилась: если это копия, она снова не готова. */
const putUnsettled: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const parsed = unsettledSchema.safeParse(request.body ?? {});
  if (!parsed.success) return sendError(reply, request, 400, 'invalid_hh_choice', t('Выберите резюме hh.ru.'), false);
  const snapshot = deps.hh.getSnapshot(candidateId);
  if (snapshot) deps.hh.saveSnapshot(candidateId, unsettleHhCopy(snapshot, parsed.data.resumeId));
  return { data: { resumeId: parsed.data.resumeId }, meta: { requestId: request.id } };
};

/** Общий выбор: прежний, если резюме ещё в списке; прочитанное заново обновляет его текст. */
function commonSelected(
  previous: HhResumeSnapshot | null,
  read: HhResumeSnapshot['selected'],
  listed: ReadonlySet<string>,
): HhResumeSnapshot['selected'] {
  const kept = previous?.selected && listed.has(previous.selected.id) ? previous.selected : null;
  return !kept || kept.id === read?.id ? read : kept;
}

/** B868: чтение общего выбранного из этого же запроса заменяет прежнее: по нему сверяются копии. */
function reread(
  common: HhResumeSnapshot['selected'],
  reads: readonly HhResumeContent[],
): HhResumeSnapshot['selected'] {
  const fresh = reads.find((content) => content.id === common?.id);
  return common && fresh && hhSectionsRead(fresh.sections) ? fullerContent(fresh, common) : common;
}

const storedContent = (previous: HhResumeSnapshot | null, id: string | undefined) =>
  [previous?.selected, ...(previous?.contents ?? [])].find((item) => item?.id === id);

/** B982: дата у текста своя; присланное обратно (с датой) или выбор без чтения оставляет прежнюю. */
function withReadAt(previous: HhResumeSnapshot | null, sent: HhResumeContent, now: string | null): HhResumeContent {
  const { readAt: echoed, ...content } = sent;
  const known = storedContent(previous, sent.id)?.readAt;
  const readAt = echoed === undefined ? (now ?? known) : known;
  return readAt ? { ...content, readAt } : content;
}

/** B868: неполное чтение выбранного не заменяет прежнее полное. */
function keptWhole(previous: HhResumeSnapshot | null, sent: HhResumeContent): HhResumeContent {
  return [previous?.selected, ...(previous?.contents ?? [])]
    .filter((content) => content?.id === sent.id)
    .reduce<HhResumeContent>((kept, content) => fullerContent(kept, content ?? undefined), sent);
}

const putResumes: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const parsed = snapshotSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    return sendError(reply, request, 400, 'invalid_hh_resumes', t('Резюме hh.ru не прочитались. Повторите.'), false);
  }
  const { contents: sent = [], contentRead, vacancyId, ...rest } = parsed.data;
  const previous = deps.hh.getSnapshot(candidateId);
  const now = new Date().toISOString();
  const contents = sent.map((content) => withReadAt(previous, content, contentRead === false ? null : now));
  // B704: дата чтения меняется, только когда прочитано содержимое, а не выбор и не список.
  const read = contentRead !== false && parsed.data.contents?.length !== 0;
  const listed = new Set(rest.resumes.map((item) => item.id));
  // Прочитаны другие резюме, а текст выбранного прежний: его прислали обратно.
  const isChosenOld =
    parsed.data.contents?.every(({ id }) => id !== rest.selected?.id) &&
    storedContent(previous, rest.selected?.id)?.text === rest.selected?.text;
  const chosen = rest.selected && withReadAt(previous, rest.selected, read && !isChosenOld ? now : null);
  const selected = chosen && keptWhole(previous, chosen);
  const snapshot: HhResumeSnapshot = {
    ...rest,
    selected: vacancyId ? reread(commonSelected(previous, selected, listed), contents) : selected,
    ...mergedContents(previous, listed, vacancyId && chosen ? [chosen, ...contents.filter(({ id }) => id !== chosen.id)] : contents),
    ...(previous?.choices ? { choices: previous.choices } : {}),
    ...(previous?.copies ? { copies: previous.copies } : {}),
    ...(previous?.replaced ? { replaced: previous.replaced } : {}),
    readAt: (read ? null : previous?.readAt) ?? now,
  };
  deps.hh.saveSnapshot(candidateId, snapshot);
  // B690: резюме прочитаны в окне hh.ru — вход жив, уведомление «вход истёк» больше не нужно.
  resolveHhLoginNotice(deps, request, candidateId);
  return { data: visibleResumes(deps, candidateId, snapshot, vacancyId), meta: { requestId: request.id } };
};

/** B678: какое из прочитанных резюме hh.ru подходит вакансии платформы и чего в каждом не хватает. */
const getReview: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const query = reviewCountsSchema.safeParse(request.query ?? {});
  if (!query.success) {
    return sendError(reply, request, 400, 'invalid_hh_review', t('Не указана вакансия.'), false);
  }
  const snapshot = deps.hh.getSnapshot(candidateId);
  if (!snapshot) {
    const [status, message] = refusalReplies().hh_resumes_not_read;
    return sendError(reply, request, status, 'hh_resumes_not_read', message, false);
  }
  const { vacancyId, edits } = query.data;
  const cluster = resolvePoolVacancyCluster(deps.multiSourceEngine, vacancyId);
  if (!cluster) return sendError(reply, request, 404, 'vacancy_not_found', t('Вакансия не найдена.'), false);
  const review = reviewHhResumes(withoutOtherCopies(hhWithoutSpoiled(snapshot), vacancyId), cluster.skills, titleRank(cluster.canonicalTitle));
  if (!edits) return { data: { vacancyId, ...review }, meta: { requestId: request.id } };
  const counts = await editCounts(deps, candidateId, snapshot, cluster, vacancyId);
  const resumes = review.resumes.map((fit) => {
    const editCount = counts.get(fit.resumeId);
    return editCount === undefined ? fit : { ...fit, editCount };
  });
  return { data: { vacancyId, ...review, resumes }, meta: { requestId: request.id } };
};

/** На перевод «станет» на язык резюме — не дольше, чем кандидат ждёт открытия разбора. */
const EDITS_TRANSLATION_BUDGET_MS = 8_000;
const RESUMES_BODY_LIMIT = 1_048_576;

async function freshEdits(
  deps: RouteDeps,
  candidateId: string,
  selected: SelectedWithSections,
  cluster: VacancyCluster,
  vacancyId: string,
): Promise<LocalizedHhEdits> {
  const drafts = draftHhResumeEdits(hhEditsInput(deps, candidateId, selected, cluster, vacancyId));
  const language = hhResumeLanguage(selected.sections);
  const localized = await localizeHhResumeEditsDetailed(drafts, language, deps.experienceFactRewriter, EDITS_TRANSLATION_BUDGET_MS);
  if (language !== 'ru') return localized;
  const employers = selected.sections.places.map((place) => place.employer);
  const named = (edits: readonly HhResumeEdit[]) => withHhEmployerNames(edits, employers);
  return { ...localized, edits: named(localized.edits), settled: localized.settled.then(named) };
}

/**
 * B787: перевод не уложился в срок — неполный результат не кэшируется (иначе 10 минут правок нет),
 * а дошедший перевод кладётся в кэш: следующий запрос получит все правки сразу.
 */
const editsInFlight = new Map<string, Promise<readonly HhResumeEdit[]>>();

export function editsPending(key: string): boolean {
  return editsInFlight.has(key);
}

export async function hhResumeEditsOf(
  deps: RouteDeps,
  candidateId: string,
  resume: SelectedWithSections,
  cluster: VacancyCluster,
  vacancyId: string,
): Promise<readonly HhResumeEdit[]> {
  const key = editsCacheKey(candidateId, hhEditsInput(deps, candidateId, resume, cluster, vacancyId), vacancyId);
  const cached = cachedEdits(key);
  if (cached) return cached;
  if (editsInFlight.has(key)) return [];
  const localized = await freshEdits(deps, candidateId, resume, cluster, vacancyId);
  if (localized.complete) {
    rememberEdits(key, localized.edits);
    return localized.edits;
  }
  const settled = localized.settled
    .then((edits) => {
      rememberEdits(key, edits);
      return edits;
    })
    .catch((error: unknown) => {
      console.error('[hh-edits] translation failed', { error: error instanceof Error ? error.message : String(error) });
      return localized.edits;
    })
    .finally(() => editsInFlight.delete(key));
  editsInFlight.set(key, settled);
  return localized.edits;
}

/** B682: ключ вариантов у правок с «Другим вариантом»; считается по правке до перевода. */
export function withVariantSubjects(
  deps: RouteDeps,
  candidateId: string,
  resume: SelectedWithSections,
  cluster: VacancyCluster,
  vacancyId: string,
  edits: readonly HhResumeEdit[],
): HhResumeEdit[] {
  const drafts = draftHhResumeEdits(hhEditsInput(deps, candidateId, resume, cluster, vacancyId));
  const subjects = new Map(drafts.filter(hasVariants).map((draft) => [draft.id, hhResumeVariantSubject(vacancyId, resume.id, draft)]));
  return edits.map((edit) => {
    const subjectId = subjects.get(edit.id);
    return subjectId ? { ...edit, variantOf: { vacancyId, subjectId } } : edit;
  });
}

/** Число правок у каждого прочитанного резюме — то же, что откроет разбор; сбой одного сверку не роняет. */
async function editCounts(
  deps: BoundDeps,
  candidateId: string,
  snapshot: HhResumeSnapshot,
  cluster: VacancyCluster,
  vacancyId: string,
): Promise<ReadonlyMap<string, number>> {
  const counted = await Promise.allSettled(
    readWithSections(snapshot).map(async (resume) => {
      const edits = await hhResumeEditsOf(deps, candidateId, resume, cluster, vacancyId);
      return [resume.id, edits.length] as const;
    }),
  );
  return new Map(counted.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])));
}

/** B678: правки выбранного резюме hh.ru «было → станет» по подтверждённому профилю платформы. */
const getEdits: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const query = reviewQuerySchema.safeParse(request.query ?? {});
  if (!query.success) return sendError(reply, request, 400, 'invalid_hh_review', t('Не указана вакансия.'), false);
  const snapshot = deps.hh.getSnapshot(candidateId);
  const selected = selectedWithSections(snapshot && resumesForVacancy(deps, snapshot, query.data.vacancyId));
  if (!selected) {
    return sendError(reply, request, 409, 'hh_resume_sections_missing', t('Выберите резюме hh.ru ещё раз: его разделы не прочитаны.'), false);
  }
  const cluster = resolvePoolVacancyCluster(deps.multiSourceEngine, query.data.vacancyId);
  if (!cluster) return sendError(reply, request, 404, 'vacancy_not_found', t('Вакансия не найдена.'), false);
  const { vacancyId } = query.data;
  const found = await hhResumeEditsOf(deps, candidateId, selected, cluster, vacancyId);
  const edits = withVariantSubjects(deps, candidateId, selected, cluster, vacancyId, found);
  // B787: перевод ещё идёт — экран повторит запрос, а не покажет «правок нет».
  const pending = editsPending(editsCacheKey(candidateId, hhEditsInput(deps, candidateId, selected, cluster, vacancyId), vacancyId));
  return { data: { resumeId: selected.id, vacancyId, edits, ...(pending ? { pending } : {}) }, meta: { requestId: request.id } };
};

/**
 * B922: дальше автоотклик эту вакансию не берёт ни под какой карточкой. `running` — он её уже
 * отправляет, `unknown` — мог отправить: повтор только по слову кандидата.
 */
function holdForHand(
  deps: BoundDeps,
  candidateId: string,
  { vacancyId, vacancyTitle, cardId, repeat }: z.infer<typeof attemptSchema>,
  record: { readonly title: string; readonly company?: string } | null | undefined,
  now: Date,
): 'taken' | 'running' | 'unknown' {
  const actions = deps.candidateActionRepository;
  if (!actions) return 'taken';
  const card = cardId ? deps.candidateStore.getApplication(candidateId, cardId) : null;
  const keys = vacancyKeys({
    title: record?.title ?? vacancyTitle ?? card?.vacancy?.title,
    company: record?.company ?? card?.vacancy?.company,
    clusterId: card?.clusterId ?? cardId,
    urls: [`https://hh.ru/vacancy/${vacancyId}`, card?.vacancy?.url],
  });
  if (actions.isVacancyBeingSent(candidateId, keys, new Date(now.getTime() - AUTO_APPLY_STALE_MS))) return 'running';
  if (!repeat && actions.mayHaveGone(candidateId, keys)) return 'unknown';
  actions.takeVacancyByHand(candidateId, keys, now.toISOString());
  return 'taken';
}

const postAttempt: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const parsed = attemptSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    return sendError(reply, request, 400, 'invalid_hh_apply', t('Подтвердите отклик и выберите резюме.'), false);
  }
  const now = new Date();
  const { vacancyId, resumeId: chosen, vacancyTitle, cardId } = parsed.data;
  const record = deps.multiSourceEngine.getVacancy?.(`src-hh-search:${vacancyId}`);
  if (vacancyTitle && record && !sameVacancyTitle(vacancyTitle, record.title)) {
    return sendError(reply, request, 409, 'hh_vacancy_mismatch', t('На hh.ru по этому адресу другая вакансия. Отклик не отправлен.'), false);
  }
  const gate = hhApplyGate({
    snapshot: deps.hh.getSnapshot(candidateId),
    resumeId: chosen,
    recent: deps.hh.recentAttempts(candidateId, now),
    forVacancy: deps.hh.attemptsFor(candidateId, vacancyId),
    now,
  });
  if (!gate.ok) {
    const [status, message] = refusalReplies()[gate.refusal];
    return sendError(reply, request, status, gate.refusal, message, false);
  }
  if (!hasApplyMandate(deps.capabilityConsentStore, candidateId)) {
    return sendError(reply, request, 403, APPLY_MANDATE_REQUIRED, t('Для отклика от вашего имени нужно ваше согласие.'), false);
  }
  const held = holdForHand(deps, candidateId, parsed.data, record, now);
  if (held === 'unknown') {
    // Код знает и прежнее приложение: спросить оно не умеет, но причину покажет.
    return sendError(reply, request, 409, 'no_confirmation', t('hh.ru не подтвердил отклик. Проверьте его на hh.ru.'), false);
  }
  if (held === 'running') {
    const [status, message] = refusalReplies().hh_apply_in_progress;
    return sendError(reply, request, status, 'hh_apply_in_progress', message, false);
  }
  const attemptId = deps.hh.startAttempt(candidateId, { vacancyId, resumeId: chosen, cardId, now });
  return reply.status(201).send({
    data: { attemptId, remainingToday: gate.remainingToday, consent: true },
    meta: { requestId: request.id },
  });
};

const consentIds = (attemptId: string): readonly string[] =>
  Array.from({ length: HH_CONSENTS_MAX }, (_, position) => `${attemptId}:${position}`);

/** B787: галочки попадают в журнал, только если форма ушла или могла уйти; отклик начат по поручению. */
function journalConsents(
  journal: SqliteApplyConsentJournal,
  candidateId: string,
  attemptId: string,
  { consents = [], outcome, failureCode, employer, applicationId }: z.infer<typeof resultSchema>,
  { mandateVersion, now }: { readonly mandateVersion: string; readonly now: Date },
): void {
  if (outcome === 'failed' && failureCode !== 'no_confirmation') return;
  const ids = consentIds(attemptId);
  consents.forEach(({ text, url }, position) => {
    const id = ids[position]!;
    journal.append(
      candidateId,
      {
        id,
        applicationId: applicationId && journal.ownsApplication(candidateId, applicationId) ? applicationId : null,
        host: 'hh.ru',
        employer: employer || 'hh.ru',
        checkboxText: text,
        policyUrl: url ?? null,
        policySha256: null,
        checkboxLabel: text,
        command: t('Отправить отклик'),
      },
      { mandateVersion, now },
    );
    journal.appendResult(candidateId, id, outcome === 'failed' ? 'unconfirmed' : 'sent', now);
  });
}

const postResult: Handler = async (deps, request, reply) => {
  const candidateId = await hhCandidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const { attemptId } = request.params as { attemptId: string };
  const parsed = resultSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    return sendError(reply, request, 400, 'invalid_hh_apply_result', t('Исход отклика не записался.'), false);
  }
  const stored = deps.hh.getAttempt(candidateId, attemptId);
  if (!stored) {
    return sendError(reply, request, 404, 'hh_apply_not_found', t('Такого отклика нет.'), false);
  }
  const { outcome, failureCode, vacancyId } = parsed.data;
  const now = new Date();
  const otherVacancy = vacancyId !== undefined && vacancyId !== stored.vacancyId;
  // Журнал до исхода: прерванная запись повторится вместе с ним, номера записей те же.
  if (!otherVacancy && stored.outcome === null) {
    const mandateVersion = acceptedMandate(deps.capabilityConsentStore, candidateId) ?? FIRST_APPLY_MANDATE;
    journalConsents(deps.journal, candidateId, attemptId, parsed.data, { mandateVersion, now });
  }
  const written =
    !otherVacancy &&
    (deps.hh.finishAttempt(candidateId, attemptId, { outcome, failureCode: failureCode ?? null, now }) ||
      (outcome === 'sent' &&
        vacancyId !== undefined &&
        deps.hh.markSentLater(candidateId, attemptId, { vacancyId, now })));
  if (!written) {
    return sendError(reply, request, 409, 'hh_apply_finished', t('Исход этого отклика уже записан.'), false);
  }
  if (outcome === 'sent' && stored.outcome !== null) {
    for (const id of consentIds(attemptId)) deps.journal.appendResult(candidateId, id, 'sent', now);
  }
  // Окно видело это на странице hh.ru: отправлять некуда, карточка уходит в архив с этой причиной.
  if (outcome === 'failed' && failureCode === 'vacancy_closed') {
    archiveClosedCards(deps, candidateId, ({ vacancy }) => hhVacancyIdFromUrl(vacancy?.url ?? '') === stored.vacancyId);
  }
  return { data: { attemptId, outcome: parsed.data.outcome }, meta: { requestId: request.id } };
};

export function registerHhSessionRoutes(
  app: FastifyInstance,
  deps: RouteDeps & { readonly journal: SqliteApplyConsentJournal },
): void {
  const repository = new SqliteHhSessionRepository({
    databasePath: deps.config.databasePath,
    encryptionKey: deps.config.dataEncryptionKey,
  });
  app.addHook('onClose', async () => repository.close());
  const bound: BoundDeps = { ...deps, hh: repository };
  const write = { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } };
  const base = '/api/v1/candidate/hh';
  app.get(`${base}/resumes`, withDeps(bound, getResumes));
  // Снимок с разделами и текстами до 5 резюме кириллицей (2 байта на символ) больше общего предела 256 КБ.
  app.put(`${base}/resumes`, { ...write, bodyLimit: RESUMES_BODY_LIMIT }, withDeps(bound, putResumes));
  app.put(`${base}/resumes/choice`, write, withDeps(bound, putChoice));
  app.put(`${base}/resumes/copy`, write, withDeps(bound, putCopy));
  app.put(`${base}/resumes/copy/unsettled`, write, withDeps(bound, putUnsettled));
  app.get(`${base}/resumes/review`, withDeps(bound, getReview));
  app.get(`${base}/resumes/edits`, withDeps(bound, getEdits));
  app.post(`${base}/applications`, write, withDeps(bound, postAttempt));
  app.post(`${base}/applications/:attemptId/result`, write, withDeps(bound, postResult));
}
