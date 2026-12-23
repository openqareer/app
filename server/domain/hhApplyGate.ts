import { AUTO_APPLY_PLATFORM_DAY_MAX } from '../../shared/autoApply';
import { DEFAULT_CANDIDATE_ACTION_LIMITS } from '../../shared/candidateActionPolicy';
import { HH_VPN_CHECK } from '../../shared/hhVpnCheck';
import {
  hhPlacesSingle,
  hhPlacesUnchecked,
  type HhResumeCopy,
  type HhResumeSnapshot,
} from '../../shared/hhCandidateSession';
import { hhSectionsAsRead, hhSpoiledCopyIds } from './hhSpoiledCopies';
import { HH_ATTEMPT_STALE_MS, type HhAttemptRow } from '../candidate/sqliteHhSessionRepository';
import { AUTO_APPLY_STALE_MS, isAutoAttempt } from './autoApply';

/**
 * B704: можно ли начать отклик через hh.ru от имени кандидата. Предел — тот же, что у
 * откликов в сессии кандидата (15 за сутки); в него входит каждая попытка, и неудачная тоже:
 * площадка видит каждое действие. Не входят только остановленные проверкой VPN (B868).
 */
export type HhApplyRefusal =
  | 'hh_resumes_not_read'
  | 'hh_resume_not_in_session'
  | 'hh_copy_not_ready'
  | 'hh_apply_in_progress'
  | 'hh_already_applied'
  | 'hh_daily_limit_reached'
  | 'hh_cooldown';

/**
 * После проверки «вы не робот» или неподтверждённого отклика рукой площадка получает паузу. Неясный
 * автоотклик ждёт проверки сам и других откликов не держит.
 */
export const HH_COOLDOWN_MS = 60 * 60 * 1000;

function needsRest({ id, failureCode }: HhAttemptRow): boolean {
  return failureCode === 'captcha' || (failureCode === 'no_confirmation' && !isAutoAttempt(id));
}

function coolingDown(recent: readonly HhAttemptRow[], now: Date): boolean {
  return recent.some(
    (attempt) =>
      needsRest(attempt) &&
      now.getTime() - Date.parse(attempt.finishedAt ?? attempt.startedAt) < HH_COOLDOWN_MS,
  );
}

export interface HhApplyGateInput {
  readonly snapshot: HhResumeSnapshot | null;
  readonly resumeId: string;
  readonly recent: readonly HhAttemptRow[];
  readonly forVacancy: readonly HhAttemptRow[];
  readonly now: Date;
  /** B922: автоотклик; его дневной лимит задаёт правило кандидата, здесь — только общий потолок. */
  readonly automatic?: boolean;
}

export type HhApplyGateResult =
  | { readonly ok: true; readonly remainingToday: number }
  | { readonly ok: false; readonly refusal: HhApplyRefusal };

function inProgress(attempt: HhAttemptRow, now: Date): boolean {
  // Автоотклик ждёт исхода дольше: пока он может уйти, второй на ту же вакансию не начинается.
  const stale = isAutoAttempt(attempt.id) ? AUTO_APPLY_STALE_MS : HH_ATTEMPT_STALE_MS;
  return attempt.outcome === null && now.getTime() - Date.parse(attempt.startedAt) < stale;
}

/**
 * B868: копия готова, только когда сервер читал всю её страницу, у каждого места там одна
 * версия, а мест столько же, сколько в исходном. Иначе она не готова, какой бы ни была
 * сохранённая стадия.
 */
export function hhCopyAsRead(snapshot: HhResumeSnapshot, copy: HhResumeCopy): HhResumeCopy {
  if (copy.stage !== 'ready') return copy;
  const read = copy.copyId ? hhSectionsAsRead(snapshot, copy.copyId) : undefined;
  // Без отметки о всех местах прочитано до проверки: не всё могло быть видно.
  if (read?.placesComplete !== true) return { ...copy, stage: 'hidden' };
  const source = hhSectionsAsRead(snapshot, copy.sourceId);
  // Исходное, прочитанное без проверки, могло показать не все места: сверять пока не с чем.
  if (hhPlacesUnchecked(source)) return { ...copy, stage: 'hidden' };
  // С неполным чтением исходного число мест не сверяется.
  const short =
    source !== undefined &&
    source.placesComplete !== false &&
    source.places.length !== read.places.length;
  return hhPlacesSingle(read.places) && !short ? copy : { ...copy, stage: 'hidden' };
}

export function hhApplyGate(input: HhApplyGateInput): HhApplyGateResult {
  if (!input.snapshot) return { ok: false, refusal: 'hh_resumes_not_read' };
  if (!input.snapshot.resumes.some((resume) => resume.id === input.resumeId)) {
    return { ok: false, refusal: 'hh_resume_not_in_session' };
  }
  // B787: копия под вакансию без правок или с видимостью «всем» работодателю не уходит.
  const { snapshot, resumeId } = input;
  const copies = Object.values(snapshot.copies ?? {});
  if (
    hhSpoiledCopyIds(snapshot).has(resumeId) ||
    copies.some(
      (copy) => copy.copyId === resumeId && hhCopyAsRead(snapshot, copy).stage !== 'ready',
    )
  ) {
    return { ok: false, refusal: 'hh_copy_not_ready' };
  }
  if (input.forVacancy.some((attempt) => inProgress(attempt, input.now))) {
    return { ok: false, refusal: 'hh_apply_in_progress' };
  }
  // hh.ru сам показал прежний отклик: повтор только тратит попытку.
  if (input.forVacancy.some((attempt) => attempt.failureCode === 'already_applied')) {
    return { ok: false, refusal: 'hh_already_applied' };
  }
  // Анкета после отклика тоже значит, что отклик на hh.ru ушёл.
  if (
    input.forVacancy.some(
      (attempt) => attempt.outcome === 'sent' || attempt.outcome === 'questionnaire',
    )
  ) {
    return { ok: false, refusal: 'hh_already_applied' };
  }
  if (coolingDown(input.recent, input.now)) return { ok: false, refusal: 'hh_cooldown' };
  const left = remainingAttempts(input);
  if (left <= 0) return { ok: false, refusal: 'hh_daily_limit_reached' };
  return { ok: true, remainingToday: left - 1 };
}

/** Автоотклики не съедают 15 ручных, но вместе за сутки их не больше общего потолка. */
function remainingAttempts({ recent, automatic }: HhApplyGateInput): number {
  // B868: проверку VPN hh.ru показывает вместо страницы — до вакансии попытка не дошла.
  const made = recent.filter((attempt) => attempt.failureCode !== HH_VPN_CHECK);
  const total = AUTO_APPLY_PLATFORM_DAY_MAX.hh - made.length;
  if (automatic) return total;
  const manual = made.filter((attempt) => !isAutoAttempt(attempt.id)).length;
  return Math.min(total, DEFAULT_CANDIDATE_ACTION_LIMITS.maxHhAppliesPerDay - manual);
}
