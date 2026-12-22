import type { AutoApplyPlatform, AutoApplyResume, AutoApplyTask } from '../../shared/autoApply';
import {
  hhVacancyIdFromUrl,
  type HhApplyOutcome,
  type HhResumeSnapshot,
} from '../../shared/hhCandidateSession';
import { linkedinJobId } from '../../shared/linkedinJobId';
import { autoAttemptId, mayHaveSent } from '../domain/autoApply';
import { HH_COOLDOWN_MS, hhApplyGate } from '../domain/hhApplyGate';
import type { SqliteCandidateActionRepository, StoredActionReceipt } from './sqliteCandidateActionRepository';
import type { CandidateAutomationQueueItem } from './sqliteCandidateAutomationRepository';
import type { SqliteHhSessionRepository } from './sqliteHhSessionRepository';

/** Почему отклики этой площадки сейчас не уходят. */
export interface LaneStop {
  readonly code: string;
  readonly until?: Date;
}

/** `drop` — отклик из очереди выходит, `skip` — остаётся в ней до другого случая. */
export type LaneCheck = 'ok' | 'drop' | 'skip' | LaneStop;

interface AttemptResult {
  readonly outcome: HhApplyOutcome;
  readonly failureCode: string | null;
  readonly now: Date;
}

/** B922: своё у каждой площадки — что проверить перед выдачей, что отдать приложению и что записать. */
export interface AutoApplyLane {
  readonly actionKind: StoredActionReceipt['actionKind'];
  /** Код, когда отдавать приложению нечего: например, резюме площадки не прочитаны. */
  readonly noTaskCode: string;
  refusal(candidateId: string, now: Date): LaneStop | null;
  check(candidateId: string, item: CandidateAutomationQueueItem, now: Date): LaneCheck;
  task(item: CandidateAutomationQueueItem, now: Date): AutoApplyTask | null;
  start(item: CandidateAutomationQueueItem, now: Date): void;
  finish(candidateId: string, itemId: string, result: AttemptResult): void;
  confirm(candidateId: string, itemId: string, result: AttemptResult): void;
  discard(candidateId: string, itemId: string): void;
}

export interface AutoApplyLanePorts {
  readonly actions: SqliteCandidateActionRepository;
  readonly hh: SqliteHhSessionRepository;
  /** Вход в hh.ru в приложении заведомо истёк: отклик упёрся бы в страницу входа. */
  readonly isSignedOut?: (candidateId: string) => boolean;
  readonly resumeFor: (snapshot: HhResumeSnapshot, vacancyId: string) => HhResumeSnapshot;
  /** Резюме кандидата для этого отклика; `null` — приложить нечего. Повтор отвечает тем же. */
  readonly ownResume?: (item: CandidateAutomationQueueItem, now: Date) => AutoApplyResume | null;
  /** Адрес формы работодателя сейчас; `null` — такой формы у вакансии нет. */
  readonly siteForm?: (item: CandidateAutomationQueueItem) => string | null;
}

const plainTitle = (title: string): string => title.replace(/\s+/gu, ' ').trim();

/** Заголовок резюме, если в списке кандидата он один: по нему форма hh.ru узнаёт резюме. */
function uniqueTitle(snapshot: HhResumeSnapshot, resumeId: string): string | undefined {
  const title = plainTitle(snapshot.resumes.find((resume) => resume.id === resumeId)?.title ?? '');
  const same = snapshot.resumes.filter((resume) => plainTitle(resume.title) === title);
  return title && same.length === 1 && !/\p{Cc}/u.test(title) ? title : undefined;
}

class HhLane implements AutoApplyLane {
  readonly actionKind = 'hh_apply';
  readonly noTaskCode = 'hh_resumes_not_read';

  constructor(private readonly ports: AutoApplyLanePorts) {}

  refusal(candidateId: string): LaneStop | null {
    if (this.ports.actions.isKillSwitchActive('hh', candidateId)) return { code: 'automation_paused' };
    if (this.ports.isSignedOut?.(candidateId)) return { code: 'not_signed_in' };
    return this.ports.hh.getSnapshot(candidateId)?.resumes.length ? null : { code: this.noTaskCode };
  }

