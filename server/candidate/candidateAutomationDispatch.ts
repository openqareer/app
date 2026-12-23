import { randomUUID } from 'node:crypto';
import {
  CandidateActionLimitError,
  CandidateConsentRequiredError,
  CandidateRunnerNotConnectedError,
} from './candidateActionExecutor';
import type { CandidateActionExecutor, ExecuteBatchInput } from './candidateActionExecutor';
import {
  dailyCandidateAutomationLimit,
  isCandidateAutomationWindowOpen,
  nextCandidateAutomationSendAt,
  type CandidateAutomationPlatform,
  type CandidateAutomationSchedule,
} from './candidateAutomationScheduler';
import { AUTO_APPLY_DAY_LIMIT_MAX } from '../../shared/autoApply';
import type { CandidateActionKind } from '../../shared/candidateActionPolicy';
import { CANDIDATE_AUTOMATION_PLATFORMS, companyStopKey } from '../domain/candidateAutomation';
import { formatLocalDate, getCandidateActionResetAt } from '../../shared/candidateActionPolicy';
import type {
  CandidateAutomationMode,
  CandidateAutomationQueueItem,
  SqliteCandidateAutomationRepository,
} from './sqliteCandidateAutomationRepository';
import type { StoredActionReceipt } from './sqliteCandidateActionRepository';

const ACTION_KINDS: Readonly<Record<CandidateAutomationPlatform, CandidateActionKind>> = {
  hh: 'hh_apply',
  linkedin: 'linkedin_easy_apply',
  site: 'site_apply',
};

export type CandidateAutomationDispatchStatus =
  | 'waiting'
  | 'delivered'
  | 'error'
  | 'paused'
  | 'daily_limit_reached'
  | 'linkedin_not_connected'
  | 'prepared'
  | 'idle'
  | 'leased'
  /** B922: отклик выдан приложению; квитанция открыта до его исхода. */
  | 'claimed'
  /** B922: прежнее задание ещё не закрыто. */
  | 'running';

export interface CandidateAutomationDispatchResult {
  readonly candidateId: string;
  readonly status: CandidateAutomationDispatchStatus;
  readonly queueItemId?: string;
  readonly receiptId?: string;
  readonly nextSendAt?: string | null;
  readonly failureCode?: string | null;
}

/** B801: отклик на эту вакансию уже отправлен, в том числе с карточки-дубля. */
type AlreadySent = (candidateId: string, item: CandidateAutomationQueueItem) => boolean;

export type AutoApplyNext =
  | { readonly kind: 'item'; readonly item: CandidateAutomationQueueItem }
  | { readonly kind: 'empty' }
  /** Отправлять нельзя, пока кандидат не сделает шаг или не наступит `until`. */
  | { readonly kind: 'hold'; readonly code: string; readonly until?: Date };

/**
 * B922: отправляет не сервер, а приложение кандидата. Выдача и исход — разные запросы, поэтому
 * квитанция открывается до отправки; пока она открыта, второе задание не выдаётся. Всё синхронно:
 * между проверкой и открытием квитанции другой запрос не вклинится.
 */
export interface AutoApplyDevice {
  openReceipt(candidateId: string): StoredActionReceipt | null;
  /** Приложение закрыли посреди отклика: исход неизвестен, `null` — ещё ждём. */
  closeStale(candidateId: string, receipt: StoredActionReceipt, now: Date): StoredActionReceipt | null;
  /** `isOpen` — окно отправки и лимит дня площадки позволяют отправить сейчас. */
  next(
    candidateId: string,
    now: Date,
    isOpen: (platform: CandidateAutomationPlatform) => boolean,
  ): AutoApplyNext;
  /** Выданный отклик по-прежнему нужен кандидату и разрешён. */
  isStillWanted(candidateId: string, item: CandidateAutomationQueueItem, now: Date): boolean;
  /** Код отказа; `null` — квитанция открыта. */
  open(candidateId: string, item: CandidateAutomationQueueItem, now: Date): string | null;
}

type DispatchExecutor = Pick<CandidateActionExecutor, 'executeBatch'> &
  Partial<Pick<CandidateActionExecutor, 'findStoredReceipt'>>;

export class CandidateAutomationDispatch {
  private readonly repository: SqliteCandidateAutomationRepository;
  private readonly executor?: DispatchExecutor;
  private readonly device?: AutoApplyDevice;
  private readonly random: () => number;
  private readonly alreadySent: AlreadySent;
  private readonly automaticAllowed: (candidateId: string, now: Date) => boolean | Promise<boolean>;

