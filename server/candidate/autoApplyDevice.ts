import {
  AUTO_APPLY_CHECKED_NOT_SENT,
  AUTO_APPLY_OUTDATED,
  AUTO_APPLY_WITHOUT_LETTER,
  type AutoApplyClaim,
  type AutoApplyPlatform,
  type AutoApplyCheckReport,
  type AutoApplyCheckTask,
  type AutoApplyReport,
  type AutoApplyUnconfirmed,
} from '../../shared/autoApply';
import { HH_VPN_CHECK } from '../../shared/hhVpnCheck';
import type { ApplicationStage } from '../../shared/applicationStage';
import type { HhApplyOutcome, HhResumeSummary } from '../../shared/hhCandidateSession';
import { wasSent } from '../../shared/applicationSent';
import {
  AUTO_APPLY_STALE_MS,
  autoApplyMinimumFit,
  autoApplyRuleKey,
  contactedCompanyKeys,
  needsCandidateStep,
  settledOutcome,
  type SettledOutcome,
} from '../domain/autoApply';
import { companyStopKey } from '../domain/candidateAutomation';
import { sentVacancyKeys, vacancyKeys } from '../domain/vacancyKeys';
import {
  LaneRest,
  createAutoApplyLanes,
  type AutoApplyLane,
  type AutoApplyLanePorts,
  type LaneStop,
} from './autoApplyLanes';
import { adoptSeriesStop, platformStopOf, resumePlatform, stopPlatform } from './autoApplyStops';
import {
  CandidateAutomationDispatch,
  type AutoApplyDevice,
  type AutoApplyNext,
} from './candidateAutomationDispatch';
import { AutoApplyChecks } from './autoApplyChecks';
import { ByHandRecords, type ByHandPosting, type ByHandTake } from './autoApplyByHand';
import type { SqliteCandidateActionRepository, StoredActionReceipt } from './sqliteCandidateActionRepository';
import {
  MAX_OPEN_CANDIDATE_AUTOMATION_ITEMS,
  type CandidateAutomationQueueItem,
  type CandidateAutomationSettings,
  type SqliteCandidateAutomationRepository,
} from './sqliteCandidateAutomationRepository';

export const AUTO_APPLY_ABANDONED = 'no_confirmation';
const COOLDOWN_JOURNAL_DAYS = 14;
const COOLDOWN_JOURNAL_LIMIT = 5_000;

export interface AutoApplyCard {
  readonly id: string;
  readonly stage: ApplicationStage;
  readonly appliedAt?: string | null;
  readonly clusterId?: string | null;
  readonly vacancy?: {
    readonly company?: string;
    readonly title?: string;
    readonly url?: string;
  } | null;
}

/** Тариф прочитан до выдачи: списание и проверка остатка — без ожиданий. */
export interface AutoApplyPlan {
  readonly allowed: boolean;
  /** Списывает автоотклик с лимита тарифа; `false` — лимит месяца исчерпан. */
  readonly spend: (unitKey: string) => boolean;
  /** Отклик уже ушёл: единица списывается без сверки с остатком; повтор той же — нет. */
  readonly charge: (unitKey: string) => void;
}

export interface AutoApplyPorts extends AutoApplyLanePorts {
  readonly repository: SqliteCandidateAutomationRepository;
  readonly actions: SqliteCandidateActionRepository;
  readonly plan: (candidateId: string) => Promise<AutoApplyPlan>;
  readonly refund: (candidateId: string, unitKey: string) => void;
  readonly hasMandate: (candidateId: string) => boolean;
  readonly applications: (candidateId: string) => readonly AutoApplyCard[];
  readonly alreadySent: (candidateId: string, item: CandidateAutomationQueueItem) => boolean;
  /** Все адреса этой вакансии на площадках: по ним узнаётся её двойник под другой карточкой. */
  readonly vacancyUrls?: (item: CandidateAutomationQueueItem) => readonly string[];
  /** Все записи карточки: отклик в один её город закрывает и остальные. */
  readonly cardIds?: (item: CandidateAutomationQueueItem) => readonly string[];
  /** Вакансия открыта и по этому адресу по-прежнему она. */
  readonly isOpenVacancy: (item: CandidateAutomationQueueItem) => boolean;
  /** По этому адресу теперь другая вакансия, а не закрытая. */
  readonly isOtherVacancy?: (item: CandidateAutomationQueueItem) => boolean;
  /**
   * Код причины, когда запись по ссылке отклика закрыта, другая или в неподходящем месте; `wait` — запись
   * сейчас не прочиталась, отклик ждёт в очереди.
   */
  readonly recordProblem?: (item: CandidateAutomationQueueItem) => string | null;
  /** То, на чём стоит письмо, в профиле и вакансии по-прежнему есть. */
  readonly isLetterTrue?: (item: CandidateAutomationQueueItem) => boolean;
  /** Строк, которые кандидат убрал из профиля или исправил, в резюме отклика нет. */
  readonly isResumeTrue?: (item: CandidateAutomationQueueItem, claimedAt?: string) => boolean;
  /** Площадка держит отклик: карточка переходит в «Отправлен». */
  readonly markApplied: (candidateId: string, item: CandidateAutomationQueueItem, now: Date) => void;
  readonly random?: () => number;
}

