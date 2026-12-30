import {
  autoApplyMinimumFit,
  autoApplyRuleKey,
  contactedCompanyKeys,
  type AttemptEntry,
  type SentCard,
} from '../domain/autoApply';
import type { AutoApplyPlatform } from '../../shared/autoApply';
import { companyStopKey, type CandidateAutomationRules } from '../domain/candidateAutomation';
import { formatLocalDate } from '../../shared/timezoneUtils';
import {
  MAX_OPEN_CANDIDATE_AUTOMATION_ITEMS,
  type CandidateAutomationQueueItem,
  type CandidateAutomationSettings,
  type SqliteCandidateAutomationRepository,
} from './sqliteCandidateAutomationRepository';

/** Столько писем за проход: каждое пишет модель, а очередь на день собирается за час-полтора. */
export const AUTO_APPLY_LETTERS_PER_PASS = 3;
/** Столько форм работодателей читается за один проход кандидата. */
export const AUTO_APPLY_FORMS_PER_PASS = 20;
const COOLDOWN_DAYS = 14;
const JOURNAL_LIMIT = 5_000;

/** Вакансия подборки с откликом через hh.ru или быстрым откликом LinkedIn. */
export interface AutoApplyVacancy {
  readonly platform: AutoApplyPlatform;
  readonly clusterId: string;
  /** Все записи этой карточки: отклик или черновик на любую из них занимает вакансию. */
  readonly cardIds?: readonly string[];
  /** Адреса всех этих записей: по ним узнаётся старый отклик. */
  readonly cardUrls?: readonly string[];
  readonly title: string;
  readonly company: string;
  readonly targetUrl: string;
  /** Процент, который кандидат видит в списке; `null` — ещё не посчитан. */
  readonly fit: number | null;
  readonly requirements: { readonly matched: number; readonly total: number };
}

export interface AutoApplyFillPorts {
  readonly repository: SqliteCandidateAutomationRepository;
  /** Max и поручение откликаться от имени кандидата. */
  readonly isAllowed: (candidateId: string) => Promise<boolean>;
  /** Площадка готова принимать отклики: у hh.ru прочитаны резюме, LinkedIn не ждёт шага кандидата. */
  readonly isReady: (candidateId: string, platform: AutoApplyPlatform) => boolean;
  /** Подборка кандидата в порядке списка, только целевые роли правила. */
  readonly vacancies: (
    candidateId: string,
    rules: CandidateAutomationRules,
    platforms: readonly AutoApplyPlatform[],
  ) => Promise<readonly AutoApplyVacancy[]>;
  readonly fitsRoles: (item: CandidateAutomationQueueItem, roles: readonly string[]) => boolean;
  readonly applications: (candidateId: string) => readonly SentCard[];
  /** У вакансии уже есть карточка или отклик: ею занимается сам кандидат. */
  readonly isTaken: (candidateId: string, vacancy: AutoApplyVacancy) => boolean;
  readonly saveCard: (candidateId: string, vacancy: AutoApplyVacancy) => string | null;
  /** B909: площадка подтвердила, что вакансия снята: письмо и резюме к ней не готовятся. */
  readonly isGone?: (clusterId: string) => Promise<boolean>;
  readonly writeLetter: (candidateId: string, clusterId: string) => Promise<string | null>;
  /** B981: в письме осталась ошибка русского языка — само оно не уходит, а ждёт кандидата. */
  readonly letterWaits?: (candidateId: string, vacancy: AutoApplyVacancy, letter: string) => boolean;
  /** Площадка формы отказала или молчит: пока пауза, вакансию не трогаем и место в проходе не тратим. */
  readonly isFormPaused?: (vacancy: AutoApplyVacancy) => boolean;
  /** Форма спрашивает то, на что ответит только кандидат, или не прочиталась: письмо не пишется. */
  readonly asksCandidate?: (candidateId: string, vacancy: AutoApplyVacancy) => Promise<boolean>;
  /** Ответы и резюме собираются заранее, как у ручного отклика. */
  readonly prepareForm?: (candidateId: string, vacancy: AutoApplyVacancy) => Promise<void>;
}

function mayPrepare(
  repository: SqliteCandidateAutomationRepository,
  candidateId: string,
  settings: CandidateAutomationSettings,
  now: Date,
): boolean {
  const runtime = repository.schedulerRepository.getRuntime(candidateId);
  const automatic = settings.mode === 'automatic';
  return (
    settings.enabled &&
    (automatic || settings.mode === 'approval_required') &&
    settings.rules.roles.length > 0 &&
    !(settings.pausedUntil && Date.parse(settings.pausedUntil) > now.getTime()) &&
    !runtime.emergencyPaused &&
    runtime.status !== 'error' &&
    repository.hasActiveConsent(candidateId, 'drafts') &&
    repository.hasActiveConsent(candidateId, 'send_after_approval') &&
    (!automatic || repository.hasActiveConsent(candidateId, 'automatic_submission'))
  );
}