  constructor(options: {
    readonly repository: SqliteCandidateAutomationRepository;
    readonly executor?: DispatchExecutor;
    readonly device?: AutoApplyDevice;
    readonly random?: () => number;
    readonly alreadySent: AlreadySent;
    /** Автоотправка только на Max: пока тариф не Max, элементы с автоодобрением не уходят. */
    readonly automaticAllowed?: (candidateId: string, now: Date) => boolean | Promise<boolean>;
  }) {
    this.repository = options.repository;
    this.executor = options.executor;
    this.device = options.device;
    this.random = options.random ?? Math.random;
    this.alreadySent = options.alreadySent;
    this.automaticAllowed = options.automaticAllowed ?? (() => true);
  }

  async runDue(
    now = new Date(),
    limit = 50,
  ): Promise<readonly CandidateAutomationDispatchResult[]> {
    const ids = this.repository.schedulerRepository.listDueCandidateIds(now.toISOString(), limit);
    const results: CandidateAutomationDispatchResult[] = [];
    for (const candidateId of ids) results.push(await this.runCandidate(candidateId, now));
    return results;
  }

  async runCandidate(
    candidateId: string,
    now = new Date(),
  ): Promise<CandidateAutomationDispatchResult> {
    const token = randomUUID();
    const nowIso = now.toISOString();
    if (
      !this.repository.schedulerRepository.claimCandidate(candidateId, token, nowIso, leaseEnd(now))
    ) {
      return { candidateId, status: 'leased' };
    }
    try {
      return await this.runClaimedCandidate(candidateId, now);
    } finally {
      this.repository.schedulerRepository.releaseCandidate(candidateId, token, nowIso);
    }
  }

  /** B922: исход отклика, который отправило приложение. `null` — такой записи в очереди нет. */
  settle(
    candidateId: string,
    receipt: StoredActionReceipt,
    now: Date,
  ): CandidateAutomationDispatchResult | null {
    const item = this.repository.getQueueItem(candidateId, receipt.id);
    if (!item) return null;
    const schedule = this.repository.schedulerRepository.getSchedule(candidateId);
    return this.handleReceipt(candidateId, item, receipt, now, schedule, formatLocalDate(now, schedule.timezone));
  }

  /** B922: неизвестный исход узнан; `failureCode` — отклика нет. Попытка уже в журнале дня. */
  settleLate(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    receiptId: string,
    now: Date,
    failureCode: string | null = null,
  ): void {
    const schedule = this.repository.schedulerRepository.getSchedule(candidateId);
    this.repository.completeScheduledQueueItem({
      candidateId,
      queueItemId: item.id,
      action: failureCode ? 'failed' : 'sent',
      localDate: formatLocalDate(now, schedule.timezone),
      occurredAt: now.toISOString(),
      receiptId,
      failureCode,
      receiptStatus: failureCode ? 'failed' : 'delivered',
      attempted: false,
    });
  }

  /** B922: ничего не отправлено и не сломано — следующий отклик после обычной паузы. */
  postpone(candidateId: string, item: CandidateAutomationQueueItem, now: Date): CandidateAutomationDispatchResult {
    const schedule = this.repository.schedulerRepository.getSchedule(candidateId);
    return this.wait(
      candidateId,
      this.nextSendAt(candidateId, now, item.payload.platform, schedule),
      item.id,
      now,
    );
  }

  /** Незакрытое задание приложения: ждём его исход или закрываем просроченное как неизвестное. */
  private finishOpen(candidateId: string, now: Date): CandidateAutomationDispatchResult | null {
    const open = this.device?.openReceipt(candidateId);
    if (!open) return null;
    const closed = this.device?.closeStale(candidateId, open, now);
    if (closed) return this.settle(candidateId, closed, now);
    return { candidateId, status: 'running', queueItemId: open.id, receiptId: open.id };
  }

  /** Закрывает только просроченное задание; нового не выдаёт. */
  closeAbandoned(candidateId: string, now: Date): void {
    this.finishOpen(candidateId, now);
  }

  /** «Отправлять сразу» работает только с отдельным согласием и только через приложение. */
  private mayRunMode(candidateId: string, mode: CandidateAutomationMode): boolean {
    if (mode === 'approval_required') return true;
    return (
      this.device !== undefined &&
      mode === 'automatic' &&
      this.repository.hasActiveConsent(candidateId, 'automatic_submission')
    );
  }

