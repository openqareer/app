import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  DEFAULT_RESUME_TEMPLATE,
  resumeEditDecisionSchema,
  type ResumeEditChoices,
  type ResumeEditDecision,
  type ResumeEditsState,
} from '../../shared/resumeVacancyEdits';
import type { SqliteResumeEditChoicesRepository } from '../candidate/sqliteResumeEditChoicesRepository';
import {
  editSource,
  keepsSourceNumbers,
  resumeVacancyEdits,
  shownEdits,
  tailorResumeSlice,
  withDecision,
} from '../domain/resumeVacancyEdits';
import { compositionState, decideComposition, projectIdOf } from '../domain/resumeComposition';
import { documentLang, isTranslated, translateDocument } from '../domain/resumeTranslation';
import { appliesOnHh } from '../vacancies/applyOnHh';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import type { RouteDeps } from './deps';
import {
  authenticateCandidate,
  csrfError,
  hasSafeMutationOrigin,
  sendError,
  withDeps,
} from './helpers';
import { hasAttachableResume, letterResumeKind, shownResume, targetedSliceFor, vacancyLifting, vacancyRelevance, vacancySheetFit, vacancyTranslator } from './letterApprovalResume';
import { currentMaster } from './resumeMaster';
import { TRANSLATION_BUDGET_MS, vacancyLang, withVacancyLang } from './resumeDefaultLang';

export type ResumeEditDeps = RouteDeps & {
  readonly resumeEdits: SqliteResumeEditChoicesRepository;
};

type Refusal = readonly [status: number, code: string, message: string];
const isRefusal = (value: ResumeEditChoices | Refusal): value is Refusal => Array.isArray(value);
const INVALID = (): Refusal => [400, 'invalid_resume_edit', t('Правка не прошла проверку.')];
const STALE = (): Refusal => [409, 'resume_edit_stale', t('Резюме изменилось. Откройте его снова.')];
const NUMBERS = (): Refusal => [422, 'resume_edit_numbers', t('Этого числа нет в профиле.')];
const FULL = (): Refusal => [
  422,
  'resume_full',
  t('Не помещается на две страницы. Сначала уберите другой пункт.'),
];
const UNTRANSLATED = (): Refusal => [503, 'resume_not_translated', t('Перевод не собрался. Повторите.')];
const nowIso = () => new Date().toISOString();

const PATH = '/api/v1/candidate/vacancies/:id/resume-edits';

async function context(deps: ResumeEditDeps, request: FastifyRequest, reply: FastifyReply) {
  const candidate = await authenticateCandidate(
    request,
    reply,
    deps.candidateStore,
    deps.authService,
    deps.config,
  );
  if (!candidate) return undefined;
  const cluster = resolveRowVacancyCluster(
    deps.multiSourceEngine,
    (request.params as { id: string }).id,
  );
  if (!cluster) {
    sendError(reply, request, 404, 'vacancy_not_found', t('Вакансия не найдена.'), false);
    return undefined;
  }
  const { id } = request.params as { id: string };
  return { candidateId: candidate.id, cluster, onHh: appliesOnHh(deps, candidate.id, id, cluster) };
}

type Found = NonNullable<Awaited<ReturnType<typeof context>>>;

/** Общее резюме (Free) под вакансию не меняется, на hh.ru уходит резюме hh.ru: правок у них нет. */
async function sliceOf(deps: RouteDeps, { candidateId, cluster, onHh }: Found) {
  if (onHh || (await letterResumeKind(deps, candidateId)) === 'master') return null;
  const master = currentMaster(deps, candidateId);
  return { ...targetedSliceFor(master, cluster), master };
}

type Slice = NonNullable<Awaited<ReturnType<typeof sliceOf>>>;

const liftingOf = (deps: RouteDeps, { candidateId, cluster }: Found, slice: Slice, choices: ResumeEditChoices) =>
  vacancyLifting(deps, candidateId, cluster, slice, choices);