  check(candidateId: string, item: CandidateAutomationQueueItem, now: Date): LaneCheck {
    const { hh } = this.ports;
    const vacancyId = hhVacancyIdFromUrl(item.payload.targetUrl);
    const before = vacancyId === null ? [] : hh.attemptsFor(candidateId, vacancyId);
    // Отклик на эту вакансию уже уходил или мог уйти, хоть и рукой: сам он не повторяется.
    if (before.some(mayHaveSent)) return 'drop';
    const target = this.target(item);
    if (!target) return 'skip';
    const gate = hhApplyGate({
      snapshot: hh.getSnapshot(candidateId),
      resumeId: target.resumeId,
      recent: hh.recentAttempts(candidateId, now),
      forVacancy: before,
      now,
      automatic: true,
    });
    if (gate.ok) return 'ok';
    if (gate.refusal === 'hh_already_applied') return 'drop';
    return gate.refusal === 'hh_cooldown' || gate.refusal === 'hh_daily_limit_reached'
      ? { code: gate.refusal, until: new Date(now.getTime() + HH_COOLDOWN_MS) }
      : 'skip';
  }

  task(item: CandidateAutomationQueueItem): AutoApplyTask | null {
    const target = this.target(item);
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

  start(item: CandidateAutomationQueueItem, now: Date): void {
    const target = this.target(item);
    if (!target) throw new Error('auto_apply_target_lost');
    this.ports.hh.startAttempt(item.candidateId, {
      id: autoAttemptId(item.id),
      vacancyId: target.vacancyId,
      resumeId: target.resumeId,
      ...(item.applicationId ? { cardId: item.applicationId } : {}),
      now,
    });
  }

  finish(candidateId: string, itemId: string, result: AttemptResult): void {
    this.ports.hh.finishAttempt(candidateId, autoAttemptId(itemId), result);
  }

  confirm(candidateId: string, itemId: string, result: AttemptResult): void {
    this.ports.hh.confirmAttempt(candidateId, autoAttemptId(itemId), { ...result, failureCode: result.failureCode ?? '' });
  }

  discard(candidateId: string, itemId: string): void {
    this.ports.hh.discardAttempt(candidateId, autoAttemptId(itemId));
  }

  /** Номер вакансии и резюме hh.ru, с которым уйдёт отклик. */
  private target({ candidateId, payload }: CandidateAutomationQueueItem) {
    const vacancyId = hhVacancyIdFromUrl(payload.targetUrl);
    const stored = this.ports.hh.getSnapshot(candidateId);
    if (!vacancyId || !stored) return null;
    const snapshot = this.ports.resumeFor(stored, payload.clusterId);
    const resumeId = snapshot.selected?.id;
    return resumeId ? { vacancyId, resumeId, resumeTitle: uniqueTitle(snapshot, resumeId) } : null;
  }
}

/** Окно площадки было занято или не открылось: следующая проба не раньше. */
export const LINKEDIN_REST_MS = 60 * 60_000;
export const SITE_REST_MS = 15 * 60_000;

type RestingPlatform = 'linkedin' | 'site';

/** До какого времени площадка кандидата отдыхает; после перезапуска сервера проба будет чуть раньше. */
export class LaneRest {
  private readonly until = new Map<string, number>();
  private readonly key = (platform: RestingPlatform, candidateId: string) => `${platform}:${candidateId}`;

  start(platform: RestingPlatform, candidateId: string, now: Date): void {
    const ms = platform === 'site' ? SITE_REST_MS : LINKEDIN_REST_MS;
    this.until.set(this.key(platform, candidateId), now.getTime() + ms);
  }

  stop(platform: RestingPlatform, candidateId: string, now: Date): LaneStop | null {
    const until = this.until.get(this.key(platform, candidateId)) ?? 0;
    return until > now.getTime() ? { code: `${platform}_unavailable`, until: new Date(until) } : null;
  }
}

/** Своего учёта попыток у площадки нет: второй раз не пускает квитанция. */
abstract class ReceiptLane {
  start(): void {}
  finish(): void {}
  confirm(): void {}
  discard(): void {}
}

class LinkedinLane extends ReceiptLane implements AutoApplyLane {
  readonly actionKind = 'linkedin_easy_apply';
  readonly noTaskCode = 'linkedin_job_unknown';

  constructor(
    private readonly ports: AutoApplyLanePorts,
    private readonly rest: LaneRest,
  ) {
    super();
  }