  private async runClaimedCandidate(
    candidateId: string,
    now: Date,
  ): Promise<CandidateAutomationDispatchResult> {
    const running = this.finishOpen(candidateId, now);
    if (running) return running;
    const settings = this.repository.getSettings(candidateId);
    const runtime = this.repository.schedulerRepository.getRuntime(candidateId);
    const schedule = this.repository.schedulerRepository.getSchedule(candidateId);
    if (!settings.enabled || !this.mayRunMode(candidateId, settings.mode))
      return this.prepared(candidateId, now);
    if (isPaused(settings.pausedUntil, now) || runtime.emergencyPaused)
      return this.pauseResult(candidateId, runtime.pauseUntil);
    if (!hasAutomationConsent(this.repository, candidateId))
      return this.requireConsent(candidateId, now);
    if (runtime.consecutiveErrors >= schedule.stopAfterErrors)
      return this.blockAfterErrors(candidateId, runtime);
    return this.processNextApproved(candidateId, now, schedule);
  }

  private async processNextApproved(
    candidateId: string,
    now: Date,
    schedule: CandidateAutomationSchedule,
  ): Promise<CandidateAutomationDispatchResult> {
    const next = this.nextItem(candidateId, now, schedule);
    if (next.kind === 'hold') return this.hold(candidateId, next.code, next.until, now);
    if (next.kind === 'empty') return { candidateId, status: 'idle' };
    const { item } = next;
    if (!(await this.mayRunAutomatically(candidateId, item, now))) return this.prepared(candidateId, now, item.id);
    if (!matchesCurrentRules(this.repository, candidateId, item))
      return this.prepared(candidateId, now, item.id);
    const runtime = this.repository.schedulerRepository.getRuntime(candidateId);
    const dueAt = runtime.nextSendAt
      ? new Date(runtime.nextSendAt)
      : this.nextSendAt(candidateId, new Date(item.updatedAt), item.payload.platform, schedule);
    if (dueAt.getTime() > now.getTime()) return this.wait(candidateId, dueAt, item.id, now);
    if (!isCandidateAutomationWindowOpen(now, item.payload.platform, schedule)) {
      return this.wait(
        candidateId,
        this.nextSendAt(candidateId, now, item.payload.platform, schedule),
        item.id,
        now,
      );
    }
    return this.sendApprovedItem(candidateId, item, now, schedule);
  }

  private nextItem(candidateId: string, now: Date, schedule: CandidateAutomationSchedule): AutoApplyNext {
    if (this.device) {
      return this.device.next(
        candidateId,
        now,
        (platform) =>
          isCandidateAutomationWindowOpen(now, platform, schedule) &&
          !this.isDayFull(candidateId, now, platform, schedule),
      );
    }
    const item = this.repository.getNextApprovedQueueItem(candidateId);
    return item ? { kind: 'item', item } : { kind: 'empty' };
  }