interface Rule {
  readonly candidateId: string;
  readonly key: string;
  readonly settings: CandidateAutomationSettings;
  /** Письма уходят без одобрения каждого: режим «сразу», и первое письмо правила одобрено. */
  readonly automatic: boolean;
}

function readRule(repository: SqliteCandidateAutomationRepository, candidateId: string): Rule {
  const settings = repository.getSettings(candidateId);
  const key = autoApplyRuleKey(settings.rules.roles);
  const automatic = settings.mode === 'automatic' && repository.isRuleApproved(candidateId, key);
  return { candidateId, key, settings, automatic };
}

const pendingOf = (repository: SqliteCandidateAutomationRepository, candidateId: string) =>
  repository.listQueue(candidateId, { status: 'pending_approval', limit: MAX_OPEN_CANDIDATE_AUTOMATION_ITEMS });

/** Правило одобрено: письма, подготовленные до этого, больше кандидата не ждут. */
function approveWaiting(repository: SqliteCandidateAutomationRepository, rule: Rule, now: Date): void {
  if (!rule.automatic) return;
  for (const item of pendingOf(repository, rule.candidateId)) {
    const { ruleKey, letterText, approvalExpired } = item.payload;
    if (ruleKey !== rule.key || !letterText.trim() || approvalExpired) continue;
    repository.transitionQueueItem(rule.candidateId, item.id, 'approve', now.toISOString(), 'automatic_consent');
  }
}

/** Порог подняли: то, что кандидат не одобрил сам, а процент ниже нового, из очереди выходит. */
function dropBelowMinimum(repository: SqliteCandidateAutomationRepository, rule: Rule, now: Date): void {
  const { candidateId } = rule;
  const minimum = autoApplyMinimumFit(rule.settings.rules.minimumMatchPercent);
  for (const { id, payload } of [...pendingOf(repository, candidateId), ...repository.listApprovedQueue(candidateId)]) {
    if (payload.approvalType === 'candidate' || payload.fit === undefined || payload.fit >= minimum) continue;
    repository.transitionQueueItem(candidateId, id, 'remove', now.toISOString());
  }
}

type Room = Readonly<Partial<Record<AutoApplyPlatform, number>>>;

/** Первое письмо правила ждёт кандидата: пока он его не одобрит, готовится только одно. */
function isFirstLetter({ settings, automatic }: Rule): boolean {
  return settings.mode === 'automatic' && !automatic;
}

/** Сколько откликов ещё готовить каждой площадке: одно письмо до первого одобрения, потом — остаток дня. */
function roomFor(ports: AutoApplyFillPorts, rule: Rule, now: Date): Room {
  const { repository } = ports;
  const { candidateId, settings } = rule;
  const pending = pendingOf(repository, candidateId);
  const waits = isFirstLetter(rule) && pending.some(({ payload }) => payload.ruleKey === rule.key);
  const scheduler = repository.schedulerRepository;
  const { dailyLimits, timezone } = scheduler.getSchedule(candidateId);
  const today = formatLocalDate(now, timezone);
  const open = [...pending, ...repository.listApprovedQueue(candidateId)];
  const left = (platform: AutoApplyPlatform): number => {
    if (waits || !ports.isReady(candidateId, platform)) return 0;
    if (isFirstLetter(rule)) return 1;
    const queued = open.filter(({ payload }) => payload.platform === platform).length;
    return dailyLimits[platform] - scheduler.countDailyAttempts(candidateId, today, platform) - queued;
  };
  return Object.fromEntries(settings.rules.platforms.map((platform) => [platform, Math.max(0, left(platform))]));
}

/** Компании, куда второй отклик не ставится: стоп-лист, отклики за 14 дней и сама очередь. */
function closedCompanies(ports: AutoApplyFillPorts, candidateId: string, now: Date): Set<string> {
  const { repository } = ports;
  const journal: readonly AttemptEntry[] = repository.schedulerRepository.listJournal(candidateId, {
    periodDays: COOLDOWN_DAYS,
    limit: JOURNAL_LIMIT,
    now: now.toISOString(),
  });
  const queued = [...pendingOf(repository, candidateId), ...repository.listApprovedQueue(candidateId)];
  return new Set([
    ...repository.listStopCompanyKeys(candidateId),
    ...contactedCompanyKeys(ports.applications(candidateId), journal, now),
    ...queued.flatMap(({ payload }) => companyStopKey(payload.company) ?? []),
  ]);
}

/** Правило не менялось, пока модель писала письмо. */
function isSameRule(ports: AutoApplyFillPorts, rule: Rule, now: Date): boolean {
  const current = readRule(ports.repository, rule.candidateId);
  return (
    current.key === rule.key &&
    current.settings.mode === rule.settings.mode &&
    current.automatic === rule.automatic &&
    mayPrepare(ports.repository, rule.candidateId, current.settings, now)
  );
}