type Lanes = Readonly<Record<AutoApplyPlatform, AutoApplyLane>>;

interface Moment {
  readonly settings: CandidateAutomationSettings;
  readonly contacted: ReadonlySet<string>;
  /** Вакансии карточек, по которым отклик уже отправлен. */
  readonly sentKeys: ReadonlySet<string>;
  readonly now: Date;
}

const checksOf = ({ actions }: AutoApplyPorts) => new AutoApplyChecks(actions.getDatabase());

function keysOf(ports: AutoApplyPorts, item: CandidateAutomationQueueItem): readonly string[] {
  const { clusterId, title, company, targetUrl } = item.payload;
  return vacancyKeys({
    clusterId,
    cardIds: ports.cardIds?.(item),
    title,
    company,
    urls: [targetUrl, ports.siteForm?.(item), ...(ports.vacancyUrls?.(item) ?? [])],
  });
}

/** B922: одна выдача задания приложению кандидата; тариф уже прочитан. */
class QueueDevice implements AutoApplyDevice {
  constructor(
    private readonly ports: AutoApplyPorts,
    private readonly lanes: Lanes,
    private readonly plan: AutoApplyPlan,
    /** Что умеет приложение, которое спрашивает. */
    private readonly platforms: readonly AutoApplyPlatform[],
    private readonly isOutdated: boolean,
    /** Резюме hh.ru, которое приложение перечитает до отклика. */
    private readonly onStaleResume: (resume: HhResumeSummary) => void,
  ) {}

  openReceipt(candidateId: string): StoredActionReceipt | null {
    // Свои квитанции есть и у других действий: незакрытая чужая не прячет выданный отклик.
    const isOurs = ({ id }: StoredActionReceipt) => this.ports.repository.getQueueItem(candidateId, id) !== null;
    return this.ports.actions.openReceipts(candidateId).find(isOurs) ?? null;
  }

  closeStale(candidateId: string, receipt: StoredActionReceipt, now: Date): StoredActionReceipt | null {
    if (now.getTime() - Date.parse(receipt.executedAt) < AUTO_APPLY_STALE_MS) return null;
    return closeReceipt(this.ports, this.lanes, candidateId, receipt, { kind: 'attempted', code: AUTO_APPLY_ABANDONED }, now);
  }

  /** Первый отклик, который можно отправить сейчас; `isOpen` — окно и лимит дня площадки. */
  next(candidateId: string, now: Date, isOpen: (platform: AutoApplyPlatform) => boolean): AutoApplyNext {
    const refusal = this.refusal(candidateId) ?? (this.isOutdated ? AUTO_APPLY_OUTDATED : null);
    if (refusal) return { kind: 'hold', code: refusal };
    const settings = this.ports.repository.getSettings(candidateId);
    const moment = {
      settings,
      contacted: this.contacted(candidateId, now),
      sentKeys: this.sentKeys(candidateId),
      now,
    };
    const { nextSendAt } = this.ports.repository.schedulerRepository.getRuntime(candidateId);
    const isPauseOver = !nextSendAt || Date.parse(nextSendAt) <= now.getTime();
    let stopped: AutoApplyNext | null = null;
    let stale: AutoApplyNext | null = null;
    let later: AutoApplyNext | null = null;
    for (const item of this.ports.repository.listApprovedQueue(candidateId)) {
      const found = this.consider(candidateId, item, moment);
      if (found?.kind === 'item' && isOpen(item.payload.platform)) {
        const resume = isPauseOver ? this.lanes[item.payload.platform].staleResume?.(item, now) : null;
        if (resume) {
          // Со старым текстом отклик не уходит; отклики на других площадках его не ждут.
          if (!stale) this.onStaleResume(resume);
          stale ??= { kind: 'hold', code: 'hh_resume_stale' };
          continue;
        }
        const isLetterTrue = this.isLetterTrue(item);
        if (isLetterTrue && this.isResumeTrue(item)) return found;
        this.ports.repository.returnToReview(candidateId, item.id, isLetterTrue, now.toISOString());
        continue;
      }
      if (found?.kind === 'hold') stopped ??= found;
      if (found?.kind === 'item') later ??= found;
    }
    // Одна площадка стоит, другая ждёт своего часа: кандидату важнее причина остановки.
    return stopped ?? stale ?? later ?? { kind: 'empty' };
  }

  /** Факт исправили после письма: по правилу отклик не уходит, его одобряет кандидат. */
  private isLetterTrue(item: CandidateAutomationQueueItem): boolean {
    return item.payload.approvalType === 'candidate' || this.ports.isLetterTrue?.(item) !== false;
  }

  /** B955: строку резюме убрали или исправили — отклик ждёт кандидата, даже если он одобрил его сам. */
  private isResumeTrue(item: CandidateAutomationQueueItem, claimedAt?: string): boolean {
    return this.ports.isResumeTrue?.(item, claimedAt) !== false;
  }

