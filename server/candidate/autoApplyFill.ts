import {
  autoApplyMinimumFit,
  autoApplyRuleKey,
  contactedCompanyKeys,
  type AttemptEntry,
  type SentCard,
} from '../domain/autoApply';
import { companyStopKey } from '../domain/candidateAutomation';
import { formatLocalDate } from '../../shared/timezoneUtils';
import {
  MAX_OPEN_CANDIDATE_AUTOMATION_ITEMS,
  type CandidateAutomationQueueItem,
  type CandidateAutomationRules,
  type CandidateAutomationSettings,
  type SqliteCandidateAutomationRepository,
} from './sqliteCandidateAutomationRepository';

/** Столько писем за проход: каждое пишет модель, а очередь на день собирается за час-полтора. */
export const AUTO_APPLY_LETTERS_PER_PASS = 3;
const COOLDOWN_DAYS = 14;
const JOURNAL_LIMIT = 5_000;

/** Вакансия подборки с откликом через hh.ru. */
export interface AutoApplyVacancy {
  readonly clusterId: string;
  readonly title: string;
  readonly company: string;
  readonly targetUrl: string;
  /** Процент, который кандидат видит в списке; `null` — ещё не посчитан. */
  readonly fit: number | null;
  readonly requirements: { readonly matched: number; readonly total: number };
}

export interface AutoApplyFillPorts {
  readonly repository: SqliteCandidateAutomationRepository;
  /** Max, поручение откликаться от имени кандидата и прочитанные резюме hh.ru. */
  readonly isAllowed: (candidateId: string) => Promise<boolean>;
  /** Подборка кандидата в порядке списка, только целевые роли правила. */
  readonly vacancies: (candidateId: string, rules: CandidateAutomationRules) => Promise<readonly AutoApplyVacancy[]>;
  readonly fitsRoles: (item: CandidateAutomationQueueItem, roles: readonly string[]) => boolean;
  readonly applications: (candidateId: string) => readonly SentCard[];
  /** У вакансии уже есть карточка или отклик: ею занимается сам кандидат. */
  readonly isTaken: (candidateId: string, vacancy: AutoApplyVacancy) => boolean;
  readonly saveCard: (candidateId: string, vacancy: AutoApplyVacancy) => string | null;
  readonly writeLetter: (candidateId: string, clusterId: string) => Promise<string | null>;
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
    settings.rules.platforms.includes('hh') &&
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
    if (item.payload.ruleKey !== rule.key || !item.payload.letterText.trim()) continue;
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

/** Сколько откликов ещё готовить: одно письмо до первого одобрения, потом — остаток дня. */
function roomFor(repository: SqliteCandidateAutomationRepository, rule: Rule, now: Date): number {
  const { candidateId, settings } = rule;
  const pending = pendingOf(repository, candidateId);
  if (settings.mode === 'automatic' && !rule.automatic) {
    return pending.some(({ payload }) => payload.ruleKey === rule.key) ? 0 : 1;
  }
  const scheduler = repository.schedulerRepository;
  const { dailyLimits, timezone } = scheduler.getSchedule(candidateId);
  const used = scheduler.countDailyAttempts(candidateId, formatLocalDate(now, timezone), 'hh');
  const open = pending.length + repository.listApprovedQueue(candidateId).length;
  return dailyLimits.hh - used - open;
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
  const room = Math.min(roomFor(repository, rule, now), AUTO_APPLY_LETTERS_PER_PASS);
  if (room <= 0) return 0;
  return addVacancies(ports, rule, room, now);
}

async function addVacancies(ports: AutoApplyFillPorts, rule: Rule, room: number, now: Date): Promise<number> {
  const { candidateId, settings } = rule;
  const minimum = autoApplyMinimumFit(settings.rules.minimumMatchPercent);
  const closed = closedCompanies(ports, candidateId, now);
  let added = 0;
  let written = 0;
  for (const vacancy of await ports.vacancies(candidateId, settings.rules)) {
    if (added >= room || written >= AUTO_APPLY_LETTERS_PER_PASS) break;
    const company = companyStopKey(vacancy.company);
    if (vacancy.fit === null || vacancy.fit < minimum) continue;
    if (!company || closed.has(company)) continue;
    if (ports.repository.getQueueItemByCluster(candidateId, vacancy.clusterId)) continue;
    if (ports.isTaken(candidateId, vacancy)) continue;
    written += 1;
    const letter = await ports.writeLetter(candidateId, vacancy.clusterId);
    if (!isSameRule(ports, rule, now)) return added;
    if (!letter?.trim() || !addItem(ports, rule, vacancy, letter, now)) continue;
    closed.add(company);
    added += 1;
  }
  return added;
}

function addItem(ports: AutoApplyFillPorts, rule: Rule, vacancy: AutoApplyVacancy, letterText: string, now: Date): boolean {
  const applicationId = ports.saveCard(rule.candidateId, vacancy);
  if (!applicationId) return false;
  const { clusterId, title, company, targetUrl, requirements, fit } = vacancy;
  ports.repository.addQueueItem(
    rule.candidateId,
    {
      clusterId, applicationId, platform: 'hh', title, role: title, company, targetUrl, requirements,
      letterText, materials: [], ruleKey: rule.key, ...(fit === null ? {} : { fit }),
    },
    'today',
    rule.automatic,
    now.toISOString(),
  );
  return true;
}