  refusal(candidateId: string, now: Date): LaneStop | null {
    const step = linkedinStepOf(this.ports.actions, candidateId);
    if (step) return { code: step };
    if (this.ports.actions.isKillSwitchActive('linkedin', candidateId)) return { code: 'automation_paused' };
    return this.rest.stop('linkedin', candidateId, now);
  }

  /** Без своего резюме отклик ждёт в очереди: файл, который хранит LinkedIn, за кандидата не прикладываем. */
  check(_candidateId: string, item: CandidateAutomationQueueItem, now: Date): LaneCheck {
    if (!linkedinJobId(item.payload.targetUrl)) return 'drop';
    return this.task(item, now) ? 'ok' : 'skip';
  }

  task(item: CandidateAutomationQueueItem, now: Date): AutoApplyTask | null {
    const jobId = linkedinJobId(item.payload.targetUrl);
    const resume = jobId ? this.ports.ownResume?.(item, now) : null;
    if (!jobId || !resume) return null;
    return { taskId: item.id, platform: 'linkedin', vacancyId: item.payload.clusterId, jobId, resume };
  }
}

/** Форма работодателя. Сам отклик уходит только на узнанные площадки: чужая страница — дело кандидата. */
class SiteLane extends ReceiptLane implements AutoApplyLane {
  readonly actionKind = 'site_apply';
  readonly noTaskCode = 'site_form_unknown';

  constructor(
    private readonly ports: AutoApplyLanePorts,
    private readonly rest: LaneRest,
  ) {
    super();
  }

  refusal(candidateId: string, now: Date): LaneStop | null {
    if (this.ports.actions.isKillSwitchActive('site', candidateId)) return { code: 'automation_paused' };
    return this.rest.stop('site', candidateId, now);
  }

  check(_candidateId: string, item: CandidateAutomationQueueItem, now: Date): LaneCheck {
    if (!item.applicationId || !this.ports.siteForm?.(item)) return 'drop';
    return this.task(item, now) ? 'ok' : 'skip';
  }

  task(item: CandidateAutomationQueueItem, now: Date): AutoApplyTask | null {
    const { applicationId, payload } = item;
    const url = this.ports.siteForm?.(item);
    const resume = applicationId && url ? this.ports.ownResume?.(item, now) : null;
    if (!applicationId || !url || !resume) return null;
    return {
      taskId: item.id,
      platform: 'site',
      vacancyId: payload.clusterId,
      applicationId,
      url,
      company: payload.company,
      letter: payload.letterText,
      resume,
    };
  }
}

/** Причины, которые кандидат снимает сам: вошёл, прошёл проверку, сменил язык. */
const LINKEDIN_STEPS: ReadonlySet<string> = new Set([
  'linkedin_not_signed_in',
  'linkedin_captcha',
  'linkedin_not_english',
]);

/** Свой выключатель автооткликов: посты, комментарии и другие действия в LinkedIn он не трогает. */
const linkedinScope = (candidateId: string): string => `candidate:${candidateId}:linkedin_apply`;

/** Шаг, без которого автоотклик в LinkedIn не отправить; `null` — ничего не нужно. */
export function linkedinStepOf(actions: SqliteCandidateActionRepository, candidateId: string): string | null {
  const stop = actions.getKillSwitch(linkedinScope(candidateId));
  return stop?.active && stop.reason && LINKEDIN_STEPS.has(stop.reason) ? stop.reason : null;
}

/** LinkedIn ждёт шага кандидата; отклики hh.ru при этом идут дальше. */
export function askLinkedinStep(actions: SqliteCandidateActionRepository, candidateId: string, code: string): void {
  actions.setKillSwitch(linkedinScope(candidateId), true, `linkedin_${code}`);
}

/** «Продолжить»: шаг в LinkedIn сделан. Остановку LinkedIn по другой причине не снимает. */
export function resumeLinkedinStep(actions: SqliteCandidateActionRepository | undefined, candidateId: string): void {
  if (actions && linkedinStepOf(actions, candidateId)) actions.setKillSwitch(linkedinScope(candidateId), false);
}

export function createAutoApplyLanes(
  ports: AutoApplyLanePorts,
  rest: LaneRest,
): Readonly<Record<AutoApplyPlatform, AutoApplyLane>> {
  return { hh: new HhLane(ports), linkedin: new LinkedinLane(ports, rest), site: new SiteLane(ports, rest) };
}