  /** `null` — этот отклик сейчас не уходит: ждёт, чужой площадки или вышел из очереди. */
  private consider(candidateId: string, item: CandidateAutomationQueueItem, moment: Moment): AutoApplyNext | null {
    const { platform, company } = item.payload;
    if (!this.platforms.includes(platform) || !this.isCurrent(candidateId, moment.settings, item)) return null;
    const lane = this.lanes[platform];
    const stop = this.laneStop(candidateId, platform, moment.now);
    if (stop) return { kind: 'hold', ...stop };
    const problem = this.ports.recordProblem?.(item);
    if (problem === 'wait') return null;
    if (problem) {
      this.ports.repository.transitionQueueItem(candidateId, item.id, 'remove', moment.now.toISOString(), undefined, problem);
      return null;
    }
    const gone = this.goneReason(candidateId, item, moment.sentKeys);
    const check = gone ? 'drop' : lane.check(candidateId, item, moment.now);
    if (check === 'drop') {
      const reason = gone ?? LANE_DROPS[platform];
      this.ports.repository.transitionQueueItem(candidateId, item.id, 'remove', moment.now.toISOString(), undefined, reason);
      return null;
    }
    if (check === 'skip' || moment.contacted.has(companyStopKey(company) ?? '')) return null;
    return check === 'ok' ? { kind: 'item', item } : { kind: 'hold', ...check };
  }

  /** Площадка ждёт кандидата или своего часа. */
  private laneStop(candidateId: string, platform: AutoApplyPlatform, now: Date): LaneStop | null {
    const stop = platformStopOf(this.ports.actions, candidateId, platform);
    return stop ? { code: stop.code } : this.lanes[platform].refusal(candidateId, now);
  }

  /** Отклик уже ушёл, вакансия закрыта или квитанция по нему есть: второй раз не отправляется. */
  private goneReason(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    sentKeys: ReadonlySet<string>,
  ): string | null {
    const isSent =
      this.ports.alreadySent(candidateId, item) ||
      this.isTwinSent(candidateId, item, sentKeys) ||
      this.isSentByHand(candidateId, item) ||
      this.ports.actions.getReceipt(candidateId, item.id) !== null;
    if (isSent) return 'already_applied';
    if (this.ports.isOpenVacancy(item)) return null;
    return this.ports.isOtherVacancy?.(item) ? 'role_mismatch' : 'vacancy_closed';
  }

  private isSentByHand(candidateId: string, item: CandidateAutomationQueueItem): boolean {
    const byHand = new ByHandRecords(this.ports.actions);
    const ids = new Set([item.payload.clusterId, ...(this.ports.cardIds?.(item) ?? [])]);
    return [...ids].some((id) => byHand.earlier(candidateId, id) !== null);
  }

  /** Эту же вакансию под другой карточкой, адресом или площадкой уже отправляли или могли отправить. */
  private isTwinSent(
    candidateId: string,
    item: CandidateAutomationQueueItem,
    sentKeys: ReadonlySet<string>,
  ): boolean {
    const keys = keysOf(this.ports, item);
    return (
      keys.some((key) => sentKeys.has(key)) ||
      this.ports.actions.isVacancyTaken(candidateId, item.id, keys)
    );
  }

  private sentKeys(candidateId: string): ReadonlySet<string> {
    return sentVacancyKeys(this.ports.applications(candidateId));
  }

  /** Отклик уже у приложения: за это время кандидат мог остановить автоотклики или сменить правило. */
  isStillWanted(candidateId: string, item: CandidateAutomationQueueItem, now: Date): boolean {
    return (
      this.refusal(candidateId) === null &&
      this.laneStop(candidateId, item.payload.platform, now) === null &&
      this.isLetterTrue(item) &&
      this.isResumeTrue(item, this.ports.actions.getReceipt(candidateId, item.id)?.executedAt) &&
      !this.isTwinSent(candidateId, item, this.sentKeys(candidateId)) &&
      this.isCurrent(candidateId, this.ports.repository.getSettings(candidateId), item) &&
      this.ports.isOpenVacancy(item) &&
      !this.ports.recordProblem?.(item)
    );
  }

  open(candidateId: string, item: CandidateAutomationQueueItem, now: Date): string | null {
    const lane = this.lanes[item.payload.platform];
    if (!lane.task(item, now)) return lane.noTaskCode;
    // Запись в базе — раньше задания: с неё начинается «второй раз никогда».
    if (
      !this.ports.actions.reserveVacancy(
        candidateId,
        item.id,
        keysOf(this.ports, item),
        now.toISOString(),
      )
    ) {
      return 'already_applied';
    }
    if (!this.plan.spend(item.id)) return 'quota_exhausted';
    try {
      this.record(candidateId, item, lane, now);
    } catch (error) {
      // Задание не выдано: ни квитанции, ни попытки, ни списания от него не остаётся.
      this.ports.actions.discardPendingReceipt(candidateId, item.id);
      lane.discard(candidateId, item.id);
      this.ports.refund(candidateId, item.id);
      throw error;
    }
    return null;
  }