function stateOf(
  deps: RouteDeps,
  slice: Slice | null,
  stored: ResumeEditChoices,
  found: Found,
): ResumeEditsState {
  const { candidateId, cluster } = found;
  const template = stored.template ?? DEFAULT_RESUME_TEMPLATE;
  if (!slice) return { edits: [], lang: null, template };
  const choices = withVacancyLang(deps, stored, slice, cluster);
  const lifting = liftingOf(deps, found, slice, choices);
  const { document } = tailorResumeSlice(slice, choices, lifting);
  const shown =
    choices.lang && isTranslated(document, choices.lang, choices.translations ?? {})
      ? choices.lang
      : documentLang(document);
  const edits = resumeVacancyEdits(slice, choices, lifting);
  if (!hasAttachableResume(document)) return { edits, lang: shown, template };
  const sheet = shownResume(deps, candidateId, slice.master, cluster, choices);
  const state = { edits: shownEdits(edits, slice, sheet.document), lang: shown, template };
  if (sheet.sent) return state;
  const composition = compositionState(document, sheet.document, shown, stored.composition, stored.projectNames);
  return { ...state, composition };
}

async function handleRead(deps: ResumeEditDeps, request: FastifyRequest, reply: FastifyReply) {
  const found = await context(deps, request, reply);
  if (!found) return undefined;
  const slice = await sliceOf(deps, found);
  const choices = deps.resumeEdits.read(found.candidateId, found.cluster.id);
  reply.header('cache-control', 'private, no-store');
  return { data: stateOf(deps, slice, choices, found), meta: { requestId: request.id } };
}

type CompositionDecision = Extract<
  ResumeEditDecision,
  { action: 'remove' | 'return' | 'projectName' | 'reset' }
>;
type SliceDecision = Exclude<ResumeEditDecision, CompositionDecision | { action: 'template' }>;

const isComposition = (decision: ResumeEditDecision): decision is CompositionDecision =>
  ['remove', 'return', 'projectName', 'reset'].includes(decision.action);

/** Решение о составе ложится на лист, который кандидат видит; профиль не меняется. */
function composed(
  deps: RouteDeps,
  slice: Slice,
  stored: ResumeEditChoices,
  decision: CompositionDecision,
  found: Found,
): ResumeEditChoices | Refusal {
  const { candidateId, cluster } = found;
  const choices = withVacancyLang(deps, stored, slice, cluster);
  const shown = shownResume(deps, candidateId, slice.master, cluster, choices);
  if (shown.sent) return STALE();
  const composedAt = nowIso();
  if (decision.action === 'reset') {
    return { ...stored, composition: undefined, projectNames: undefined, composedAt };
  }
  const { document } = tailorResumeSlice(slice, stored, liftingOf(deps, found, slice, stored));
  if (decision.action === 'projectName') {
    const id = projectIdOf(decision.id);
    if (!document.projects?.some((project) => project.id === id)) return STALE();
    return { ...stored, projectNames: { ...stored.projectNames, [id]: decision.name }, composedAt };
  }
  const relevance = vacancyRelevance(deps, candidateId, cluster);
  const onSheet = vacancySheetFit(candidateId, vacancyTranslator(deps, candidateId, slice.master, choices), document);
  const composition = decideComposition(document, shown.document, stored.composition, decision, relevance, onSheet.all);
  if (composition === 'stale') return STALE();
  if (composition === 'full') return FULL();
  return { ...stored, composition, composedAt };
}

/** Что кандидат решил; отказ — код и слова ответа. */
function decided(
  deps: RouteDeps,
  slice: Slice,
  current: ResumeEditChoices,
  decision: SliceDecision,
  found: Found,
): ResumeEditChoices | Refusal {
  if (decision.action === 'lang') {
    const lang = decision.lang === vacancyLang(deps, found.cluster) ? undefined : decision.lang;
    return { ...current, lang };
  }
  const source = editSource(slice, decision.id, liftingOf(deps, found, slice, current));
  if (source === null) return STALE();
  if (decision.action === 'text' && !keepsSourceNumbers(decision.text, source)) return NUMBERS();
  return withDecision(current, decision, source);
}

