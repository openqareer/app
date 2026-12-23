import type { AutoApplyClaim, AutoApplyResult, AutoApplyTask } from '../../shared/autoApply';
import type { ApplicationStage } from '../../shared/applicationStage';
import {
  hhVacancyIdFromUrl,
  type HhApplyOutcome,
  type HhResumeSnapshot,
} from '../../shared/hhCandidateSession';
import {
  autoApplyMinimumFit,
  autoApplyRuleKey,
  autoAttemptId,
  contactedCompanyKeys,
  mayHaveSent,
  settledOutcome,
  type SettledOutcome,
} from '../domain/autoApply';
import { companyStopKey } from '../domain/candidateAutomation';
import { HH_COOLDOWN_MS, hhApplyGate, type HhApplyGateResult } from '../domain/hhApplyGate';
import {
  CandidateAutomationDispatch,
  type AutoApplyDevice,
  type AutoApplyNext,
} from './candidateAutomationDispatch';
import type { SqliteCandidateActionRepository, StoredActionReceipt } from './sqliteCandidateActionRepository';
import type {
  CandidateAutomationQueueItem,
  CandidateAutomationSettings,
  SqliteCandidateAutomationRepository,
} from './sqliteCandidateAutomationRepository';
import type { SqliteHhSessionRepository } from './sqliteHhSessionRepository';

/** Приложение молчит дольше — его закрыли посреди отклика: исход неизвестен, сам он не повторяется. */
export const AUTO_APPLY_STALE_MS = 15 * 60_000;
export const AUTO_APPLY_ABANDONED = 'no_confirmation';
const COOLDOWN_JOURNAL_DAYS = 14;
const COOLDOWN_JOURNAL_LIMIT = 5_000;

export interface AutoApplyCard {
  readonly id: string;
  readonly stage: ApplicationStage;
  readonly appliedAt?: string | null;
  readonly vacancy?: { readonly company?: string } | null;
}

/** Тариф прочитан до выдачи: списание и проверка остатка — без ожиданий. */
export interface AutoApplyPlan {
  readonly allowed: boolean;
  /** Списывает автоотклик с лимита тарифа; `false` — лимит месяца исчерпан. */
  readonly spend: (unitKey: string) => boolean;
}

export interface AutoApplyPorts {
  readonly repository: SqliteCandidateAutomationRepository;
  readonly actions: SqliteCandidateActionRepository;
  readonly hh: SqliteHhSessionRepository;
  readonly plan: (candidateId: string) => Promise<AutoApplyPlan>;
  readonly refund: (candidateId: string, unitKey: string) => void;
  readonly hasMandate: (candidateId: string) => boolean;
  /** Вход в hh.ru в приложении заведомо истёк: отклик упёрся бы в страницу входа. */
  readonly isSignedOut?: (candidateId: string) => boolean;
  readonly applications: (candidateId: string) => readonly AutoApplyCard[];
  readonly alreadySent: (candidateId: string, item: CandidateAutomationQueueItem) => boolean;
  /** Вакансия открыта и по этому адресу hh.ru по-прежнему она. */
  readonly isOpenVacancy: (item: CandidateAutomationQueueItem) => boolean;
  readonly resumeFor: (snapshot: HhResumeSnapshot, vacancyId: string) => HhResumeSnapshot;
  /** Площадка держит отклик: карточка переходит в «Отправлен». */
  readonly markApplied: (candidateId: string, applicationId: string, now: Date) => void;
  readonly random?: () => number;
}

const plainTitle = (title: string): string => title.replace(/\s+/gu, ' ').trim();

/** Заголовок резюме, если в списке кандидата он один: по нему форма hh.ru узнаёт резюме. */
function uniqueTitle(snapshot: HhResumeSnapshot, resumeId: string): string | undefined {
  const title = plainTitle(snapshot.resumes.find((resume) => resume.id === resumeId)?.title ?? '');
  const same = snapshot.resumes.filter((resume) => plainTitle(resume.title) === title);
  return title && same.length === 1 && !/\p{Cc}/u.test(title) ? title : undefined;
}

/** B922: одна выдача задания приложению кандидата; тариф уже прочитан. */
class HhAutoApplyDevice implements AutoApplyDevice {
  constructor(
    private readonly ports: AutoApplyPorts,
    private readonly plan: AutoApplyPlan,
  ) {}

  openReceipt(candidateId: string): StoredActionReceipt | null {
    const receipt = this.ports.actions.openReceipt(candidateId);
    return receipt && this.ports.repository.getQueueItem(candidateId, receipt.id) ? receipt : null;
  }