  private hold(
    candidateId: string,
    code: string,
    until: Date | undefined,
    now: Date,
  ): CandidateAutomationDispatchResult {
    // Пауза между откликами остаётся: шаг кандидата не разрешает отправить раньше срока.
    const scheduled = this.repository.schedulerRepository.getRuntime(candidateId).nextSendAt;
    const nextSendAt = [scheduled, until?.toISOString()].flatMap((at) => at ?? []).sort().at(-1) ?? null;
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      { status: 'paused', nextSendAt, lastFailureCode: code },
      now.toISOString(),
    );
    return { candidateId, status: 'paused', nextSendAt: until?.toISOString() ?? null, failureCode: code };
  }

  /** Последняя проверка и открытие квитанции — подряд, без ожиданий. */
  private claimForDevice(
    device: AutoApplyDevice,
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
  ): CandidateAutomationDispatchResult {
    if (!this.isStillSendable(candidateId, item.id, now)) return { candidateId, status: 'idle' };
    const refusal = device.open(candidateId, item, now);
    if (refusal) return this.hold(candidateId, refusal, undefined, now);
    // Прежнее препятствие снято: строка о нём на экране больше не нужна.
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      { status: 'waiting', lastFailureCode: null },
      now.toISOString(),
    );
    return { candidateId, status: 'claimed', queueItemId: item.id, receiptId: item.id };
  }

  /** Лимит площадки на день или, у приложения, общий потолок дня на все площадки. */
  private isDayFull(
    candidateId: string,
    now: Date,
    platform: CandidateAutomationPlatform,
    schedule: CandidateAutomationSchedule,
  ): boolean {
    const localDate = formatLocalDate(now, schedule.timezone);
    const { schedulerRepository } = this.repository;
    const used = schedulerRepository.countDailyAttempts(candidateId, localDate, platform);
    if (used >= dailyCandidateAutomationLimit(candidateId, localDate, platform, schedule)) return true;
    return (
      this.device !== undefined &&
      CANDIDATE_AUTOMATION_PLATFORMS.reduce(
        (total, one) => total + schedulerRepository.countDailyAttempts(candidateId, localDate, one),
        0,
      ) >= AUTO_APPLY_DAY_LIMIT_MAX
    );
  }

  /** Лимит одной площадки вышел, а другой нет: отклики второй, даже новые, уходят сегодня. */
  private hasRoomElsewhere(candidateId: string, now: Date, schedule: CandidateAutomationSchedule): boolean {
    return (
      this.device !== undefined &&
      this.repository
        .getSettings(candidateId)
        .rules.platforms.some((platform) => !this.isDayFull(candidateId, now, platform, schedule))
    );
  }

  /**
   * Когда отправлять следующий. У приложения очередь одна на площадки: берётся та, чьё окно
   * откроется раньше, иначе закрытый LinkedIn держал бы отклики hh.ru. Площадки, у которых лимит
   * дня вышел, ждут завтра и срока не сдвигают.
   */
  private nextSendAt(
    candidateId: string,
    from: Date,
    platform: CandidateAutomationPlatform,
    schedule: CandidateAutomationSchedule,
  ): Date {
    const pause = this.random();
    const chosen = this.device ? this.repository.getSettings(candidateId).rules.platforms : [];
    const open = [...new Set([platform, ...chosen])].filter(
      (one) => !this.device || !this.isDayFull(candidateId, from, one, schedule),
    );
    const times = (open.length > 0 ? open : [platform]).map((one) =>
      nextCandidateAutomationSendAt(from, one, schedule, () => pause).getTime(),
    );
    return new Date(Math.min(...times));
  }

  private async sendApprovedItem(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
    schedule: CandidateAutomationSchedule,
  ): Promise<CandidateAutomationDispatchResult> {
    const localDate = formatLocalDate(now, schedule.timezone);
    const { platform } = item.payload;
    if (this.isDayFull(candidateId, now, platform, schedule)) {
      return this.hasRoomElsewhere(candidateId, now, schedule)
        ? this.wait(candidateId, this.nextSendAt(candidateId, now, platform, schedule), item.id, now)
        : this.pauseAtDailyLimit(candidateId, now, schedule, platform, item.id);
    }
    if (this.device) return this.claimForDevice(this.device, candidateId, item, now);
    if (!this.executor) return this.prepared(candidateId, now, item.id);
    const existing = this.executor.findStoredReceipt?.(candidateId, item.id);
    if (existing) return this.handleReceipt(candidateId, item, existing, now, schedule, localDate);
    if (this.alreadySent(candidateId, item)) return this.dropSent(candidateId, item, now);
    return this.executeItem(candidateId, item, now, schedule, localDate);
  }

  /** Повторно не отправляется: выходит из очереди, следующий такт берёт следующий отклик. */
  private dropSent(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
  ): CandidateAutomationDispatchResult {
    this.repository.transitionQueueItem(candidateId, item.id, 'remove', now.toISOString());
    return { candidateId, status: 'idle', queueItemId: item.id, failureCode: 'already_applied' };
  }

  private async executeItem(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
    schedule: CandidateAutomationSchedule,
    localDate: string,
  ): Promise<CandidateAutomationDispatchResult> {
    try {
      const result = await this.executor!.executeBatch({
        candidateId,
        batchId: item.id,
        confirmedByCandidate: true,
        actions: [actionFromQueueItem(item)],
        nowIso: now.toISOString(),
        clientTimezone: schedule.timezone,
        beforeExecute: () => this.canExecuteApprovedItem(candidateId, item.id, now),
      });
      const receipt = result.receipts[0];
      if (!receipt)
        return this.recordUnreceiptedFailure(
          candidateId,
          item,
          now,
          localDate,
          'executor_no_receipt',
        );
      return this.handleReceipt(candidateId, item, receipt, now, schedule, localDate);
    } catch (error: unknown) {
      return this.handleExecutorError(candidateId, item, error, now, schedule, localDate);
    }
  }

  private handleExecutorError(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    error: unknown,
    now: Date,
    schedule: CandidateAutomationSchedule,
    localDate: string,
  ): CandidateAutomationDispatchResult {
    if (error instanceof CandidateActionLimitError) {
      return error.reason === 'daily_limit_reached'
        ? this.pauseAtDailyLimit(candidateId, now, schedule, item.payload.platform, item.id)
        : this.wait(
            candidateId,
            nextCandidateAutomationSendAt(now, item.payload.platform, schedule, this.random),
            item.id,
            now,
          );
    }
    if (error instanceof CandidateConsentRequiredError) {
      if (this.alreadySent(candidateId, item)) return this.dropSent(candidateId, item, now);
      return this.handleConsentGuardFailure(candidateId, item.id, now);
    }
    if (error instanceof CandidateRunnerNotConnectedError) {
      return this.recordUnconnected(
        candidateId,
        item,
        now,
        localDate,
        item.payload.platform === 'linkedin',
      );
    }
    const existing = this.executor?.findStoredReceipt?.(candidateId, item.id);
    if (existing) return this.handleReceipt(candidateId, item, existing, now, schedule, localDate);
    return this.recordUnreceiptedFailure(candidateId, item, now, localDate, safeFailureCode(error));
  }

  private handleReceipt(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    receipt: StoredActionReceipt,
    now: Date,
    schedule: CandidateAutomationSchedule,
    localDate: string,
  ): CandidateAutomationDispatchResult {
    const action =
      receipt.status === 'delivered'
        ? 'sent'
        : receipt.status === 'attempted' || receipt.status === 'pending'
          ? 'attempted'
          : 'failed';
    this.repository.completeScheduledQueueItem({
      candidateId,
      queueItemId: item.id,
      action,
      localDate,
      occurredAt: now.toISOString(),
      receiptId: receipt.id,
      failureCode: receipt.failureCode ?? pendingFailureCode(receipt),
      receiptStatus: receipt.status,
      attempted: !this.isUnsent(receipt),
    });
    if (action === 'sent') return this.recordDelivery(candidateId, item, now, schedule, receipt.id);
    // Свою площадку остановила выдача, отклики других площадок идут дальше.
    return this.device
      ? this.postpone(candidateId, item, now)
      : this.recordFailure(
          candidateId,
          item,
          now,
          schedule,
          receipt.id,
          receipt.failureCode ?? 'provider_error',
        );
  }

  /** Приложение точно ничего не отправило: лимит дня цел, и компания для других откликов открыта. */
  private isUnsent({ status }: StoredActionReceipt): boolean {
    return this.device !== undefined && status === 'failed';
  }

  /** Автоотправка только на Max; тариф читается из хранилища денег (асинхронно). */
  private async mayRunAutomatically(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
  ): Promise<boolean> {
    return item.payload.approvalType !== 'automatic_consent' || this.automaticAllowed(candidateId, now);
  }

  /** Крюк перед отправкой: тариф читается заново после подготовки пачки, остальное — синхронно сразу за ним. */
  private async canExecuteApprovedItem(candidateId: string, queueItemId: string, now: Date): Promise<boolean> {
    const queued = this.repository.getQueueItem(candidateId, queueItemId);
    if (queued && !(await this.mayRunAutomatically(candidateId, queued, now))) return false;
    return this.isStillSendable(candidateId, queueItemId, now);
  }

  /** B922: последняя проверка перед отправкой — приложение спрашивает её, когда форма уже заполнена. */
  maySendClaimed(candidateId: string, item: CandidateAutomationQueueItem, now: Date): boolean {
    return this.device?.isStillWanted(candidateId, item, now) === true && this.isStillSendable(candidateId, item.id, now);
  }

  private isStillSendable(candidateId: string, queueItemId: string, now: Date): boolean {
    const settings = this.repository.getSettings(candidateId);
    const runtime = this.repository.schedulerRepository.getRuntime(candidateId);
    const item = this.repository.getQueueItem(candidateId, queueItemId);
    return settings.enabled && this.mayRunMode(candidateId, settings.mode) &&
      hasAutomationConsent(this.repository, candidateId) && !isPaused(settings.pausedUntil, now) &&
      !runtime.emergencyPaused && item?.status === 'approved' && !this.alreadySent(candidateId, item);
  }

  private handleConsentGuardFailure(
    candidateId: string,
    queueItemId: string,
    now: Date,
  ): CandidateAutomationDispatchResult {
    const settings = this.repository.getSettings(candidateId);
    const runtime = this.repository.schedulerRepository.getRuntime(candidateId);
    const item = this.repository.getQueueItem(candidateId, queueItemId);
    const code = !hasAutomationConsent(this.repository, candidateId)
      ? 'automation_consent_required'
      : !settings.enabled || settings.mode !== 'approval_required' || isPaused(settings.pausedUntil, now) || runtime.emergencyPaused
        ? 'automation_paused'
        : item?.status !== 'approved'
          ? 'approval_no_longer_current'
          : 'actions_on_behalf_consent_required';
    return this.requireConsent(candidateId, now, code);
  }

  private recordDelivery(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
    schedule: CandidateAutomationSchedule,
    receiptId: string,
  ): CandidateAutomationDispatchResult {
    const runtime = this.repository.schedulerRepository.getRuntime(candidateId);
    const sentSinceBreak = runtime.sentSinceBreak + 1;
    const breakDue = sentSinceBreak >= schedule.breakAfterSent;
    const availableAt = breakDue ? new Date(now.getTime() + schedule.breakMinutes * 60_000) : now;
    const next = this.nextSendAt(candidateId, availableAt, item.payload.platform, schedule);
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      {
        nextSendAt: next.toISOString(),
        pauseUntil: breakDue ? availableAt.toISOString() : null,
        status: 'waiting',
        sentSinceBreak: breakDue ? 0 : sentSinceBreak,
        consecutiveErrors: 0,
        lastFailureCode: null,
      },
      now.toISOString(),
    );
    return {
      candidateId,
      status: 'delivered',
      queueItemId: item.id,
      receiptId,
      nextSendAt: next.toISOString(),
    };
  }

  private recordFailure(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
    schedule: CandidateAutomationSchedule,
    receiptId: string,
    failureCode: string,
  ): CandidateAutomationDispatchResult {
    const previous = this.repository.schedulerRepository.getRuntime(candidateId);
    const errors = previous.consecutiveErrors + 1;
    const stopped = errors >= schedule.stopAfterErrors;
    const next = stopped
      ? null
      : this.nextSendAt(candidateId, now, item.payload.platform, schedule).toISOString();
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      {
        nextSendAt: next,
        pauseUntil: stopped ? null : next,
        status: stopped ? 'error' : 'waiting',
        consecutiveErrors: errors,
        lastFailureCode: failureCode,
      },
      now.toISOString(),
    );
    return {
      candidateId,
      status: 'error',
      queueItemId: item.id,
      receiptId,
      nextSendAt: next,
      failureCode,
    };
  }

  private recordUnconnected(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
    localDate: string,
    linkedin: boolean,
  ): CandidateAutomationDispatchResult {
    const status = linkedin ? 'linkedin_not_connected' : 'prepared';
    const code = linkedin ? 'linkedin_not_connected' : 'candidate_session_not_connected';
    this.repository.schedulerRepository.appendJournalEntry({
      candidateId,
      queueItemId: item.id,
      platform: item.payload.platform,
      result: 'error',
      attempted: false,
      localDate,
      company: item.payload.company,
      occurredAt: now.toISOString(),
      failureCode: code,
      eventKey: `${item.id}:${code}:${now.toISOString()}`,
    });
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      {
        nextSendAt: null,
        pauseUntil: null,
        status,
        lastFailureCode: code,
      },
      now.toISOString(),
    );
    return { candidateId, status, queueItemId: item.id, nextSendAt: null, failureCode: code };
  }

  private recordUnreceiptedFailure(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    now: Date,
    localDate: string,
    failureCode: string,
  ): CandidateAutomationDispatchResult {
    this.repository.schedulerRepository.appendJournalEntry({
      candidateId,
      queueItemId: item.id,
      platform: item.payload.platform,
      result: 'error',
      receiptStatus: 'pending',
      attempted: true,
      localDate,
      company: item.payload.company,
      occurredAt: now.toISOString(),
      failureCode,
      eventKey: `${item.id}:${failureCode}:${now.toISOString()}`,
    });
    const runtime = this.repository.schedulerRepository.getRuntime(candidateId);
    const errors = runtime.consecutiveErrors + 1;
    const stopped =
      errors >= this.repository.schedulerRepository.getSchedule(candidateId).stopAfterErrors;
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      {
        nextSendAt: null,
        pauseUntil: null,
        status: stopped ? 'error' : 'paused',
        consecutiveErrors: errors,
        lastFailureCode: failureCode,
      },
      now.toISOString(),
    );
    return { candidateId, status: 'error', queueItemId: item.id, failureCode, nextSendAt: null };
  }

  private pauseAtDailyLimit(
    candidateId: string,
    now: Date,
    schedule: CandidateAutomationSchedule,
    platform: CandidateAutomationPlatform,
    queueItemId: string,
  ): CandidateAutomationDispatchResult {
    const next = getCandidateActionResetAt(now, schedule.timezone);
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      {
        nextSendAt: next,
        pauseUntil: next,
        status: 'daily_limit_reached',
        lastFailureCode: 'daily_limit_reached',
      },
      now.toISOString(),
    );
    return {
      candidateId,
      status: 'daily_limit_reached',
      queueItemId,
      nextSendAt: next,
      failureCode: `${platform}_daily_limit`,
    };
  }

  private wait(
    candidateId: string,
    next: Date,
    queueItemId: string,
    now: Date,
  ): CandidateAutomationDispatchResult {
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      {
        nextSendAt: next.toISOString(),
        pauseUntil: null,
        status: 'waiting',
      },
      now.toISOString(),
    );
    return { candidateId, status: 'waiting', queueItemId, nextSendAt: next.toISOString() };
  }

  private prepared(
    candidateId: string,
    now: Date,
    queueItemId?: string,
  ): CandidateAutomationDispatchResult {
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      {
        status: 'prepared',
        nextSendAt: null,
      },
      now.toISOString(),
    );
    return { candidateId, status: 'prepared', ...(queueItemId ? { queueItemId } : {}) };
  }

  private pauseResult(
    candidateId: string,
    pauseUntil: string | null,
  ): CandidateAutomationDispatchResult {
    return { candidateId, status: 'paused', nextSendAt: pauseUntil };
  }

  private requireConsent(
    candidateId: string,
    now: Date,
    failureCode = 'automation_consent_required',
  ): CandidateAutomationDispatchResult {
    this.repository.schedulerRepository.setRuntime(
      candidateId,
      {
        status: 'paused',
        nextSendAt: null,
        lastFailureCode: failureCode,
      },
      now.toISOString(),
    );
    return { candidateId, status: 'paused', failureCode };
  }

  private blockAfterErrors(
    candidateId: string,
    runtime: ReturnType<SqliteCandidateAutomationRepository['schedulerRepository']['getRuntime']>,
  ): CandidateAutomationDispatchResult {
    return { candidateId, status: 'error', nextSendAt: null, failureCode: runtime.lastFailureCode };
  }
}