  private record(candidateId: string, item: CandidateAutomationQueueItem, lane: AutoApplyLane, now: Date): void {
    const { actions } = this.ports;
    const at = now.toISOString();
    actions.discardEmptyBatch(candidateId, item.id);
    actions.createBatch(item.id, candidateId, item.payload.approvedAt ?? at);
    actions.createPendingReceipts(
      item.id,
      candidateId,
      [{ id: item.id, platform: item.payload.platform, actionKind: lane.actionKind, applicationId: item.applicationId }],
      at,
    );
    lane.start(item, now);
  }

  private refusal(candidateId: string): string | null {
    if (!this.plan.allowed) return 'max_plan_required';
    if (!this.ports.hasMandate(candidateId)) return 'apply_mandate_required';
    return this.ports.actions.isKillSwitchActive(undefined, candidateId) ? 'automation_paused' : null;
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
    if (!rules.platforms.includes(payload.platform)) return false;
    const company = companyStopKey(payload.company);
    if (company && this.ports.repository.listStopCompanyKeys(candidateId).has(company)) return false;
    if (payload.approvalType === 'candidate') return true;
    if ((payload.fit ?? 0) < autoApplyMinimumFit(rules.minimumMatchPercent)) return false;
    return mode === 'automatic' && payload.ruleKey === autoApplyRuleKey(rules.roles);
  }
}

/**
 * Квитанция, попытка площадки и лимит тарифа закрываются вместе. Незнакомая страница, проверка и
 * выход из аккаунта останавливают свою площадку: следующий отклик там упрётся в то же самое. Просто
 * неясный исход ждёт проверки, остальные отклики идут дальше.
 */
function closeReceipt(
  ports: AutoApplyPorts,
  lanes: Lanes,
  candidateId: string,
  receipt: StoredActionReceipt,
  settled: Extract<SettledOutcome, { kind: 'delivered' | 'skipped' | 'failed' | 'attempted' }>,
  now: Date,
  outcome: HhApplyOutcome = 'failed',
): StoredActionReceipt {
  const failureCode = settled.kind === 'delivered' ? null : settled.code;
  const closed = ports.actions.updateReceiptStatus({
    id: receipt.id,
    batchId: receipt.batchId,
    candidateId,
    status: settled.kind === 'skipped' ? 'failed' : settled.kind,
    failureCode,
    executedAt: now.toISOString(),
  });
  ports.actions.updateBatchStatus(receipt.batchId, settled.kind === 'delivered' ? 'completed' : 'partial_failure');
  lanes[receipt.platform].finish(candidateId, receipt.id, { outcome, failureCode, now });
  if (settled.kind === 'failed' || settled.kind === 'skipped') ports.refund(candidateId, receipt.id);
  if (settled.kind === 'attempted') {
    const url = ports.repository.getQueueItem(candidateId, receipt.id)?.payload.targetUrl ?? '';
    checksOf(ports).open(candidateId, receipt.id, receipt.platform, url, now);
  }
  if (settled.kind === 'failed' || (settled.kind === 'attempted' && needsCandidateStep(settled.code))) {
    stopPlatform(ports.actions, candidateId, receipt.platform, { code: settled.code, itemId: receipt.id });
  }
  return closed;
}

export interface AutoApplyService {
  /** `platforms` — что умеет приложение; устаревшему заданий нет, и кандидат видит почему. */
  claim(
    candidateId: string,
    now?: Date,
    platforms?: readonly AutoApplyPlatform[],
    isOutdated?: boolean,
  ): Promise<AutoApplyClaim>;
  /** Перед самой отправкой: выданное задание по-прежнему можно отправить. */
  maySend(candidateId: string, taskId: string, claimId: string, now?: Date): Promise<boolean>;
  /** `false` — задание закрыто, чужое или выдано заново. Promise — исход исправляет ответ проверки. */
  settle(candidateId: string, taskId: string, result: AutoApplyReport, now?: Date): boolean | Promise<boolean>;
  /** Закрывает задание, исход которого уже не придёт. */
  closeAbandoned(candidateId: string, now?: Date): void;
  /** Кандидат отправляет сам: отклик выходит из очереди. `false` — приложение уже отправляет его. */
  takeByHand(
    candidateId: string,
    clusterId: string,
    isRepeat?: boolean,
    now?: Date,
    posting?: ByHandPosting,
  ): ByHandTake;
  /** Неясный отклик, который пора проверить; отправить по этому ответу ничего нельзя. */
  claimCheck(candidateId: string, now?: Date): AutoApplyCheckTask | null;
  /** `false` — проверка закрыта, чужая или выдана заново. */
  settleCheck(candidateId: string, taskId: string, report: AutoApplyCheckReport, now?: Date): boolean;
  /** Самый ранний отклик, который не подтвердился или не ушёл и о котором кандидат ещё не знает. */
  unconfirmed(candidateId: string, now?: Date): AutoApplyUnconfirmed | null;
  markSeen(candidateId: string, taskId: string, now?: Date): void;
  /** Исход отклика, который кандидат отправил сам. */
  settleByHand(candidateId: string, clusterId: string, isSent: boolean, now?: Date): void;
}