/**
 * B922: один проход по кандидату — подходящие вакансии подборки получают письмо и встают в очередь.
 * На площадку ничего не уходит: отправляет приложение, когда сервер выдаст ему отклик.
 */
export async function fillAutoApplyQueue(
  ports: AutoApplyFillPorts,
  candidateId: string,
  now = new Date(),
): Promise<number> {
  const { repository } = ports;
  const settings = repository.getSettings(candidateId);
  if (!mayPrepare(repository, candidateId, settings, now)) return 0;
  const { roles } = settings.rules;
  repository.reviewRuleChange(candidateId, autoApplyRuleKey(roles), (item) => ports.fitsRoles(item, roles), now.toISOString());
  if (!(await ports.isAllowed(candidateId))) return 0;
  const rule = readRule(repository, candidateId);
  dropBelowMinimum(repository, rule, now);
  approveWaiting(repository, rule, now);
  return addVacancies(ports, rule, roomFor(ports, rule, now), now);
}

/** Один автоотклик на карточку: стоявший в очереди на другой её город тоже считается. */
function isQueued({ repository }: AutoApplyFillPorts, candidateId: string, { clusterId, cardIds = [] }: AutoApplyVacancy): boolean {
  return [...new Set([clusterId, ...cardIds])].some((id) => repository.getQueueItemByCluster(candidateId, id) !== null);
}

/** Пока отклики ждут одобрения, первыми идут формы, о которых заранее известно, что вопросов нет. */
function inOrder(rule: Rule, vacancies: readonly AutoApplyVacancy[]): readonly AutoApplyVacancy[] {
  if (rule.automatic) return vacancies;
  const isRead = ({ platform }: AutoApplyVacancy) => platform === 'site';
  return [...vacancies.filter(isRead), ...vacancies.filter((one) => !isRead(one))];
}

async function addVacancies(ports: AutoApplyFillPorts, rule: Rule, room: Room, now: Date): Promise<number> {
  const { candidateId, settings } = rule;
  const platforms = settings.rules.platforms.filter((platform) => (room[platform] ?? 0) > 0);
  if (platforms.length === 0) return 0;
  const limit = isFirstLetter(rule) ? 1 : AUTO_APPLY_LETTERS_PER_PASS;
  const minimum = autoApplyMinimumFit(settings.rules.minimumMatchPercent);
  const closed = closedCompanies(ports, candidateId, now);
  const added: AutoApplyPlatform[] = [];
  const isFull = (platform: AutoApplyPlatform) =>
    added.filter((one) => one === platform).length >= (room[platform] ?? 0);
  let written = 0;
  let asked = 0;
  for (const vacancy of inOrder(rule, await ports.vacancies(candidateId, settings.rules, platforms))) {
    if (added.length >= limit || written >= AUTO_APPLY_LETTERS_PER_PASS) break;
    const company = companyStopKey(vacancy.company);
    if (isFull(vacancy.platform) || vacancy.fit === null || vacancy.fit < minimum) continue;
    if (!company || closed.has(company)) continue;
    if (isQueued(ports, candidateId, vacancy)) continue;
    if (ports.isTaken(candidateId, vacancy)) continue;
    const isSite = vacancy.platform === 'site';
    // Чтение формы письма не тратит, но и площадки за один проход все сразу не читаются.
    if (isSite && (asked >= AUTO_APPLY_FORMS_PER_PASS || ports.isFormPaused?.(vacancy))) continue;
    if (isSite) asked += 1;
    else written += 1;
    if (await ports.isGone?.(vacancy.clusterId)) continue;
    if (await ports.asksCandidate?.(candidateId, vacancy)) continue;
    if (isSite) written += 1;
    const letter = await ports.writeLetter(candidateId, vacancy.clusterId);
    if (letter?.trim()) await ports.prepareForm?.(candidateId, vacancy);
    if (!isSameRule(ports, rule, now)) return added.length;
    if (!letter?.trim() || !addItem(ports, rule, vacancy, letter, now)) continue;
    closed.add(company);
    added.push(vacancy.platform);
  }
  return added.length;
}

function addItem(ports: AutoApplyFillPorts, rule: Rule, vacancy: AutoApplyVacancy, letterText: string, now: Date): boolean {
  const applicationId = ports.saveCard(rule.candidateId, vacancy);
  if (!applicationId) return false;
  const { clusterId, platform, title, company, targetUrl, requirements, fit } = vacancy;
  ports.repository.addQueueItem(
    rule.candidateId,
    {
      clusterId, applicationId, platform, title, role: title, company, targetUrl, requirements,
      letterText, materials: [], ruleKey: rule.key, ...(fit === null ? {} : { fit }),
    },
    'today',
    rule.automatic,
    now.toISOString(),
  );
  if (ports.letterWaits?.(rule.candidateId, vacancy, letterText)) {
    ports.repository.replaceLetter(rule.candidateId, clusterId, letterText, false, now.toISOString());
  }
  return true;
}
