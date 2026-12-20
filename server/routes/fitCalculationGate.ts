import { t } from '../../shared/i18n/t';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { VacancyFitInput } from '../domain/vacancyFit';
import type { RouteDeps } from './deps';
import { gateAccess } from '../billing/gateBilling';
import { sendError } from './helpers';

type GateDeps = Partial<Pick<RouteDeps, 'config' | 'billingRepository'>>;
type PairInput = Pick<VacancyFitInput, 'vacancyId' | 'profileContextHash'>;

export interface FitRefusal {
  readonly status: 402 | 429 | 503;
  readonly code: 'fit_limit_reached' | 'fit_guarded' | 'fit_busy';
  readonly message: string;
  readonly details: Readonly<Record<string, unknown>>;
}

/** Талон на единицу, списанную именно этим вызовом: `release` возвращает только её. */
export interface FitTicket {
  /** `false` — единица не вернулась (база занята): вызывающий пишет предупреждение. */
  readonly release: () => boolean;
}

const NO_TICKET: FitTicket = { release: () => true };
const NEEDS_CALCULATION = new Set(['not_requested', 'failed', 'refreshing']);

/** Ключ пары «вакансия + версия профиля»: повтор пары не считается новым расчётом. */
export const fitPairKey = (input: PairInput): string =>
  `${input.vacancyId}|${input.profileContextHash ?? ''}`;

/** `open` — ворота открыты; `unavailable` — тариф не прочитан (PostgreSQL): отказ, не Free и не разрешение. */
function ladderOf(deps: GateDeps, candidateId: string, place: string) {
  const access = gateAccess(deps, candidateId, place);
  if (access.kind === 'ready') return access.billing.ladder;
  return access.kind;
}

/** Free без безлимита: фоном не считает, процент — только по открытой карточке. */
export function countsOnOpenOnly(deps: GateDeps, candidateId: string): boolean {
  const ladder = ladderOf(deps, candidateId, 'fit_counts_on_open');
  // Тариф не прочитан: фоном не считаем, как у Free; процент открывается по карточке.
  if (ladder === 'unavailable') return true;
  if (ladder === 'open') return false;
  const account = ladder.account(candidateId, new Date().toISOString());
  return account.plan === 'free' && !account.unlimited;
}

const busy = (): FitRefusal => ({
  status: 503,
  code: 'fit_busy',
  message: t('Сейчас не получилось начать расчёт. Попробуйте ещё раз через минуту.'),
  details: {},
});

/**
 * Лестница 03.12, открытая карточка или сравнение своей вакансии: Free тратит одну из 20 ручных
 * попыток в месяц, платные тарифы — квоту расчётов подбора, и только на новую пару. Без включённого
 * биллинга ворота открыты. Занятая база — отказ, не разрешение. Сообщения без технических слов.
 */
export function admitFitCalculation(
  deps: GateDeps,
  candidateId: string,
  input: PairInput,
  state: string,
  /** Пересчёт по смене версии алгоритма (тот же профиль): попытку и квоту не тратит. */
  versionBump = false,
): { readonly refusal: FitRefusal | null; readonly ticket: FitTicket } {
  const ladder = ladderOf(deps, candidateId, 'fit_admit');
  if (ladder === 'open' || !NEEDS_CALCULATION.has(state) || (versionBump && state === 'refreshing')) {
    return { refusal: null, ticket: NO_TICKET };
  }
  if (ladder === 'unavailable') return { refusal: busy(), ticket: NO_TICKET };
  const now = new Date().toISOString();
  const account = ladder.account(candidateId, now);
  const manual = ladder.consumeManualFit(candidateId, fitPairKey(input), now, account);
  if (manual.kind === 'busy') return { refusal: busy(), ticket: NO_TICKET };
  if (manual.kind === 'exhausted') return { refusal: manualLimit(manual), ticket: NO_TICKET };
  const releaseManual = () =>
    !manual.charged || ladder.releaseManualFit(candidateId, fitPairKey(input), now);
  const paid = ladder.consumeFitCalculation(candidateId, fitPairKey(input), now, account);
  if (paid.kind === 'allowed') {
    const release = () => {
      const manualBack = releaseManual();
      const paidBack = !paid.charged || ladder.releaseFitCalculation(candidateId, fitPairKey(input), now);
      return manualBack && paidBack;
    };
    return { refusal: null, ticket: { release } };
  }
  releaseManual();
  return { refusal: paid.kind === 'busy' ? busy() : paidLimit(paid), ticket: NO_TICKET };
}