function actionFromQueueItem(
  item: CandidateAutomationQueueItem,
): ExecuteBatchInput['actions'][number] {
  return {
    id: item.id,
    platform: item.payload.platform,
    actionKind: ACTION_KINDS[item.payload.platform],
    applicationId: item.applicationId,
    targetUrl: item.payload.targetUrl,
    letterText: item.payload.letterText,
  };
}

function matchesCurrentRules(
  repository: SqliteCandidateAutomationRepository,
  candidateId: string,
  item: CandidateAutomationQueueItem,
): boolean {
  const settings = repository.getSettings(candidateId);
  if (!settings.rules.platforms.includes(item.payload.platform)) return false;
  if (!settings.rules.excludeStopCompanies) return true;
  const key = companyStopKey(item.payload.company);
  return !key || !repository.listStopCompanyKeys(candidateId).has(key);
}

function hasAutomationConsent(
  repository: SqliteCandidateAutomationRepository,
  candidateId: string,
): boolean {
  return repository.hasActiveConsent(candidateId, 'send_after_approval');
}

function isPaused(pausedUntil: string | null, now: Date): boolean {
  return Boolean(pausedUntil && Date.parse(pausedUntil) > now.getTime());
}

function pendingFailureCode(receipt: StoredActionReceipt): string | null {
  return receipt.status === 'pending' ? 'executor_receipt_pending' : null;
}

function safeFailureCode(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  return /^[a-z][a-z0-9_]{0,63}$/u.test(code) ? code : 'executor_failure';
}

function leaseEnd(now: Date): string {
  return new Date(now.getTime() + 5 * 60_000).toISOString();
}
