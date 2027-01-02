import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { StoredCandidateDocument } from '../data/candidateStore';
import type { ApplicationView } from '../domain/applicationDerivedFields';
import {
  letterFactSource,
  letterFreshness,
  type LetterFactMark,
  type LetterFactSource,
  type LetterFreshness,
} from '../domain/letterFreshness';
import { wasSent } from '../../shared/applicationSent';
import { isCompanyAddressee } from '../../shared/companyAddressee';
import { withoutResidence } from '../domain/letterResidence';
import { appliesOnHh } from '../vacancies/applyOnHh';
import { resolveSendableCluster } from '../vacancies/recordLost';
import type { RouteDeps } from './deps';
import { authenticateCandidate } from './helpers';
import { attachedGeneral, attachedVersion, resumeForApp } from './letterApprovalResume';
import { letterVacancyTexts, type LetterDraftDeps } from './letterDraftRoutes';
import type { ResumeEditDeps } from './resumeEditRoutes';
import { isComposedAfter } from './resumeComposed';
import { LastRead } from './letterMarksMemo';
import { isResumeOutdated, rememberedOutdatedCheck, type ResumeTexts } from './resumeOutdated';

/** Имя файла снимка одобренного письма: `approved-letter-<approvalId>.json`. */
export const APPROVED_LETTER_PREFIX = 'approved-letter-';

/** Сколько последних одобрений читается в поиске одобрения вакансии: чтение не растёт с историей. */
const MAX_APPROVALS_SCANNED = 50;

const attachedResumeSchema = z.object({
  kind: z.enum(['targeted', 'master', 'general']),
  versionId: z.string().nullable(),
  documentId: z.string(),
  snapshotAt: z.string(),
});

const storedSnapshotSchema = z.object({
  vacancyId: z.string(),
  applicationId: z.string(),
  approvedAt: z.string(),
  subject: z.string().nullable().optional(),
  body: z.string(),
  recipient: z.record(z.string(), z.string()).nullable().optional().catch(undefined),
  variantId: z.string().nullable().optional(),
  language: z.enum(['en', 'ru']).optional(),
  tone: z.enum(['executive', 'confident', 'technical']).optional(),
  /** С B711 снимок помнит привязанное резюме; у прежних снимков поля нет. */
  resume: attachedResumeSchema.nullable().optional(),
  /** С какими фактами письмо одобрено; у прежних снимков поля нет. */
  factMark: z.object({ profileHash: z.string(), ownNumbers: z.array(z.string()) }).optional(),
});

export interface StoredLetterApproval extends LetterFreshness {
  readonly applicationId: string;
  readonly documentId: string;
  readonly approvedAt: string;
  readonly status: 'approved';
  readonly sent: false;
  readonly resume: z.infer<typeof attachedResumeSchema> | null;
  readonly subject: string | null;
  readonly body: string;
  /** Какой вариант письма одобрен; `null` — первое письмо или снимок до B711. */
  readonly variantId: string | null;
  /** Язык и тон одобренного письма (B645): экран показывает их после перезагрузки; `null` — нет в снимке. */
  readonly language: 'en' | 'ru' | null;
  readonly tone: 'executive' | 'confident' | 'technical' | null;
}