/** Переводит недостающие строки; готовое хранится и при сбое, чтобы повтор просил только остаток. */
async function translated(
  deps: ResumeEditDeps,
  found: Found,
  slice: Slice,
  choices: ResumeEditChoices,
): Promise<ResumeEditChoices | Refusal> {
  const { lang } = withVacancyLang(deps, choices, slice, found.cluster);
  if (!lang || lang === documentLang(slice.document)) return choices;
  const result = await translateDocument(
    tailorResumeSlice(slice, choices, liftingOf(deps, found, slice, choices)).document,
    lang,
    choices.translations ?? {},
    deps.experienceFactRewriter,
    TRANSLATION_BUDGET_MS,
  );
  if (result.complete) return { ...choices, translations: result.translations };
  const { candidateId, cluster } = found;
  const current = deps.resumeEdits.read(candidateId, cluster.id);
  const translations = { ...current.translations, ...result.translations };
  deps.resumeEdits.save(candidateId, cluster.id, { ...current, translations }, nowIso());
  return UNTRANSLATED();
}

async function handleDecide(deps: ResumeEditDeps, request: FastifyRequest, reply: FastifyReply) {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const found = await context(deps, request, reply);
  if (!found) return undefined;
  const refuse = ([status, code, message]: Refusal) =>
    sendError(reply, request, status, code, message, status === 503);
  const parsed = resumeEditDecisionSchema.safeParse(request.body);
  if (!parsed.success) return refuse(INVALID());
  const { candidateId, cluster } = found;
  const decision = parsed.data;
  const slice = await sliceOf(deps, found);
  const read = () => deps.resumeEdits.read(candidateId, cluster.id);
  if (decision.action === 'template') {
    // Шаблон есть и у общего резюме; одобрения он не снимает.
    const choices = { ...read(), template: decision.template };
    deps.resumeEdits.save(candidateId, cluster.id, choices, nowIso());
    return { data: stateOf(deps, slice, choices, found), meta: { requestId: request.id } };
  }
  if (!slice) return refuse(STALE());
  if (isComposition(decision)) {
    const choices = composed(deps, slice, read(), decision, found);
    if (isRefusal(choices)) return refuse(choices);
    deps.resumeEdits.save(candidateId, cluster.id, choices, nowIso());
    return { data: stateOf(deps, slice, choices, found), meta: { requestId: request.id } };
  }
  const wanted = decided(deps, slice, read(), decision, found);
  if (isRefusal(wanted)) return refuse(wanted);
  // Языка по умолчанию кандидат не просил: сбой его перевода правку не держит.
  const asked = decision.action === 'lang' || Boolean(wanted.lang);
  const ready = asked ? await translated(deps, found, slice, wanted) : wanted;
  if (isRefusal(ready)) return refuse(ready);
  // Пока шёл перевод, кандидат мог решить другую правку: решение ложится на свежие.
  const latest = decided(deps, slice, read(), decision, found);
  if (isRefusal(latest)) return refuse(latest);
  const translations = { ...latest.translations, ...ready.translations };
  const choices = Object.keys(translations).length > 0 ? { ...latest, translations } : latest;
  deps.resumeEdits.save(candidateId, cluster.id, choices, nowIso());
  return { data: stateOf(deps, slice, choices, found), meta: { requestId: request.id } };
}

/** B785, o03: правки резюме под вакансию — список и решения кандидата. */
export function registerResumeEditRoutes(app: FastifyInstance, deps: ResumeEditDeps): void {
  app.get(PATH, withDeps(deps, handleRead));
  app.put(PATH, { bodyLimit: 8 * 1_024 }, withDeps(deps, handleDecide));
}