  closeStale(candidateId: string, receipt: StoredActionReceipt, now: Date): StoredActionReceipt | null {
    if (now.getTime() - Date.parse(receipt.executedAt) < AUTO_APPLY_STALE_MS) return null;
    return closeReceipt(this.ports, candidateId, receipt, { kind: 'attempted', code: AUTO_APPLY_ABANDONED }, now);
  }

  next(candidateId: string, now: Date): AutoApplyNext {
    const refusal = this.refusal(candidateId);
    if (refusal) return { kind: 'hold', code: refusal };
    const settings = this.ports.repository.getSettings(candidateId);
    const contacted = this.contacted(candidateId, now);
    for (const item of this.ports.repository.listApprovedQueue(candidateId)) {
      if (!this.isCurrent(candidateId, settings, item)) continue;
      if (this.ports.alreadySent(candidateId, item) || !this.ports.isOpenVacancy(item)) {
        this.drop(candidateId, item, now);
        continue;
      }
      if (this.maySentBefore(candidateId, item)) {
        this.drop(candidateId, item, now);
        continue;
      }
      if (contacted.has(companyStopKey(item.payload.company) ?? '')) continue;
      const gate = this.gate(candidateId, item, now);
      if (gate.ok) return { kind: 'item', item };
      if (gate.refusal === 'hh_already_applied') this.drop(candidateId, item, now);
      if (gate.refusal === 'hh_cooldown') return hold(gate.refusal, now, HH_COOLDOWN_MS);
      if (gate.refusal === 'hh_daily_limit_reached') return hold(gate.refusal, now, HH_COOLDOWN_MS);
    }
    return { kind: 'empty' };
  }

  open(candidateId: string, item: CandidateAutomationQueueItem, now: Date): string | null {
    const target = this.target(candidateId, item);
    if (!target) return 'hh_resumes_not_read';
    if (!this.plan.spend(item.id)) return 'quota_exhausted';
    try {
      this.record(candidateId, item, target, now);
    } catch (error) {
      // Задание не выдано: ни квитанции, ни попытки, ни списания от него не остаётся.
      this.ports.actions.discardPendingReceipt(candidateId, item.id);
      this.ports.hh.discardAttempt(candidateId, autoAttemptId(item.id));
      this.ports.refund(candidateId, item.id);
      throw error;
    }
    return null;
  }

  private record(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    target: { readonly vacancyId: string; readonly resumeId: string },
    now: Date,
  ): void {
    const { actions, hh } = this.ports;
    const at = now.toISOString();
    actions.discardEmptyBatch(candidateId, item.id);
    actions.createBatch(item.id, candidateId, item.payload.approvedAt ?? at);
    actions.createPendingReceipts(
      item.id,
      candidateId,
      [{ id: item.id, platform: 'hh', actionKind: 'hh_apply', applicationId: item.applicationId }],
      at,
    );
    hh.startAttempt(candidateId, {
      id: autoAttemptId(item.id),
      vacancyId: target.vacancyId,
      resumeId: target.resumeId,
      ...(item.applicationId ? { cardId: item.applicationId } : {}),
      now,
    });
  }

  /** Номер вакансии и резюме hh.ru, с которым уйдёт отклик. */
  target(candidateId: string, item: CandidateAutomationQueueItem) {
    const vacancyId = hhVacancyIdFromUrl(item.payload.targetUrl);
    const stored = this.ports.hh.getSnapshot(candidateId);
    if (!vacancyId || !stored) return null;
    const snapshot = this.ports.resumeFor(stored, item.payload.clusterId);
    const resumeId = snapshot.selected?.id;
    return resumeId ? { vacancyId, resumeId, resumeTitle: uniqueTitle(snapshot, resumeId) } : null;
  }

  private refusal(candidateId: string): string | null {
    if (!this.plan.allowed) return 'max_plan_required';
    if (!this.ports.hasMandate(candidateId)) return 'apply_mandate_required';
    if (this.ports.actions.isKillSwitchActive('hh', candidateId)) return 'automation_paused';
    if (this.ports.isSignedOut?.(candidateId)) return 'not_signed_in';
    return this.ports.hh.getSnapshot(candidateId)?.resumes.length ? null : 'hh_resumes_not_read';
  }

  private contacted(candidateId: string, now: Date): ReadonlySet<string> {
    const journal = this.ports.repository.schedulerRepository.listJournal(candidateId, {
      periodDays: COOLDOWN_JOURNAL_DAYS,
      limit: COOLDOWN_JOURNAL_LIMIT,
      now: now.toISOString(),
    });
    return contactedCompanyKeys(this.ports.applications(candidateId), journal, now);
  }