function readSnapshot(deps: RouteDeps, candidateId: string, document: StoredCandidateDocument) {
  const stored = deps.candidateStore.getDocument(candidateId, document.id);
  if (!stored) return null;
  try {
    const parsed = storedSnapshotSchema.safeParse(
      JSON.parse(Buffer.from(stored.contentBase64, 'base64').toString('utf8')),
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Одобрения от свежего к старому. Заявка удалена — одобрения нет. */
function* recentApprovals(deps: RouteDeps, candidateId: string, vacancyId?: string) {
  for (const document of recentApprovalDocuments(deps, candidateId)) {
    const snapshot = readSnapshot(deps, candidateId, document);
    if (!snapshot || (vacancyId && snapshot.vacancyId !== vacancyId)) continue;
    const application = deps.candidateStore.getApplication(candidateId, snapshot.applicationId);
    if (!application) continue;
    // B946: ушедшее письмо остаётся тем, что получил работодатель.
    const body = wasSent(application) ? snapshot.body : withoutResidence(snapshot.body);
    yield { document, snapshot: { ...snapshot, body } };
  }
}

type VacancyApproval = ReturnType<typeof recentApprovals> extends Generator<infer T> ? T : never;

function toApproval(
  deps: RouteDeps,
  candidateId: string,
  { document, snapshot }: VacancyApproval,
  source: LetterFactSource,
): StoredLetterApproval {
  return {
    applicationId: snapshot.applicationId,
    documentId: document.id,
    approvedAt: snapshot.approvedAt,
    status: 'approved',
    sent: false,
    resume: resumeForApp(shownResume(deps, candidateId, snapshot.applicationId, snapshot.resume)),
    subject: snapshot.subject ?? null,
    body: snapshot.body,
    variantId: snapshot.variantId ?? null,
    language: snapshot.language ?? null,
    tone: snapshot.tone ?? null,
    ...freshnessOf(deps, snapshot.vacancyId, source, snapshot.body, snapshot.factMark ?? null),
  };
}

/**
 * Последнее одобренное письмо вакансии (B711): одобрение переживает уход с экрана и перезапуск.
 * Ничего не пишет.
 */
export function latestLetterApproval(
  deps: RouteDeps,
  candidateId: string,
  vacancyId: string,
  source: LetterFactSource,
): StoredLetterApproval | null {
  const [found] = recentApprovals(deps, candidateId, vacancyId);
  return found ? toApproval(deps, candidateId, found, source) : null;
}

/** Последнее одобренное письмо каждой вакансии: для списка снимки читаются один раз. */
export function latestLetterApprovals(
  deps: RouteDeps,
  candidateId: string,
  source: LetterFactSource,
): ReadonlyMap<string, StoredLetterApproval> {
  const found = [...recentApprovals(deps, candidateId)].reverse();
  const newest = new Map(found.map((approval) => [approval.snapshot.vacancyId, approval]));
  return new Map([...newest].map(([id, approval]) => [id, toApproval(deps, candidateId, approval, source)]));
}

/** B843: самое свежее одобрение вакансии, текст которого отличается от последнего. */
function previousLetterApproval(
  deps: RouteDeps,
  candidateId: string,
  vacancyId: string,
  source: LetterFactSource,
): (StoredLetterApproval & { readonly recipient: unknown }) | null {
  let latestBody: string | null = null;
  for (const found of recentApprovals(deps, candidateId, vacancyId)) {
    latestBody ??= found.snapshot.body;
    if (found.snapshot.body === latestBody) continue;
    // Возврат одобряет этот текст заново: адресат берётся из того же снимка.
    return { ...toApproval(deps, candidateId, found, source), recipient: found.snapshot.recipient ?? null };
  }
  return null;
}

/** Показанную позже версию кандидат одобрил отдельно (B785). */
function shownResume(
  deps: RouteDeps,
  candidateId: string,
  applicationId: string,
  approved: StoredLetterApproval['resume'] | undefined,
  application?: ApplicationView,
): StoredLetterApproval['resume'] {
  // Своё резюме кандидата вместо снимка остаётся.
  if (approved?.kind === 'general') return approved;
  const version = attachedVersion(deps, candidateId, applicationId, application);
  if (version) return version.versionId === approved?.versionId ? approved : version;
  return attachedGeneral(deps, candidateId, applicationId) ?? approved ?? null;
}

function freshnessOf(
  deps: RouteDeps,
  vacancyId: string,
  source: LetterFactSource,
  body: string,
  mark: LetterFactMark | null,
): LetterFreshness {
  return letterFreshness(source, body, letterVacancyTexts(deps, vacancyId), mark);
}

/** Правка письма до одобрения; одобренное письмо она не заменяет. */
export function storedDraft(
  deps: LetterDraftDeps,
  candidateId: string,
  vacancyId: string,
  source: LetterFactSource,
) {
  const draft = deps.letterDrafts.read(candidateId, vacancyId);
  if (!draft) return null;
  const { body, variantId, savedAt, mark } = draft;
  return { body, variantId, savedAt, ...freshnessOf(deps, vacancyId, source, body, mark) };
}

/**
 * B963: письмо, которое ушло с этим откликом: последнее одобрение самого отклика не позже отправки.
 * Письма людям и одобрения после отправки не в счёт; ищем по всей истории.
 */
export function sentLetterApproval(deps: RouteDeps, candidateId: string, applicationId: string, sentAt: string) {
  for (const document of approvalDocuments(deps, candidateId)) {
    const snapshot = readSnapshot(deps, candidateId, document);
    if (!snapshot || snapshot.applicationId !== applicationId) continue;
    // Письмо знакомому или рекрутёру — не письмо отклика.
    if (snapshot.recipient && !isCompanyAddressee(snapshot.recipient.id ?? '')) continue;
    if (snapshot.approvedAt <= sentAt) return snapshot;
  }
  return null;
}

/** B922: последнее одобренное письмо самого отклика; письма людям не в счёт. */
export function approvedLetterText(
  deps: RouteDeps,
  candidateId: string,
  applicationId: string,
): string | null {
  const application = deps.candidateStore.getApplication(candidateId, applicationId);
  if (!application) return null;
  for (const document of approvalDocuments(deps, candidateId)) {
    const snapshot = readSnapshot(deps, candidateId, document);
    if (!snapshot || snapshot.applicationId !== applicationId) continue;
    if (snapshot.recipient && !isCompanyAddressee(snapshot.recipient.id ?? '')) continue;
    return wasSent(application) ? snapshot.body : withoutResidence(snapshot.body);
  }
  return null;
}

function recentApprovalDocuments(deps: RouteDeps, candidateId: string): StoredCandidateDocument[] {
  return approvalDocuments(deps, candidateId).slice(0, MAX_APPROVALS_SCANNED);
}

/** Все одобрения от свежего к старому. */
function approvalDocuments(deps: RouteDeps, candidateId: string): StoredCandidateDocument[] {
  return deps.candidateStore
    .getSnapshot(candidateId)
    .documents.filter(
      (document) =>
        document.kind === 'cover_letter' && document.fileName.startsWith(APPROVED_LETTER_PREFIX),
    )
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

/**
 * Отклики кандидата с одобренным письмом (B645): список «Откликов» показывает у черновика
 * то же, что экран письма. Удалённые заявки не попадают. Ничего не пишет.
 */
export function approvedLetterApplicationIds(deps: RouteDeps, candidateId: string): string[] {
  const ids = new Set<string>();
  for (const document of recentApprovalDocuments(deps, candidateId)) {
    const snapshot = readSnapshot(deps, candidateId, document);
    if (!snapshot || ids.has(snapshot.applicationId)) continue;
    if (deps.candidateStore.getApplication(candidateId, snapshot.applicationId))
      ids.add(snapshot.applicationId);
  }
  return [...ids];
}

/** Что списку нужно от одобрения; само письмо в памяти не остаётся. */
type ApprovalMark = Pick<z.infer<typeof storedSnapshotSchema>, 'vacancyId' | 'applicationId' | 'resume'>;
const approvalMarks = new LastRead<ApprovalMark | null>();

/** Отметки последних одобрений: содержимое снимка не меняется, прочитанный раз не расшифровывается. */
function recentApprovalMarks(deps: RouteDeps, candidateId: string): ApprovalMark[] {
  const last = approvalMarks.open(deps.candidateStore, candidateId);
  const marks = recentApprovalDocuments(deps, candidateId).map((document) =>
    last.read(document.id, () => {
      const snapshot = readSnapshot(deps, candidateId, document);
      return snapshot && { vacancyId: snapshot.vacancyId, applicationId: snapshot.applicationId, resume: snapshot.resume };
    }),
  );
  last.keep();
  return marks.filter((mark) => mark !== null);
}

/**
 * Отметки списка «Откликов»: где письмо одобрено и где одобренное резюме разошлось с профилем (B955).
 * Одобрения и отклики читаются один раз на весь список. Ничего не пишет.
 */
export function letterMarks(
  deps: ResumeTexts,
  candidateId: string,
  applications: readonly ApplicationView[],
): { readonly approvedLetterIds: string[]; readonly outdatedResumeIds: string[] } {
  const byId = new Map(applications.map((application) => [application.id, application]));
  const approvals = recentApprovalMarks(deps, candidateId).flatMap((mark) => {
    const application = byId.get(mark.applicationId);
    return application ? [{ ...mark, application }] : [];
  });
  // Экран отклика показывает последнее одобрение вакансии: список сверяет его же.
  const newest = new Map([...approvals].reverse().map((approval) => [approval.vacancyId, approval]));
  const check = rememberedOutdatedCheck(deps, candidateId);
  const outdated = [...newest.values()].filter(({ vacancyId, application, resume }) => {
    if (application.stage !== 'saved' || wasSent(application)) return false;
    // На hh.ru уходит резюме hh.ru, а без вакансии новое не собрать: одобрять нечего.
    const cluster = resolveSendableCluster(deps.multiSourceEngine, vacancyId);
    if (!cluster || appliesOnHh(deps, candidateId, vacancyId, cluster, applications)) return false;
    return check.isOutdated(shownResume(deps, candidateId, application.id, resume, application));
  });
  check.keep();
  return {
    approvedLetterIds: [...new Set(approvals.map(({ applicationId }) => applicationId))],
    outdatedResumeIds: outdated.map(({ applicationId }) => applicationId),
  };
}

/** B955: экран узнаёт, что резюме разошлось с профилем, даже когда новое собрать не удалось. */
function withResumeState(deps: ResumeEditDeps, candidateId: string, vacancyId: string, approval: StoredLetterApproval | null) {
  const application = approval && deps.candidateStore.getApplication(candidateId, approval.applicationId);
  if (!approval || !application || wasSent(application)) return approval;
  // Вакансии уже нет: новое резюме не собрать, остаётся одобренное.
  if (!resolveSendableCluster(deps.multiSourceEngine, vacancyId)) return approval;
  return {
    ...approval,
    ...(isResumeOutdated(deps, candidateId, approval.resume) ? { resumeOutdated: true } : {}),
    ...(isComposedAfter(deps, candidateId, vacancyId, approval.resume) ? { resumeRecomposed: true } : {}),
  };
}

function readApprovalHandler(pick: typeof latestLetterApproval) {
  return async (
    deps: LetterDraftDeps & ResumeEditDeps,
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<unknown> => {
    const { authService, candidateStore, config } = deps;
    const candidate = await authenticateCandidate(
      request,
      reply,
      candidateStore,
      authService,
      config,
    );
    if (!candidate) return undefined;
    const vacancyId = (request.params as { id: string }).id;
    const source = letterFactSource(candidateStore.getSnapshot(candidate.id));
    return {
      data: {
        approval: withResumeState(deps, candidate.id, vacancyId, pick(deps, candidate.id, vacancyId, source)),
        draft: storedDraft(deps, candidate.id, vacancyId, source),
      },
      meta: { requestId: request.id },
    };
  };
}

/** `GET /api/v1/candidate/vacancies/:id/letter-approvals/latest`. */
export const handleReadLetterApproval = readApprovalHandler(latestLetterApproval);

/** `GET /api/v1/candidate/vacancies/:id/letter-approvals/previous` (B843). */
export const handleReadPreviousLetterApproval = readApprovalHandler(previousLetterApproval);
