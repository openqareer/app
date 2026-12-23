import type {
  ConsultantConversationDetail,
  ConsultantConversationSummary,
} from '../../../../server/data/candidateStore';
import type { CoachTurnStage } from '../../coach/coachApi';
import {
  apiFetch,
  malformedResponseError,
  readData,
  readDataObject,
  throwApiError,
} from '../../coach/apiClient';
import {
  PROFILE_PACKAGE_TEXT_MAX,
  type ProfilePackageDecision,
  type ProfilePackageView,
} from '../../../../shared/profilePackage';
import { readPackages, type PackageDraft } from './packageModel';
import { readReplies, type ConsultantReplyExtras } from './replyModel';

export type { ConsultantConversationDetail, ConsultantConversationSummary };

export interface ConversationPage {
  readonly items: readonly ConsultantConversationSummary[];
  /** Есть — у списка есть продолжение. */
  readonly nextCursor: string | null;
}

const HISTORY_URL = '/api/v1/candidate/consultant-history';

/** Порция прошлых разговоров (сервер отдаёт по 20, последние сверху). */
export async function fetchConversationPage(cursor?: string): Promise<ConversationPage> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  const response = await apiFetch(`${HISTORY_URL}${query}`);
  if (!response.ok) await throwApiError(response);
  const body = (await response.json().catch(() => null)) as {
    data?: unknown;
    meta?: { nextCursor?: unknown };
  } | null;
  if (!body || !Array.isArray(body.data)) throw malformedResponseError();
  const nextCursor = body.meta?.nextCursor;
  return {
    items: body.data as ConsultantConversationSummary[],
    nextCursor: typeof nextCursor === 'string' && nextCursor ? nextCursor : null,
  };
}

/** Прошлый разговор и карточки правок под его рассказами. */
export interface PastConversation extends ConsultantConversationDetail {
  readonly packages: readonly ProfilePackageView[];
}

export async function fetchConversation(id: string): Promise<PastConversation> {
  const response = await apiFetch(`${HISTORY_URL}/${encodeURIComponent(id)}`);
  const detail = await readDataObject<ConsultantConversationDetail & { packages?: unknown }>(
    response,
  );
  return { ...checkedDetail(detail), packages: readPackages(detail.packages) };
}

const CONSULTANT_URL = '/api/v1/candidate/consultant';

function checkedDetail(detail: ConsultantConversationDetail): ConsultantConversationDetail {
  if (!Array.isArray(detail.messages)) throw malformedResponseError();
  return detail;
}

/** Открытый разговор и действия со ссылками под его ответами. */
export interface CurrentConversation extends ConsultantConversationDetail {
  readonly replies: readonly ConsultantReplyExtras[];
  /** Фоновый разбор ответа ещё идёт: действия под ним придут позже. */
  readonly analysisPending: boolean;
  /** B930: пакеты правок профиля под рассказами этого разговора. */
  readonly packages: readonly ProfilePackageView[];
}

/** Открытый разговор раздела (B688); `null` — разговор ещё не начат. */
export async function fetchCurrentConversation(
  stage: CoachTurnStage,
): Promise<CurrentConversation | null> {
  const response = await apiFetch(`${CONSULTANT_URL}/current?stage=${encodeURIComponent(stage)}`);
  const detail = await readData<
    | (ConsultantConversationDetail & {
        replies?: unknown;
        analysisPending?: unknown;
        packages?: unknown;
      })
    | null
  >(response);
  return detail === null
    ? null
    : {
        ...checkedDetail(detail),
        replies: readReplies(detail.replies),
        analysisPending: detail.analysisPending === true,
        packages: readPackages(detail.packages),
      };
}

/** «Новый разговор»: открытый разговор уходит в «Все разговоры». */
export async function closeCurrentConversation(): Promise<void> {
  const response = await apiFetch(`${CONSULTANT_URL}/current/close`, { method: 'POST' });
  if (!response.ok) await throwApiError(response);
}

/** Продолжить закрытый разговор: он снова открыт, текущий закрыт. */
export async function resumeConversation(id: string): Promise<ConsultantConversationDetail> {
  const response = await apiFetch(
    `${CONSULTANT_URL}/conversations/${encodeURIComponent(id)}/resume`,
    { method: 'POST' },
  );
  return checkedDetail(await readDataObject<ConsultantConversationDetail>(response));
}

/** «Верно»: запись подтверждена и стоит в истории профиля, где её можно вернуть. */
export async function confirmFact(memoryId: string): Promise<void> {
  const response = await apiFetch(
    `${CONSULTANT_URL}/facts/${encodeURIComponent(memoryId)}/confirm`,
    { method: 'POST' },
  );
  if (!response.ok) await throwApiError(response);
}

export type PackageAction = 'apply' | 'dismiss' | 'restore' | 'revert' | 'retry';

/** Решение по пакету правок; в ответ приходит его новое состояние. */
export async function actOnPackage(
  id: string,
  action: PackageAction,
  decision?: ProfilePackageDecision,
  /** Из прошлого разговора: он остаётся прошлым. */
  from?: 'history',
): Promise<ProfilePackageView | null> {
  const response = await apiFetch(
    `${CONSULTANT_URL}/packages/${encodeURIComponent(id)}/${action}${from ? `?from=${from}` : ''}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(decision ?? {}),
    },
  );
  return readPackages([await readData<unknown>(response)])[0] ?? null;
}

/** Больше этого браузер не дошлёт после закрытия страницы; кириллица занимает два байта. */
const KEEPALIVE_CHARS = 20_000;
const SAVE_TIMEOUT_MS = 10_000;

/** Выбор кандидата в невнесённом пакете, целиком: последний и остаётся. */
export async function savePackageDraft(id: string, draft: PackageDraft): Promise<void> {
  // Слишком длинный текст сервер не примет: остальной выбор из-за него не теряется.
  const edits = [...draft.edits]
    .filter(([, text]) => text.length <= PROFILE_PACKAGE_TEXT_MAX)
    .map(([lineId, text]) => ({ id: lineId, text }));
  const body = JSON.stringify({ excluded: [...draft.excluded], edits });
  const response = await apiFetch(`${CONSULTANT_URL}/packages/${encodeURIComponent(id)}/draft`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
    keepalive: body.length < KEEPALIVE_CHARS,
  });
  if (!response.ok) await throwApiError(response);
}
