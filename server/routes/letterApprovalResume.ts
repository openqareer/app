import { createHash } from 'node:crypto';
import type { StoredCandidateDocument } from '../data/candidateStore';
import type { ResumeDocument, TargetedResumeSlice } from '../domain/resumeStudioTypes';
import { isBuiltVersion, type ResumeVersionContent, type StoredResumeVersion } from '../domain/resumeVersions';
import { buildTargetedResumeSlice } from '../domain/resumeStudio';
import { translatedDocument } from '../domain/resumeTranslation';
import type { ApplicationView } from '../domain/applicationDerivedFields';
import { relevanceOf, type ResumeRelevance } from '../domain/resumeRelevance';
import { composedResume, withProjectNames } from '../domain/resumeComposition';
import { fitVacancyResume, KEEP_RESULTS, RECENT_FIRST, type SheetFit } from '../domain/resumeSheetVolume';
import { sheetFit } from '../resumeBuilder/resumeSheetFit';
import { cardLifting, provenLifting, tailorResumeSlice, type Lifting } from '../domain/resumeVacancyEdits';
import { decisionsMark, isUndecided } from '../domain/resumeDecisions';
import { stillPrinted } from '../domain/resumePrinted';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import { wasSent } from '../../shared/applicationSent';
import { sheetFromDocument } from '../../shared/resumeBuilder/documentSheet';
import { NO_EDIT_CHOICES, type ResumeEditChoices } from '../../shared/resumeVacancyEdits';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import type { RouteDeps } from './deps';
import { candidatePlan } from './helpers';
import { documentForVacancy, printedDigest, readGeneralSnapshot, withDigest } from './generalResume';
import { BuiltDraftMemo, builtDraftKey } from './builtDraftMemo';
import { canonicalJson, currentMaster, versionContentOf, type CandidateResumeMaster } from './resumeMaster';
import { readVacancyFitTarget, vacancyFitContext } from './vacancyFitContext';

/** Пределы схемы версии резюме (`resumeVersionContentSchema`). */
const MAX_TITLE_LENGTH = 160;
const MAX_REQUIREMENTS = 50;
const MAX_REQUIREMENT_LENGTH = 160;
export const SNAPSHOT_PREFIX = 'approved-resume-';

/**
 * `targeted` — резюме под вакансию (Standard и выше), `master` — снимок общего резюме без подгонки (Free),
 * `general` — уже готовое общее резюме кандидата, которое он приложил сам, когда снимок не создался.
 */
export type AttachedResumeKind = 'targeted' | 'master' | 'general';

export interface AttachedResume {
  readonly kind: AttachedResumeKind;
  readonly versionId: string | null;
  readonly documentId: string;
  /** Когда снят снимок резюме. */
  readonly snapshotAt: string;
}

export interface LetterResumeState {
  /** Есть опыт работы: резюме существует и приложится к отклику. */
  readonly available: boolean;
  readonly kind: 'targeted' | 'master';
}

export interface GeneralResume {
  readonly documentId: string;
  readonly fileName: string;
}

/** Снимок резюме не создался: письмо не одобряется молча без резюме (решение владельца 08.11). */
export class ResumeSnapshotError extends Error {
  constructor(cause: unknown) {
    super('letter approval resume snapshot failed', { cause });
    this.name = 'ResumeSnapshotError';
  }
}

/**
 * Резюме есть, если в собранном мастер-документе есть хотя бы одно место работы. Проверяется документ,
 * а не черновик: место без подтверждённого факта в снимок не попадает. «О себе» без
 * опыта не считается: приложилась бы почти одна шапка.
 */
export function hasAttachableResume(document: ResumeDocument): boolean {
  return document.experience.length > 0;
}

/** Резюме под вакансию — функция Standard и выше; Free прикладывает общее резюме. Тариф — `candidatePlan`. */
export async function letterResumeKind(deps: RouteDeps, candidateId: string): Promise<LetterResumeState['kind']> {
  return (await candidatePlan(deps, candidateId)) === 'free' ? 'master' : 'targeted';
}

export async function letterResumeState(deps: RouteDeps, candidateId: string, document: ResumeDocument): Promise<LetterResumeState> {
  return { available: hasAttachableResume(document), kind: await letterResumeKind(deps, candidateId) };
}

/**
 * Одна версия на вакансию и ревизию мастер-резюме: повторное одобрение находит ту же версию,
 * а изменённое резюме даёт новую. Формат UUID нужен маршруту версий.
 */