  /** Одобренное самим кандидатом уходит как есть; одобренное правилом — только по нынешнему правилу. */
  private isCurrent(
    candidateId: string,
    { mode, rules }: CandidateAutomationSettings,
    { payload }: CandidateAutomationQueueItem,
  ): boolean {
    if (payload.platform !== 'hh' || !rules.platforms.includes('hh')) return false;
    const company = companyStopKey(payload.company);
    if (company && this.ports.repository.listStopCompanyKeys(candidateId).has(company)) return false;
    if (payload.approvalType === 'candidate') return true;
    if ((payload.fit ?? 0) < autoApplyMinimumFit(rules.minimumMatchPercent)) return false;
    return mode === 'automatic' && payload.ruleKey === autoApplyRuleKey(rules.roles);
  }

  /** Отклик на эту вакансию уже уходил или мог уйти, хоть и рукой: сам он не повторяется. */
  private maySentBefore(candidateId: string, item: CandidateAutomationQueueItem): boolean {
    const vacancyId = hhVacancyIdFromUrl(item.payload.targetUrl);
    if (this.ports.actions.getReceipt(candidateId, item.id)) return true;
    return vacancyId !== null && this.ports.hh.attemptsFor(candidateId, vacancyId).some(mayHaveSent);
  }

  private gate(candidateId: string, item: CandidateAutomationQueueItem, now: Date): HhApplyGateResult {
    const target = this.target(candidateId, item);
    if (!target) return { ok: false, refusal: 'hh_resume_not_in_session' };
    return hhApplyGate({
      snapshot: this.ports.hh.getSnapshot(candidateId),
      resumeId: target.resumeId,
      recent: this.ports.hh.recentAttempts(candidateId, now),
      forVacancy: this.ports.hh.attemptsFor(candidateId, target.vacancyId),
      now,
      automatic: true,
    });
  }

  private drop(candidateId: string, item: CandidateAutomationQueueItem, now: Date): void {
    this.ports.repository.transitionQueueItem(candidateId, item.id, 'remove', now.toISOString());
  }
}

function hold(code: string, now: Date, forMs: number): AutoApplyNext {
  return { kind: 'hold', code, until: new Date(now.getTime() + forMs) };
}

/** Квитанция, попытка hh.ru и лимит тарифа закрываются вместе. */
function closeReceipt(
  ports: AutoApplyPorts,
  candidateId: string,
  receipt: StoredActionReceipt,
  settled: Extract<SettledOutcome, { kind: 'delivered' | 'failed' | 'attempted' }>,
  now: Date,
  outcome: HhApplyOutcome = 'failed',
): StoredActionReceipt {
  const failureCode = settled.kind === 'delivered' ? null : settled.code;
  const closed = ports.actions.updateReceiptStatus({
    id: receipt.id,
    batchId: receipt.batchId,
    candidateId,
    status: settled.kind,
    failureCode,
    executedAt: now.toISOString(),
  });
  ports.actions.updateBatchStatus(receipt.batchId, settled.kind === 'delivered' ? 'completed' : 'partial_failure');
  ports.hh.finishAttempt(candidateId, autoAttemptId(receipt.id), { outcome, failureCode, now });
  if (settled.kind === 'failed') ports.refund(candidateId, receipt.id);
  return closed;
}

export interface AutoApplyService {
  claim(candidateId: string, now?: Date): Promise<AutoApplyClaim>;
  /** `false` — задание закрыто или чужое. */
  settle(candidateId: string, taskId: string, result: AutoApplyResult, now?: Date): boolean;
  /** Закрывает задание, исход которого уже не придёт. */
  closeAbandoned(candidateId: string, now?: Date): void;
}

function taskOf(device: HhAutoApplyDevice, item: CandidateAutomationQueueItem): AutoApplyTask | null {
  const target = device.target(item.candidateId, item);
  if (!target) return null;
  const { resumeTitle, ...ids } = target;
  return {
    taskId: item.id,
    platform: 'hh',
    ...ids,
    ...(resumeTitle ? { resumeTitle } : {}),
    letter: item.payload.letterText,
  };
}

/** Чем пауза на несколько дней помечает свой выключатель. */
const PAUSE_REASON = 'manual_pause';

/**
 * Пауза на несколько дней ставит и выключатель кандидата; срок вышел — он снимается вместе с ней.
 * Экстренную остановку и выключатель, который кандидат нажал сам, снимает только кандидат.
 */
function liftEndedPause({ repository, actions }: AutoApplyPorts, candidateId: string, now: Date): void {
  const { pausedUntil } = repository.getSettings(candidateId);
  if (!pausedUntil || Date.parse(pausedUntil) > now.getTime()) return;
  if (repository.schedulerRepository.getRuntime(candidateId).emergencyPaused) return;
  repository.setPause(candidateId, null, now.toISOString());
  const scope = `candidate:${candidateId}`;
  const current = actions.getKillSwitch(scope);
  if (current?.active && current.reason === PAUSE_REASON) actions.setKillSwitch(scope, false, PAUSE_REASON);
}