/** Приложение обновили: просьба обновить больше не нужна, даже если отправлять пока нечего. */
function clearOutdated({ repository }: AutoApplyPorts, candidateId: string, now: Date): void {
  const scheduler = repository.schedulerRepository;
  if (scheduler.getRuntime(candidateId).lastFailureCode !== AUTO_APPLY_OUTDATED) return;
  scheduler.setRuntime(candidateId, { status: 'waiting', lastFailureCode: null }, now.toISOString());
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

/** Письмо, одобренное раньше, само не уходит: за это время изменились и вакансия, и планы кандидата. */
export const AUTO_APPLY_APPROVAL_MS = 7 * 86_400_000;

/** Почему площадка сама сняла отклик: на hh.ru он уже был, у сайта компании нет формы, которую мы знаем. */
const LANE_DROPS: Readonly<Record<AutoApplyPlatform, string | null>> = {
  hh: 'already_applied',
  linkedin: null,
  site: 'external_apply',
};

/** Вакансия так и не нашлась за весь срок одобрения: ждать и показывать кандидату нечего. */
const VACANCY_NOT_FOUND = 'vacancy_not_found';

function removeNotFound({ repository, actions, recordProblem }: AutoApplyPorts, candidateId: string, now: Date): void {
  if (!recordProblem) return;
  const before = now.getTime() - AUTO_APPLY_APPROVAL_MS;
  const items = repository.listQueue(candidateId, { status: 'approved', limit: MAX_OPEN_CANDIDATE_AUTOMATION_ITEMS });
  for (const item of items) {
    if (Date.parse(item.payload.approvedAt ?? item.updatedAt) >= before) continue;
    if (actions.getReceipt(candidateId, item.id) !== null || recordProblem(item) !== 'wait') continue;
    repository.transitionQueueItem(candidateId, item.id, 'remove', now.toISOString(), undefined, VACANCY_NOT_FOUND);
  }
}

/** Что устарело к этому запросу: прежняя остановка всей серии и давние одобрения. */
function refreshQueue(ports: AutoApplyPorts, candidateId: string, now: Date): void {
  const { repository, actions } = ports;
  adoptSeriesStop(actions, repository, candidateId, now);
  removeNotFound(ports, candidateId, now);
  repository.returnExpiredApprovals(
    candidateId,
    new Date(now.getTime() - AUTO_APPLY_APPROVAL_MS).toISOString(),
    (itemId) => actions.getReceipt(candidateId, itemId) !== null,
    now.toISOString(),
  );
}

const NO_PLAN: AutoApplyPlan = { allowed: false, spend: () => false, charge: () => undefined };

/** Отклик ещё ждёт отправки или одобрения. */
const OPEN_ITEM: ReadonlySet<string> = new Set(['approved', 'pending_approval', 'letter_not_ready']);

interface ServiceContext {
  readonly ports: AutoApplyPorts;
  readonly rest: LaneRest;
  readonly lanes: ReturnType<typeof createAutoApplyLanes>;
  readonly dispatchWith: (
    plan: AutoApplyPlan,
    platforms: readonly AutoApplyPlatform[],
    isOutdated?: boolean,
    onStaleResume?: (resume: HhResumeSummary) => void,
  ) => CandidateAutomationDispatch;
  readonly closing: () => CandidateAutomationDispatch;
}

function serviceContext(ports: AutoApplyPorts): ServiceContext {
  const rest = new LaneRest();
  const lanes = createAutoApplyLanes(ports, rest);
  const dispatchWith: ServiceContext['dispatchWith'] = (plan, platforms, isOutdated = false, onStaleResume = () => undefined) =>
    new CandidateAutomationDispatch({
      repository: ports.repository,
      device: new QueueDevice(ports, lanes, plan, platforms, isOutdated, onStaleResume),
      alreadySent: ports.alreadySent,
      automaticAllowed: () => plan.allowed,
      ...(ports.random ? { random: ports.random } : {}),
    });
  return { ports, rest, lanes, dispatchWith, closing: () => dispatchWith(NO_PLAN, []) };
}

function settleTask(
  { ports, rest, lanes, closing }: ServiceContext,
  candidateId: string,
  taskId: string,
  { outcome, failureCode, submitted, claimId }: AutoApplyReport,
  now: Date,
): boolean | Promise<boolean> {
  const receipt = ports.actions.getReceipt(candidateId, taskId);
  const item = ports.repository.getQueueItem(candidateId, taskId);
  if (!item || !receipt) return false;
  const lane = lanes[receipt.platform];
  // Окно hh.ru само не знает, ушёл ли отклик: там «не отправлено» решают коды. Исключения — вход и
  // проверка VPN: приложение увидело их до нажатия отправки.
  const isCertain = receipt.platform !== 'hh' || failureCode === 'not_signed_in' || failureCode === HH_VPN_CHECK;
  const known = settledOutcome(outcome, failureCode ?? null, isCertain ? submitted : undefined);
  if (known.kind === 'delivered' && receipt.status === 'attempted') {
    return confirmLate(ports, lane, closing(), item, outcome, now);
  }
  if (known.kind === 'delivered' && isCheckedNotSent(receipt)) {
    return overruleCheck(ports, taskId, candidateId, () =>
      confirmLate(ports, lane, closing(), item, outcome, now, AUTO_APPLY_CHECKED_NOT_SENT));
  }
  if (receipt.status !== 'pending') return false;
  // Запоздавший исход прежней выдачи: этот отклик уже у другого окна приложения.
  if (claimId !== undefined && claimId !== receipt.executedAt) return false;
  // Второй раз подряд на том же отклике сайт не открылся: дальше его отправляет кандидат.
  const settled: SettledOutcome =
    known.kind === 'unopened' && lane.unopened(candidateId, item, now) ? { kind: 'skipped', code: known.code } : known;
  if (settled.kind !== 'delivered' && settled.kind !== 'skipped' && settled.kind !== 'failed' && settled.kind !== 'attempted') {
    if (receipt.platform !== 'hh') holdLane(ports, rest, receipt.platform, candidateId, settled, now);
    else if (settled.kind === 'blocked') stopPlatform(ports.actions, candidateId, 'hh', { code: settled.code, itemId: null });
    return giveBack(ports, lane, closing(), item, settled, now);
  }
  const closed = closeReceipt(ports, lanes, candidateId, receipt, settled, now, outcome);
  closing().settle(candidateId, closed, now);
  // Отклик без письма не отменить: пусть кандидат увидит его раньше, чем уйдёт следующий.
  if (settled.kind === 'delivered' && failureCode === AUTO_APPLY_WITHOUT_LETTER) {
    stopPlatform(ports.actions, candidateId, receipt.platform, { code: failureCode, itemId: taskId });
  }
  if (settled.kind === 'delivered' && item.applicationId) ports.markApplied(candidateId, item, now);
  return true;
}

const isCheckedNotSent = (receipt: StoredActionReceipt | null): boolean =>
  receipt?.status === 'failed' && receipt.failureCode === AUTO_APPLY_CHECKED_NOT_SENT;

/**
 * Окно видело подтверждение площадки, а проверка отклика не нашла: верно подтверждение. Возвращённая
 * единица списывается до записи: повтор запроса после сбоя второй раз её не спишет.
 */
async function overruleCheck(ports: AutoApplyPorts, taskId: string, candidateId: string, confirm: () => boolean): Promise<boolean> {
  const plan = await ports.plan(candidateId);
  plan.charge(taskId);
  return confirm();
}

interface ByHandInput {
  readonly candidateId: string;
  readonly clusterId: string;
  readonly isRepeat: boolean;
  readonly now: Date;
  readonly posting: ByHandPosting;
}

/** Кандидат отправляет сам: вакансия закрепляется за ним до нажатия. */
function takeByHand({ ports, closing }: ServiceContext, input: ByHandInput): ByHandTake {
  const { candidateId, clusterId, isRepeat, now } = input;
  const { platform, ...facts } = input.posting;
  closing().closeAbandoned(candidateId, now);
  const item = ports.repository.getQueueItemByCluster(candidateId, clusterId);
  const known = item ? { title: item.payload.title, company: item.payload.company } : {};
  const keys = vacancyKeys({
    ...known,
    ...facts,
    clusterId,
    urls: [item?.payload.targetUrl, ...(facts.urls ?? [])],
  });
  const since = new Date(now.getTime() - AUTO_APPLY_STALE_MS);
  if (ports.actions.isVacancyBeingSent(candidateId, keys, since)) return 'running';
  const byHand = new ByHandRecords(ports.actions);
  const earlier = byHand.earlier(candidateId, clusterId);
  if (earlier === 'sent' || item?.status === 'sent') return 'sent';
  // «Не отправлен» проверка могла увидеть и под другим аккаунтом: о прежнем отклике всё равно спрашиваем.
  const isChecked = item !== null && isCheckedNotSent(ports.actions.getReceipt(candidateId, item.id));
  const mayHaveGone =
    byHand.isAsked(candidateId, clusterId, platform) ||
    item?.status === 'attempted' ||
    isChecked ||
    ports.actions.mayHaveGone(candidateId, keys);
  if (!isRepeat && mayHaveGone) return 'unknown';
  if (item && OPEN_ITEM.has(item.status)) {
    ports.repository.transitionQueueItem(candidateId, item.id, 'remove', now.toISOString());
  }
  ports.actions.takeVacancyByHand(candidateId, keys, now.toISOString());
  byHand.start(candidateId, clusterId, now, platform);
  return 'taken';
}

const CHECKED: readonly ('hh' | 'linkedin')[] = ['hh', 'linkedin'];

/** На паузе приложение площадок не открывает, даже для чтения. */
function isOnPause({ repository }: AutoApplyPorts, candidateId: string, now: Date): boolean {
  const { pausedUntil } = repository.getSettings(candidateId);
  if (pausedUntil && Date.parse(pausedUntil) > now.getTime()) return true;
  return repository.schedulerRepository.getRuntime(candidateId).emergencyPaused;
}

/** Те же остановки, что и у отправки: общая, площадки и кандидата. В выход и капчу не стучимся. */
function claimCheck({ ports }: ServiceContext, candidateId: string, now: Date): AutoApplyCheckTask | null {
  if (!ports.hasMandate(candidateId) || isOnPause(ports, candidateId, now)) return null;
  const open = CHECKED.filter(
    (platform) =>
      !ports.actions.isKillSwitchActive(platform, candidateId) &&
      platformStopOf(ports.actions, candidateId, platform) === null &&
      !(platform === 'hh' && ports.isSignedOut?.(candidateId)),
  );
  const check = checksOf(ports).claim(candidateId, open, now);
  if (!check || check.platform === 'site') return null;
  return { taskId: check.itemId, platform: check.platform, postingId: check.postingId, checkId: check.checkId };
}

function settleCheck(
  { ports, lanes, closing }: ServiceContext,
  candidateId: string,
  taskId: string,
  { checkId, seen, failureCode }: AutoApplyCheckReport,
  now: Date,
): boolean {
  const checks = checksOf(ports);
  const platform = checks.given(candidateId, taskId, checkId);
  const item = ports.repository.getQueueItem(candidateId, taskId);
  const receipt = ports.actions.getReceipt(candidateId, taskId);
  if (!platform || !item || receipt?.status !== 'attempted') return false;
  const known = receipt.failureCode ?? AUTO_APPLY_ABANDONED;
  if (seen === 'sent') return confirmLate(ports, lanes[platform], closing(), item, 'sent', now, known);
  if (seen === 'not_sent') {
    // Вакансия остаётся закреплена за этим откликом: повторить его может только кандидат.
    const knownCode = AUTO_APPLY_CHECKED_NOT_SENT;
    if (!ports.actions.rejectAttemptedReceipt(candidateId, taskId, knownCode)) return false;
    checks.close(candidateId, taskId, 'not_sent');
    lanes[platform].confirm(candidateId, taskId, { outcome: 'failed', failureCode: known, knownCode, now });
    closing().settleLate(candidateId, item, taskId, now, knownCode);
    ports.refund(candidateId, taskId);
    return true;
  }
  if (seen === 'busy') checks.giveBack(candidateId, taskId, now);
  else checks.leave(candidateId, taskId);
  if (failureCode && needsCandidateStep(failureCode)) {
    const code = platform === 'hh' ? failureCode : `${platform}_${failureCode}`;
    stopPlatform(ports.actions, candidateId, platform, { code, itemId: null });
  }
  return true;
}

function unconfirmedOf(ports: AutoApplyPorts, candidateId: string, now: Date): AutoApplyUnconfirmed | null {
  const sent = new Set(ports.applications(candidateId).filter(wasSent).map(({ id }) => id));
  for (const { itemId, isNotSent } of checksOf(ports).unresolved(candidateId, now)) {
    const item = ports.repository.getQueueItem(candidateId, itemId);
    // Кандидат уже отправил сам и отметил карточку: сообщать не о чем.
    if (!item || (item.applicationId && sent.has(item.applicationId))) continue;
    const { platform, company } = item.payload;
    const code = isNotSent ? AUTO_APPLY_CHECKED_NOT_SENT : AUTO_APPLY_ABANDONED;
    return { taskId: itemId, code, platform, company, applicationId: item.applicationId ?? null };
  }
  return null;
}

/** B922: «взять отклик» и «вот исход» — два запроса приложения; все проверки стоят здесь, на сервере. */
export function createAutoApplyService(ports: AutoApplyPorts): AutoApplyService {
  const context = serviceContext(ports);
  const { lanes, dispatchWith, closing } = context;
  return {
    async claim(candidateId, now = new Date(), platforms = ['hh'], isOutdated = false) {
      liftEndedPause(ports, candidateId, now);
      refreshQueue(ports, candidateId, now);
      if (!isOutdated) clearOutdated(ports, candidateId, now);
      const plan = await ports.plan(candidateId);
      let stale: HhResumeSummary | null = null;
      const noteStale = (resume: HhResumeSummary) => void (stale = resume);
      const result = await dispatchWith(plan, platforms, isOutdated, noteStale).runCandidate(candidateId, now);
      const item =
        result.status === 'claimed' && result.queueItemId
          ? ports.repository.getQueueItem(candidateId, result.queueItemId)
          : null;
      const task = item ? lanes[item.payload.platform].task(item, now) : null;
      const claimId = task ? ports.actions.getReceipt(candidateId, task.taskId)?.executedAt : undefined;
      return { task, ...(claimId ? { claimId } : {}), nextCheckAt: result.nextSendAt ?? null, ...(stale ? { staleHhResume: stale } : {}) };
    },
    async maySend(candidateId, taskId, claimId, now = new Date()) {
      const plan = await ports.plan(candidateId);
      const receipt = ports.actions.getReceipt(candidateId, taskId);
      const item = ports.repository.getQueueItem(candidateId, taskId);
      if (!item || receipt?.status !== 'pending' || receipt.executedAt !== claimId) return false;
      if (now.getTime() - Date.parse(claimId) >= AUTO_APPLY_STALE_MS) return false;
      return dispatchWith(plan, [item.payload.platform]).maySendClaimed(candidateId, item, now);
    },
    settle: (candidateId, taskId, report, now = new Date()) => settleTask(context, candidateId, taskId, report, now),
    closeAbandoned(candidateId, now = new Date()) {
      closing().closeAbandoned(candidateId, now);
      refreshQueue(ports, candidateId, now);
    },
    takeByHand: (candidateId, clusterId, isRepeat = false, now = new Date(), posting = {}) =>
      takeByHand(context, { candidateId, clusterId, isRepeat, now, posting }),
    claimCheck: (candidateId, now = new Date()) => claimCheck(context, candidateId, now),
    settleCheck: (candidateId, taskId, report, now = new Date()) => settleCheck(context, candidateId, taskId, report, now),
    unconfirmed: (candidateId, now = new Date()) => unconfirmedOf(ports, candidateId, now),
    markSeen: (candidateId, taskId, now = new Date()) => checksOf(ports).markSeen(candidateId, taskId, now),
    settleByHand(candidateId, clusterId, isSent, now = new Date()) {
      new ByHandRecords(ports.actions).settle(candidateId, clusterId, isSent, now);
    },
  };
}

/** Площадка ждёт шага кандидата или отдыхает; отклики на других при этом идут дальше. */
function holdLane(
  { actions }: AutoApplyPorts,
  rest: LaneRest,
  platform: 'linkedin' | 'site',
  candidateId: string,
  settled: Extract<SettledOutcome, { kind: 'released' | 'dropped' | 'blocked' | 'unopened' }>,
  now: Date,
): void {
  if (settled.kind === 'blocked') {
    stopPlatform(actions, candidateId, platform, { code: `${platform}_${settled.code}`, itemId: null });
  }
  if (settled.kind === 'released') rest.start(platform, candidateId, now);
}

/**
 * Mac спал дольше срока, и задание закрыто как неизвестное, а приложение видело подтверждение
 * площадки: запись исправляется на «отправлен». Новых откликов это не разрешает.
 */
function confirmLate(
  ports: AutoApplyPorts,
  lane: AutoApplyLane,
  dispatch: CandidateAutomationDispatch,
  item: CandidateAutomationQueueItem,
  outcome: HhApplyOutcome,
  now: Date,
  /** Код неизвестного исхода, который разрешила проверка. */
  known?: string,
): boolean {
  const { candidateId } = item;
  const failureCode = known ?? AUTO_APPLY_ABANDONED;
  const receipt = ports.actions.confirmAttemptedReceipt(candidateId, item.id, failureCode, now.toISOString());
  if (!receipt) return false;
  checksOf(ports).close(candidateId, item.id, 'sent');
  ports.actions.updateBatchStatus(receipt.batchId, 'completed');
  lane.confirm(candidateId, item.id, { outcome, failureCode, now });
  dispatch.settleLate(candidateId, item, receipt.id, now);
  // Площадка стояла только из-за этой неизвестности, а не ждёт входа или проверки.
  const stop = platformStopOf(ports.actions, candidateId, receipt.platform);
  if (stop?.itemId === item.id && !needsCandidateStep(stop.code)) {
    resumePlatform(ports.actions, candidateId, receipt.platform);
  }
  if (item.applicationId) ports.markApplied(candidateId, item, now);
  return true;
}

/** Отклик не отправлен, и это не сбой: окно занято, нужен вход, вакансия закрылась или отклик там уже есть. */
function giveBack(
  ports: AutoApplyPorts,
  lane: AutoApplyLane,
  dispatch: CandidateAutomationDispatch,
  item: CandidateAutomationQueueItem,
  settled: Extract<SettledOutcome, { kind: 'released' | 'dropped' | 'blocked' | 'unopened' }>,
  now: Date,
): boolean {
  const { candidateId } = item;
  if (!ports.actions.discardPendingReceipt(candidateId, item.id)) return false;
  ports.refund(candidateId, item.id);
  if (settled.kind !== 'dropped') {
    lane.discard(candidateId, item.id);
  } else {
    lane.finish(candidateId, item.id, { outcome: 'failed', failureCode: settled.code, now });
    if (item.status === 'approved' || item.status === 'pending_approval') {
      ports.repository.transitionQueueItem(candidateId, item.id, 'remove', now.toISOString(), undefined, settled.code);
    }
    if (settled.code === 'already_applied' && item.applicationId) {
      ports.markApplied(candidateId, item, now);
    }
  }
  dispatch.postpone(candidateId, item, now);
  return true;
}