/**
 * Правило сборки версии под вакансию. B713: версии до него перечисляли места работы без пунктов, и
 * одобренная такая версия возвращалась бы для той же вакансии и ревизии; новая сборка даёт новый id.
 */
export const TARGETED_RESUME_BUILD = 'b785-results-first';

/**
 * Версия — то, что собрано: подгонка по разбору вакансии, правки и перевод. Id из содержимого, поэтому
 * обновлённый разбор или новая редакция перевода собирают новую версию, а RU и EN листы всегда из одного
 * отбора пунктов (B785, Wildberries 40247: русский лист оставался прежней сборкой).
 */
function stableVersionId(candidateId: string, vacancyId: string, masterRevision: string, snapshot: unknown): string {
  const hex = createHash('sha256')
    .update(['letter-approval-resume', TARGETED_RESUME_BUILD, candidateId, vacancyId, masterRevision, canonicalJson(snapshot)].join('\u0000'))
    .digest('hex');
  const variant = ((Number.parseInt(hex[16] ?? '0', 16) & 0x3) | 0x8).toString(16);
  return [hex.slice(0, 8), hex.slice(8, 12), '5' + hex.slice(13, 16), variant + hex.slice(17, 20), hex.slice(20, 32)].join('-');
}

function versionTarget(cluster: VacancyCluster): { title: string; requirements: string[] } {
  const title = cluster.canonicalTitle.trim().slice(0, MAX_TITLE_LENGTH) || 'Резюме под вакансию';
  const requirements = cluster.skills
    .map((skill) => skill.trim().slice(0, MAX_REQUIREMENT_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_REQUIREMENTS);
  return { title, requirements };
}

/** Резюме под вакансию до правок: их перечень и решения кандидата считаются от него. */
export function targetedSliceFor(master: CandidateResumeMaster, cluster: VacancyCluster): TargetedResumeSlice {
  const target = versionTarget(cluster);
  const key = JSON.stringify(target);
  const known = lastSlices.get(master.document);
  if (known?.key === key) return known.slice;
  const slice = buildTargetedResumeSlice(master.document, target);
  lastSlices.set(master.document, { key, slice });
  return slice;
}

/** Один запрос спрашивает резюме под ту же вакансию несколько раз: помнится последнее (B989). */
const lastSlices = new WeakMap<ResumeDocument, { readonly key: string; readonly slice: TargetedResumeSlice }>();

/** Готовый разбор процента по вакансии: модель здесь не зовётся. */
export function vacancyRelevance(deps: RouteDeps, candidateId: string, cluster: VacancyCluster): ResumeRelevance {
  const target = deps.vacancyMechanics ? readVacancyFitTarget(deps, cluster.id) : undefined;
  const view = target && deps.vacancyMechanics
    ? deps.vacancyMechanics.view(vacancyFitContext(deps, candidateId, target, []), { queueRequirements: false })
    : null;
  return relevanceOf(view, cluster.skills);
}

/** Что поднимать в резюме под вакансию: по разбору, который уже готов (B990). */
export const vacancyLifting = (
  deps: RouteDeps,
  candidateId: string,
  cluster: VacancyCluster,
  slice: TargetedResumeSlice,
  choices: ResumeEditChoices,
  relevance: ResumeRelevance = vacancyRelevance(deps, candidateId, cluster),
): Lifting => provenLifting(slice, relevance, choices);

const VERSION_FILE = /-(\p{Hex_Digit}{8}(?:-\p{Hex_Digit}{4}){3}-\p{Hex_Digit}{12})\.json$/u;

/** Снимок резюме, с которым отклик уже ушёл: после отправки он не пересобирается. */
function sentSnapshot(deps: RouteDeps, candidateId: string, applicationId: string) {
  const application = deps.candidateStore.getApplication(candidateId, applicationId);
  return application && wasSent(application) ? linkedSnapshot(deps, candidateId, applicationId) : undefined;
}

const applicationsOf = (deps: RouteDeps, candidateId: string, cluster: VacancyCluster) =>
  deps.candidateStore.listApplications(candidateId).filter(
    ({ clusterId }) =>
      clusterId === cluster.id ||
      (clusterId !== null && resolveRowVacancyCluster(deps.multiSourceEngine, clusterId)?.id === cluster.id),
  );

/** Версии, которые кандидат одобрил для отклика на эту вакансию, от свежей к старой. */
function approvedVersions(deps: RouteDeps, candidateId: string, cluster: VacancyCluster): StoredResumeVersion[] {
  const { documents } = deps.candidateStore.getSnapshot(candidateId);
  const ids = applicationsOf(deps, candidateId, cluster).flatMap(({ id }) =>
    documents
      .filter(({ kind, fileName }) => kind === 'resume' && fileName.startsWith(snapshotFilePrefix(id)))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .flatMap(({ fileName }) => VERSION_FILE.exec(fileName)?.[1] ?? []),
  );
  return [...new Set(ids)].flatMap((id) => {
    const version = candidateVersion(deps, candidateId, id);
    return version?.status === 'approved' ? [version] : [];
  });
}

function sentVersion(deps: RouteDeps, candidateId: string, cluster: VacancyCluster): StoredResumeVersion | undefined {
  for (const application of applicationsOf(deps, candidateId, cluster)) {
    if (!wasSent(application)) continue;
    const versionId = VERSION_FILE.exec(sentSnapshot(deps, candidateId, application.id)?.fileName ?? '')?.[1];
    const version = versionId ? candidateVersion(deps, candidateId, versionId) : undefined;
    if (version) return version;
  }
  return undefined;
}

const candidateVersion = (deps: RouteDeps, candidateId: string, versionId: string) =>
  deps.candidateStore.getResumeVersion(candidateId, versionId) ?? undefined;

/** B946: города проживания в резюме под вакансию нет. */
function withoutOwnCity<T extends { readonly document: ResumeDocument }>(fitted: T): T {
  const document = documentForVacancy(fitted.document);
  return document === fitted.document ? fitted : { ...fitted, document };
}

/** Факты показывают, как кандидат сам пишет названия латиницей. */
export const nameSources = (master: Pick<CandidateResumeMaster, 'document'>, memory: readonly { readonly statement: string; readonly sensitive?: boolean }[] = []): string[] =>
  [master.document.about ?? '', ...memory.flatMap((fact) => (fact.sensitive === true ? [] : [fact.statement]))];

type Translate = (fitted: ResumeDocument, tailored: ResumeDocument) => ResumeDocument;

/** Текст, который уйдёт в файл: язык вакансии и выбранные названия проектов. */
export function vacancyTranslator(
  deps: RouteDeps,
  candidateId: string,
  master: CandidateResumeMaster,
  choices: ResumeEditChoices,
  facts: readonly string[] = nameSources(master, deps.candidateStore.getSnapshot(candidateId).memory),
): Translate {
  return (fitted, tailored) =>
    withProjectNames(translatedDocument(fitted, choices.lang, choices.translations ?? {}, tailored, facts), tailored, choices.projectNames);
}

/** Меряется то, что уйдёт в файл: перевод длиннее или короче исходного текста. */
export const vacancySheetFit = (candidateId: string, translate: Translate, tailored: ResumeDocument): SheetFit =>
  sheetFit(candidateId, (document) => sheetFromDocument(translate(documentForVacancy(document), tailored)));

type Planned =
  | { readonly stored: StoredResumeVersion }
  | {
      readonly stored: null;
      readonly id: string;
      readonly draft: ResumeVersionContent;
      readonly target: VersionTarget;
      /** Эта же сборка уже записана: повторный показ её не считает (B989). */
      readonly written?: StoredResumeVersion;
    };
type VersionTarget = Pick<ResumeVersionContent, 'vacancyId' | 'vacancyCompany' | 'decisions'>;

interface BuildRule {
  /** Нет — нынешний отбор. */
  readonly rule?: typeof RECENT_FIRST;
  readonly onRealSheet: boolean;
  readonly lifting: (slice: TargetedResumeSlice) => Lifting;
}

/** Прежние сборки: по ним узнаётся резюме, одобренное до того, как правила поменялись. */
const PAST_BUILDS: readonly BuildRule[] = [
  { rule: RECENT_FIRST, onRealSheet: false, lifting: cardLifting },
  { rule: KEEP_RESULTS, onRealSheet: false, lifting: cardLifting },
  { rule: KEEP_RESULTS, onRealSheet: true, lifting: cardLifting },
];

const builtDrafts = new BuiltDraftMemo();

/** Прежняя сборка из тех же данных, если её черновик никто не менял и ничего не одобрили. */
function writtenDraft(deps: RouteDeps, candidateId: string, key: string): StoredResumeVersion | undefined {
  const built = builtDrafts.get(key);
  const version = built && candidateVersion(deps, candidateId, built.id);
  if (version?.status !== 'draft' || version.revision !== 1) return undefined;
  const isApproved = (id: string) => candidateVersion(deps, candidateId, id)?.status === 'approved';
  return built?.past.some(isApproved) ? undefined : version;
}

interface BuildInputs {
  readonly deps: RouteDeps;
  readonly candidateId: string;
  readonly master: CandidateResumeMaster;
  readonly cluster: VacancyCluster;
  readonly choices: ResumeEditChoices;
  readonly relevance: ResumeRelevance;
  readonly translate: Translate;
  readonly now: Date;
}

/** Собирает версии одной вакансии по разным правилам из одного и того же резюме под неё. */
function versionBuilder({ deps, candidateId, master, cluster, choices, relevance, translate, now }: BuildInputs) {
  const { title } = versionTarget(cluster);
  const slice = targetedSliceFor(master, cluster);
  const current: BuildRule = {
    onRealSheet: true,
    lifting: (from) => vacancyLifting(deps, candidateId, cluster, from, choices, relevance),
  };
  const tailor = ({ lifting }: BuildRule) => tailorResumeSlice(slice, choices, lifting(slice));
  const build = (how: BuildRule) => {
    const fit = (tailored: TargetedResumeSlice) => {
      const onSheet = how.onRealSheet ? vacancySheetFit(candidateId, translate, tailored.document) : undefined;
      return withoutOwnCity(
        choices.composition ? composedResume(tailored, choices.composition, relevance, onSheet?.all) : fitVacancyResume(tailored, relevance, now, how.rule, onSheet),
      );
    };
    const content = versionContentOf(slice, title, 'draft', () => tailor(how), translate, fit);
    // Разбор появился или обновился после прежней версии: она собирается заново, уже по нему.
    return { content, id: stableVersionId(candidateId, cluster.id, master.revision, content.snapshot) };
  };
  return { current, build, whole: () => tailor(current).document };
}

/** Какая версия сейчас у вакансии: ушедшая, одобренная или новая сборка. Ничего не записывает. */
function plannedVersion(
  deps: RouteDeps,
  candidateId: string,
  master: CandidateResumeMaster,
  cluster: VacancyCluster,
  choices: ResumeEditChoices,
): Planned {
  const sent = sentVersion(deps, candidateId, cluster);
  if (sent) return { stored: sent };
  const facts = nameSources(master, deps.candidateStore.getSnapshot(candidateId).memory);
  const translate = vacancyTranslator(deps, candidateId, master, choices, facts);
  const relevance = vacancyRelevance(deps, candidateId, cluster);
  const now = new Date();
  const { current, build, whole: wholeOf } = versionBuilder({ deps, candidateId, master, cluster, choices, relevance, translate, now });
  const approved = approvedVersions(deps, candidateId, cluster);
  const [latest] = approved;
  if (latest) {
    const whole = wholeOf();
    if (isKept(deps, candidateId, latest, choices, [translate(documentForVacancy(whole), whole), whole])) return { stored: latest };
  }
  const company = cluster.canonicalCompany.trim().slice(0, 300);
  const target = { vacancyId: cluster.id, ...(company ? { vacancyCompany: company } : {}), decisions: decisionsMark(choices) };
  const key = builtDraftKey([
    candidateId, cluster.id, versionTarget(cluster), master.revision, master.document, facts, relevance, choices,
    approved.map(({ id }) => id), now.toISOString().slice(0, 10),
  ]);
  const written = writtenDraft(deps, candidateId, key);
  if (written) return { stored: null, id: written.id, draft: written, target, written };
  // B964: одобренное по прежнему отбору не пересобирается, пока напечатанное в нём то же.
  const past = approved.length > 0 ? PAST_BUILDS : PAST_BUILDS.filter(({ onRealSheet }) => !onRealSheet);
  const pastIds: string[] = [];
  const approvedAs = ({ content, id }: ReturnType<typeof build>) => {
    const digest = printedDigest(content.snapshot.document);
    const same = approved.find(({ snapshot }) => printedDigest(snapshot.document) === digest) ?? candidateVersion(deps, candidateId, id);
    return same?.status === 'approved' ? same : undefined;
  };
  const fresh = build(current);
  const kept = approved.length > 0 ? approvedAs(fresh) : undefined;
  if (kept) return { stored: kept };
  for (const rule of past) {
    const built = build(rule);
    pastIds.push(built.id);
    const same = approvedAs(built);
    if (same) return { stored: same };
  }
  builtDrafts.set(key, { id: fresh.id, past: pastIds.filter((id) => id !== fresh.id) });
  return { stored: null, id: fresh.id, draft: fresh.content, target };
}

/** B990: решения кандидата те же, и всё напечатанное в одобренной версии в профиле не изменилось. */
function isKept(deps: RouteDeps, candidateId: string, version: StoredResumeVersion, choices: ResumeEditChoices, documents: readonly [ResumeDocument, ResumeDocument]): boolean {
  if (version.decisions ? version.decisions !== decisionsMark(choices) : !isUndecided(choices)) return false;
  const { memory } = deps.candidateStore.getSnapshot(candidateId);
  // Без отметки неизвестно, переписывал ли кандидат пункт: сверяется дословно.
  const isUnchanged = ({ status, updatedAt }: (typeof memory)[number]) => status !== 'corrected' || updatedAt <= version.createdAt;
  const unchangedFacts = new Set(version.decisions ? memory.filter(isUnchanged).map(({ id }) => id) : []);
  return stillPrinted(version.snapshot.document, { documents, unchangedFacts });
}

/** Лист, который кандидат видит на шаге «Резюме»; ушедший с откликом больше не меняется. */
export function shownResume(deps: RouteDeps, candidateId: string, master: CandidateResumeMaster, cluster: VacancyCluster, choices: ResumeEditChoices) {
  const planned = plannedVersion(deps, candidateId, master, cluster, choices);
  const { id, snapshot } = planned.stored ?? { id: planned.id, snapshot: planned.draft.snapshot };
  return { id, document: snapshot.document, sent: sentVersion(deps, candidateId, cluster)?.id === id };
}

/**
 * Сборка пишет черновик (B952): одобряет его только кандидат, вместе с откликом или кнопкой «Одобрить
 * резюме». То же содержимое находит ту же версию, и уже одобренная остаётся одобренной.
 */
function builtVersion(deps: RouteDeps, candidateId: string, master: CandidateResumeMaster, cluster: VacancyCluster, choices: ResumeEditChoices): StoredResumeVersion {
  const planned = plannedVersion(deps, candidateId, master, cluster, choices);
  if (planned.stored) return planned.stored;
  const { id: versionId, draft, target } = planned;
  if (planned.written) return withCleanDraft(deps, candidateId, planned.written, target);
  const { candidateStore } = deps;
  const created = candidateStore.createResumeVersion(
    candidateId,
    versionId,
    master.revision,
    { ...draft, ...target },
  );
  const version = created.status === 'id_conflict'
    ? candidateStore.getResumeVersion(candidateId, versionId)
    : created.version;
  if (!version) throw new Error('letter approval resume version could not be read');
  return withCleanDraft(deps, candidateId, version, target);
}

/**
 * Черновик могли поправить до B952, и в него вернулся город проживания (B641). Показ и отправка читают
 * саму версию, поэтому город убирается из неё. Одобренная не меняется.
 */
function withCleanDraft(
  deps: RouteDeps,
  candidateId: string,
  version: StoredResumeVersion,
  target: VersionTarget,
): StoredResumeVersion {
  const snapshot = withoutOwnCity(version.snapshot);
  // B990: тот же текст мог собраться при других решениях; одобрят его уже с нынешними.
  const isCurrent = snapshot === version.snapshot && version.decisions === target.decisions;
  if (version.status !== 'draft' || isCurrent) return version;
  return updateVersion(deps, candidateId, version, { ...target, snapshot });
}

function updateVersion(deps: RouteDeps, candidateId: string, version: StoredResumeVersion, patch: Partial<ResumeVersionContent>): StoredResumeVersion {
  const { id, revision, sourceMasterRevision, createdAt: _created, updatedAt: _updated, ...content } = version;
  const result = deps.candidateStore.updateResumeVersion(candidateId, id, revision, sourceMasterRevision, { ...content, ...patch });
  if (result.status !== 'updated') throw new Error('resume version could not be updated: ' + result.status);
  return result.version;
}

/** Кандидат одобрил показанную версию: содержимое то же, меняется только статус. */
function approveVersion(deps: RouteDeps, candidateId: string, versionId: string): void {
  const version = candidateVersion(deps, candidateId, versionId);
  if (version?.status === 'draft') updateVersion(deps, candidateId, version, { status: 'approved' });
}

function snapshotFilePrefix(applicationId: string): string {
  return SNAPSHOT_PREFIX + applicationId + '-';
}

const masterFilePrefix = (applicationId: string): string => snapshotFilePrefix(applicationId) + 'master-';

function newest(documents: readonly StoredCandidateDocument[]): StoredCandidateDocument | undefined {
  return documents.reduce<StoredCandidateDocument | undefined>(
    (latest, document) => (!latest || document.createdAt > latest.createdAt ? document : latest),
    undefined,
  );
}

/**
 * Привязанный снимок заявки — последний созданный: каждая привязка создаёт новый документ, а повтор
 * с тем же снимком ничего не создаёт. Так дубль виден без отдельного чтения материалов заявки.
 */
function linkedSnapshot(
  deps: RouteDeps,
  candidateId: string,
  applicationId: string,
  application: Pick<ApplicationView, 'materials'> | null = deps.candidateStore.getApplication(candidateId, applicationId),
) {
  const { candidateStore } = deps;
  if (!application?.materials.resume) return undefined;
  const prefix = snapshotFilePrefix(applicationId);
  return newest(
    candidateStore
      .getSnapshot(candidateId)
      .documents.filter((document) => document.kind === 'resume' && document.fileName.startsWith(prefix)),
  );
}

/** Общее резюме, которое кандидат загрузил или импортировал сам; снимки одобрений сюда не входят. */
export function generalResumeOf(deps: RouteDeps, candidateId: string): GeneralResume | null {
  const document = newest(
    deps.candidateStore
      .getSnapshot(candidateId)
      .documents.filter((item) => item.kind === 'resume' && item.source !== 'generated' && !item.fileName.startsWith(SNAPSHOT_PREFIX)),
  );
  return document ? { documentId: document.id, fileName: document.fileName } : null;
}

interface SnapshotPlan {
  readonly kind: 'targeted' | 'master';
  readonly versionId: string | null;
  readonly fileName: string;
  readonly snapshotAt: string;
  readonly content: Record<string, unknown>;
}

function targetedPlan(deps: RouteDeps, candidateId: string, applicationId: string, master: CandidateResumeMaster, cluster: VacancyCluster, choices: ResumeEditChoices): SnapshotPlan {
  return versionPlan(applicationId, builtVersion(deps, candidateId, master, cluster, choices));
}

function versionPlan(applicationId: string, version: StoredResumeVersion): SnapshotPlan {
  return {
    kind: 'targeted',
    versionId: version.id,
    fileName: snapshotFilePrefix(applicationId) + version.id + '.json',
    snapshotAt: version.createdAt,
    content: { resumeVersionId: version.id, sourceMasterRevision: version.sourceMasterRevision, title: version.title, snapshot: version.snapshot },
  };
}

/** Free: общее резюме как есть, без подгонки под вакансию и без версии «под вакансию». */
function masterPlan(applicationId: string, master: CandidateResumeMaster, approvedAt: string): SnapshotPlan {
  const document = documentForVacancy(master.document);
  const revisionKey = createHash('sha256').update(master.revision).digest('hex').slice(0, 32);
  return {
    kind: 'master',
    versionId: null,
    fileName: masterFilePrefix(applicationId) + revisionKey + '.json',
    snapshotAt: approvedAt,
    content: { resumeVersionId: null, sourceMasterRevision: master.revision, title: 'Общее резюме', snapshot: { document } },
  };
}

/** Версия кандидата собрана под эту вакансию. Правка до B952 стирала вакансию у собранной версии. */
export function isVersionOf(deps: RouteDeps, candidateId: string, versionId: string, cluster: Pick<VacancyCluster, 'id'>): boolean {
  const version = candidateVersion(deps, candidateId, versionId);
  return Boolean(version && isBuiltVersion(version) && (version.vacancyId ?? cluster.id) === cluster.id);
}

/** Показанная кандидату версия; на Free к отклику идёт общее резюме. */
function shownPlan(deps: RouteDeps, candidateId: string, { applicationId, cluster, resumeKind, shownVersionId }: AttachResumeInput): SnapshotPlan | null {
  if (!shownVersionId || resumeKind !== 'targeted') return null;
  const version = candidateVersion(deps, candidateId, shownVersionId);
  if (!version || !isVersionOf(deps, candidateId, shownVersionId, cluster)) throw new Error('shown resume version is not of this vacancy');
  return versionPlan(applicationId, version);
}

function planSnapshot(deps: RouteDeps, candidateId: string, applicationId: string, cluster: VacancyCluster, approvedAt: string, master: CandidateResumeMaster, choices: ResumeEditChoices, kind: LetterResumeState['kind']): SnapshotPlan {
  return kind === 'master'
    ? masterPlan(applicationId, master, approvedAt)
    : targetedPlan(deps, candidateId, applicationId, master, cluster, choices);
}

/** Кнопка «Подготовить резюме»: повторяет создание снимка, не трогая письмо и заявку. */
/** B631: the version id lets the letter open the resume it will attach in a panel over itself. */
export async function prepareLetterResume(
  deps: RouteDeps,
  candidateId: string,
  cluster: VacancyCluster,
  choices: ResumeEditChoices = NO_EDIT_CHOICES,
): Promise<LetterResumeState & { readonly versionId: string | null }> {
  const master = currentMaster(deps, candidateId);
  const state = await letterResumeState(deps, candidateId, master.document);
  if (!state.available || state.kind === 'master') return { ...state, versionId: null };
  try {
    return { ...state, versionId: builtVersion(deps, candidateId, master, cluster, choices).id };
  } catch (error) {
    throw new ResumeSnapshotError(error);
  }
}

/** Версия под вакансию, приложенная к отклику сейчас; файл, который кандидат приложил сам, — `null`. */
export function attachedVersion(
  deps: RouteDeps,
  candidateId: string,
  applicationId: string,
  /** Уже прочитанный отклик: список не читает каждый ещё раз. */
  application?: ApplicationView,
): AttachedResume | null {
  const linked = linkedSnapshot(deps, candidateId, applicationId, application);
  const versionId = linked ? VERSION_FILE.exec(linked.fileName)?.[1] : undefined;
  if (!linked || !versionId) return null;
  if (deps.candidateStore.linkedMaterialId(candidateId, applicationId, 'resume') !== linked.id) return null;
  return { kind: 'targeted', versionId, documentId: linked.id, snapshotAt: linked.createdAt };
}

/** Снимок общего резюме, приложенный к отклику сейчас; приложено другое — `null`. */
export function attachedGeneral(deps: RouteDeps, candidateId: string, applicationId: string): AttachedResume | null {
  const documentId = deps.candidateStore.linkedMaterialId(candidateId, applicationId, 'resume');
  const document = documentId ? deps.candidateStore.getDocument(candidateId, documentId) : null;
  if (!document?.fileName.startsWith(masterFilePrefix(applicationId))) return null;
  return { kind: 'master', versionId: null, documentId: document.id, snapshotAt: document.createdAt };
}

/**
 * B953: приложения до этой правки читают резюме по `versionId`, а без него берут текущее из профиля.
 * У общего резюме это id снимка: маршрут версий отдаёт по нему одобренный текст.
 */
export function resumeForApp<T extends AttachedResume | null>(resume: T): T {
  return resume?.kind === 'master' ? { ...resume, versionId: resume.documentId } : resume;
}

/** Файл, который кандидат приложил сам: снимок его не заменяет. */
function hasOwnFile(deps: RouteDeps, candidateId: string, applicationId: string): boolean {
  const documentId = deps.candidateStore.linkedMaterialId(candidateId, applicationId, 'resume');
  const document = documentId ? deps.candidateStore.getDocument(candidateId, documentId) : null;
  return Boolean(document && !document.fileName.startsWith(snapshotFilePrefix(applicationId)));
}

/** Одобренный отклик ещё не ушёл: снимок резюме можно заменить, а потерянный — приложить (B785). */
export function canReplaceResume(deps: RouteDeps, candidateId: string, applicationId: string): boolean {
  const application = deps.candidateStore.getApplication(candidateId, applicationId);
  return Boolean(application && !wasSent(application) && !hasOwnFile(deps, candidateId, applicationId));
}

/** «Одобрить резюме» для общего: прикладывает ровно показанный текст; профиль уже другой — `null`. */
export function attachShownGeneral(deps: RouteDeps, candidateId: string, applicationId: string, cluster: VacancyCluster, digest: string): AttachedResume | null {
  if (!canReplaceResume(deps, candidateId, applicationId)) return null;
  const master = currentMaster(deps, candidateId);
  const shown = documentForVacancy(master.document);
  if (!hasAttachableResume(shown) || withDigest(shown).digest !== digest) return null;
  const approvedAt = new Date().toISOString();
  return saveSnapshot(deps, candidateId, masterPlan(applicationId, master, approvedAt), { applicationId, cluster, approvedAt });
}

/** «Одобрить резюме»: прикладывает ровно показанную версию этой вакансии; нельзя — `null`. */
export function attachShownVersion(deps: RouteDeps, candidateId: string, applicationId: string, cluster: VacancyCluster, versionId: string): AttachedResume | null {
  if (!canReplaceResume(deps, candidateId, applicationId)) return null;
  const current = attachedVersion(deps, candidateId, applicationId);
  const version = candidateVersion(deps, candidateId, versionId);
  if (current?.versionId !== versionId && !isVersionOf(deps, candidateId, versionId, cluster)) return null;
  approveVersion(deps, candidateId, versionId);
  if (current?.versionId === versionId) return current;
  if (!version) return null;
  return saveSnapshot(deps, candidateId, versionPlan(applicationId, version), {
    applicationId, cluster, approvedAt: new Date().toISOString(),
  });
}

/** Снимок не создался, и кандидат выбрал своё общее резюме: привязываем его как есть. */
function attachGeneralResume(deps: RouteDeps, candidateId: string, applicationId: string, documentId: string): AttachedResume | undefined {
  const general = generalResumeOf(deps, candidateId);
  if (general?.documentId !== documentId) return undefined;
  const document = deps.candidateStore.getDocument(candidateId, documentId);
  if (!document) return undefined;
  deps.candidateStore.linkApplicationMaterial(candidateId, applicationId, 'resume', documentId);
  return { kind: 'general', versionId: null, documentId, snapshotAt: document.createdAt };
}

export interface AttachResumeInput {
  readonly applicationId: string;
  readonly cluster: VacancyCluster;
  readonly approvedAt: string;
  readonly generalResumeId?: string;
  /** Решения кандидата по правкам под вакансию (B785). */
  readonly choices?: ResumeEditChoices;
  /** Вид резюме по тарифу; читается до транзакции одобрения, внутри неё базу пользователей не ждём. */
  readonly resumeKind: LetterResumeState['kind'];
  /** Отклик одобрил сам кандидат; у отклика по правилу версия остаётся черновиком (B952). */
  readonly approvedByCandidate?: boolean;
  /** Версия, которую кандидат видел, когда одобрял: профиль мог измениться после показа (B952). */
  readonly shownVersionId?: string;
}

function saveSnapshot(deps: RouteDeps, candidateId: string, plan: SnapshotPlan, { applicationId, cluster, approvedAt }: Pick<AttachResumeInput, 'applicationId' | 'cluster' | 'approvedAt'>): AttachedResume {
  const content = { version: 1, kind: plan.kind, ...plan.content, vacancyId: cluster.id, applicationId, approvedAt, sent: false };
  // Без разобранного текста: снимок не попадает в знания консультанта, там уже есть мастер-резюме.
  const { document } = deps.candidateStore.saveDocumentAndLinkApplicationMaterial(candidateId, applicationId, 'resume', {
    kind: 'resume',
    source: 'generated',
    fileName: plan.fileName,
    mimeType: 'application/json',
    contentBase64: Buffer.from(JSON.stringify(content), 'utf8').toString('base64'),
    parseStatus: 'not_applicable',
  });
  return { kind: plan.kind, versionId: plan.versionId, documentId: document.id, snapshotAt: plan.snapshotAt };
}

/**
 * При одобрении письма к заявке привязывается снимок резюме (решение владельца 06.11: резюме уходит
 * во всех каналах). Ничего не отправляется. Вызывается внутри транзакции одобрения: сбой снимка
 * бросает `ResumeSnapshotError`, и письмо не одобряется. Опыта нет — `null`, письмо его не обещает.
 */
export function attachApprovedResume(deps: RouteDeps, candidateId: string, input: AttachResumeInput): AttachedResume | null {
  const { applicationId, cluster, approvedAt, generalResumeId } = input;
  const master = currentMaster(deps, candidateId);
  if (!hasAttachableResume(master.document)) return null;
  const sent = sentSnapshot(deps, candidateId, applicationId);
  if (sent) {
    const versionId = VERSION_FILE.exec(sent.fileName)?.[1] ?? null;
    return { kind: versionId ? 'targeted' : 'master', versionId, documentId: sent.id, snapshotAt: sent.createdAt };
  }
  if (generalResumeId) {
    const general = attachGeneralResume(deps, candidateId, applicationId, generalResumeId);
    if (general) return general;
  }
  try {
    const linked = linkedSnapshot(deps, candidateId, applicationId);
    const plan = shownPlan(deps, candidateId, input) ?? planSnapshot(deps, candidateId, applicationId, cluster, approvedAt, master, input.choices ?? NO_EDIT_CHOICES, input.resumeKind);
    if (input.approvedByCandidate && plan.versionId) approveVersion(deps, candidateId, plan.versionId);
    if (plan.kind === 'master') {
      // Одобрено письмо, а не новое резюме: прежний снимок меняет только «Одобрить резюме».
      const kept = attachedGeneral(deps, candidateId, applicationId);
      if (kept && readGeneralSnapshot(deps, candidateId, kept.documentId)) return kept;
    } else if (linked?.fileName === plan.fileName) {
      return { kind: plan.kind, versionId: plan.versionId, documentId: linked.id, snapshotAt: plan.snapshotAt };
    }
    return saveSnapshot(deps, candidateId, plan, { applicationId, cluster, approvedAt });
  } catch (error) {
    throw new ResumeSnapshotError(error);
  }
}