const NO_PLAN: AutoApplyPlan = { allowed: false, spend: () => false };

/** B922: «взять отклик» и «вот исход» — два запроса приложения; все проверки стоят здесь, на сервере. */
export function createAutoApplyService(ports: AutoApplyPorts): AutoApplyService {
  const dispatchWith = (device: HhAutoApplyDevice, plan: AutoApplyPlan) =>
    new CandidateAutomationDispatch({
      repository: ports.repository,
      device,
      alreadySent: ports.alreadySent,
      automaticAllowed: () => plan.allowed,
      ...(ports.random ? { random: ports.random } : {}),
    });
  const closing = () => dispatchWith(new HhAutoApplyDevice(ports, NO_PLAN), NO_PLAN);

  return {
    async claim(candidateId, now = new Date()) {
      liftEndedPause(ports, candidateId, now);
      const plan = await ports.plan(candidateId);
      const device = new HhAutoApplyDevice(ports, plan);
      const result = await dispatchWith(device, plan).runCandidate(candidateId, now);
      const item =
        result.status === 'claimed' && result.queueItemId
          ? ports.repository.getQueueItem(candidateId, result.queueItemId)
          : null;
      return { task: item ? taskOf(device, item) : null, nextCheckAt: result.nextSendAt ?? null };
    },
    settle(candidateId, taskId, { outcome, failureCode }, now = new Date()) {
      const receipt = ports.actions.getReceipt(candidateId, taskId);
      const item = ports.repository.getQueueItem(candidateId, taskId);
      if (!item || !receipt) return false;
      const settled = settledOutcome(outcome, failureCode ?? null);
      if (settled.kind === 'delivered' && receipt.status === 'attempted') {
        return confirmLate(ports, closing(), item, outcome, now);
      }
      if (receipt.status !== 'pending') return false;
      if (settled.kind === 'released' || settled.kind === 'dropped') {
        return giveBack(ports, closing(), item, settled, now);
      }
      const closed = closeReceipt(ports, candidateId, receipt, settled, now, outcome);
      closing().settle(candidateId, closed, now);
      if (settled.kind === 'delivered' && item.applicationId) {
        ports.markApplied(candidateId, item.applicationId, now);
      }
      return true;
    },
    closeAbandoned(candidateId, now = new Date()) {
      closing().closeAbandoned(candidateId, now);
    },
  };
}

/**
 * Mac спал дольше срока, и задание закрыто как неизвестное, а приложение видело подтверждение
 * площадки: запись исправляется на «отправлен». Новых откликов это не разрешает.
 */
function confirmLate(
  ports: AutoApplyPorts,
  dispatch: CandidateAutomationDispatch,
  item: CandidateAutomationQueueItem,
  outcome: HhApplyOutcome,
  now: Date,
): boolean {
  const { candidateId } = item;
  const receipt = ports.actions.confirmAttemptedReceipt(candidateId, item.id, AUTO_APPLY_ABANDONED, now.toISOString());
  if (!receipt) return false;
  ports.actions.updateBatchStatus(receipt.batchId, 'completed');
  ports.hh.confirmAttempt(candidateId, autoAttemptId(item.id), { outcome, failureCode: AUTO_APPLY_ABANDONED, now });
  dispatch.settleLate(candidateId, item, receipt.id, AUTO_APPLY_ABANDONED, now);
  if (item.applicationId) ports.markApplied(candidateId, item.applicationId, now);
  return true;
}

/** Отклик не отправлен, и это не сбой: окно было занято, вакансия закрылась или отклик там уже есть. */
function giveBack(
  ports: AutoApplyPorts,
  dispatch: CandidateAutomationDispatch,
  item: CandidateAutomationQueueItem,
  settled: Extract<SettledOutcome, { kind: 'released' | 'dropped' }>,
  now: Date,
): boolean {
  const { candidateId } = item;
  if (!ports.actions.discardPendingReceipt(candidateId, item.id)) return false;
  ports.refund(candidateId, item.id);
  if (settled.kind === 'released') {
    ports.hh.discardAttempt(candidateId, autoAttemptId(item.id));
  } else {
    ports.hh.finishAttempt(candidateId, autoAttemptId(item.id), { outcome: 'failed', failureCode: settled.code, now });
    if (item.status === 'approved' || item.status === 'pending_approval') {
      ports.repository.transitionQueueItem(candidateId, item.id, 'remove', now.toISOString());
    }
    if (settled.code === 'already_applied' && item.applicationId) {
      ports.markApplied(candidateId, item.applicationId, now);
    }
  }
  dispatch.postpone(candidateId, item, now);
  return true;
}