function manualLimit(manual: { limit: number; used: number; resetsAt: string }): FitRefusal {
  return {
    status: 402,
    code: 'fit_limit_reached',
    message: t('Проценты этого месяца посчитаны. Обновление — в начале следующего месяца.'),
    details: {
      limit: manual.limit,
      used: manual.used,
      resetsAt: manual.resetsAt,
      upgradePlan: 'basic',
    },
  };
}

function paidLimit(paid: {
  kind: 'exhausted' | 'guarded';
  limit: number;
  used: number;
  resetsAt: string;
}): FitRefusal {
  const guarded = paid.kind === 'guarded';
  return {
    status: guarded ? 429 : 402,
    code: guarded ? 'fit_guarded' : 'fit_limit_reached',
    message: t('Проценты этого периода посчитаны. Обновление — в начале следующего периода.'),
    details: { limit: paid.limit, used: paid.used, resetsAt: paid.resetsAt },
  };
}

/**
 * Фоновый подбор (страница, догрузка, фоновый проход). Free автоматически не считает. Платные тарифы
 * тратят квоту на новую пару; системный пересчёт после смены версии алгоритма (`system`) квоту не
 * списывает. `null` — расчёт не ставим (в том числе при занятой базе); иначе талон для отката.
 */
export function admitBackgroundFit(
  deps: GateDeps,
  candidateId: string,
  input: PairInput,
  mode: 'charge' | 'system' = 'charge',
): FitTicket | null {
  const ladder = ladderOf(deps, candidateId, 'fit_background');
  if (ladder === 'open') return NO_TICKET;
  // Тариф не прочитан: проход пропускается без записи, повторится в следующий раз.
  if (ladder === 'unavailable') return null;
  const now = new Date().toISOString();
  const account = ladder.account(candidateId, now);
  if (account.plan === 'free' && !account.unlimited) return null;
  if (mode === 'system') return NO_TICKET;
  const result = ladder.consumeFitCalculation(candidateId, fitPairKey(input), now, account);
  if (result.kind !== 'allowed') return null;
  if (!result.charged) return NO_TICKET;
  return { release: () => ladder.releaseFitCalculation(candidateId, fitPairKey(input), now) };
}

export interface FitBatch<T> {
  /** Пары, которые можно ставить в очередь. */
  readonly admitted: readonly T[];
  /** Вернуть единицы допущенных, но не поставленных пар; списанные не этим вызовом не трогает. */
  readonly releaseUnqueued: (queued: ReadonlySet<string>) => void;
}

/** Страница пар за одну транзакцию: какие из них можно ставить в очередь (платные тарифы). */
export function admitBackgroundBatch<T extends PairInput>(
  deps: GateDeps,
  candidateId: string,
  inputs: readonly T[],
): FitBatch<T> {
  const ladder = ladderOf(deps, candidateId, 'fit_batch');
  if (ladder === 'open') return { admitted: inputs, releaseUnqueued: () => undefined };
  if (ladder === 'unavailable') return { admitted: [], releaseUnqueued: () => undefined };
  const now = new Date().toISOString();
  const account = ladder.account(candidateId, now);
  if (account.plan === 'free' && !account.unlimited)
    return { admitted: [], releaseUnqueued: () => undefined };
  const batch = ladder.consumeFitCalculations(candidateId, inputs.map(fitPairKey), now, account);
  return {
    admitted: inputs.filter((input) => batch.allowed.has(fitPairKey(input))),
    releaseUnqueued: (queued) => {
      for (const key of batch.charged) {
        if (!queued.has(key)) ladder.releaseFitCalculation(candidateId, key, now);
      }
    },
  };
}

/** Ставит расчёт и возвращает единицу, если постановка сорвалась: исключение или статус `failed`. */
export function enqueueTicketed<T>(ticket: FitTicket, enqueue: () => T): T {
  try {
    const queued = enqueue();
    if ((queued as { status?: string } | null | undefined)?.status === 'failed') ticket.release();
    return queued;
  } catch (error) {
    ticket.release();
    throw error;
  }
}

export function sendFitRefusal(reply: FastifyReply, request: FastifyRequest, refusal: FitRefusal) {
  return sendError(
    reply,
    request,
    refusal.status,
    refusal.code,
    refusal.message,
    false,
    undefined,
    {
      ...refusal.details,
    },
  );
}
