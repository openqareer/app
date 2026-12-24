import { randomUUID } from 'node:crypto';
import type { ApplicationChatSync } from '../../shared/applicationChat';
import { CAPABILITY_CONSENT_CURRENT_VERSION } from '../../src/features/legal/capabilityConsents';
import type { QueuedAutoReply } from '../candidate/sqliteAutoReplyRepository';
import { profileWorkplaces } from '../candidate/profileWorkplaces';
import { planAutoReply, type AutoReplyFacts } from '../domain/autoReply';
import type { ChatDeps, Signed } from './applicationChatRoutes';
import { hhChatKey } from './hhChatForm';

/** B947: ответы по поручению «Отвечать работодателям». Выключено, пока кандидат сам не поручит. */
const FRESH_MS = 7 * 24 * 60 * 60 * 1000;
const PER_CHAT_PER_DAY = 3;

const consented = (deps: ChatDeps, candidateId: string): boolean =>
  deps.capabilityConsentStore?.hasConsentVersion(
    candidateId,
    'employer_replies',
    CAPABILITY_CONSENT_CURRENT_VERSION.employer_replies,
  ) ?? false;

function facts(deps: ChatDeps, candidateId: string): AutoReplyFacts {
  const resume = deps.candidateStore.getResumeCandidate(candidateId);
  const contact = resume?.contact;
  const snapshot = deps.candidateStore.getSnapshot(candidateId);
  return {
    email: contact?.email,
    phone: contact?.phone,
    languages: snapshot.resume?.draft.languages ?? [],
    experience: profileWorkplaces(snapshot),
    statements: [resume?.headline, resume?.about].filter((text): text is string => Boolean(text)),
    now: new Date(),
  };
}

/** Чат прочитан: если на всё спрошенное есть точный ответ, он встаёт в очередь приложения. */
export function queueAutoReply(
  deps: ChatDeps,
  who: Signed,
  history: ApplicationChatSync['history'],
): void {
  const { candidateId, applicationId } = who;
  if (!history || history.closed || !consented(deps, candidateId)) return;
  const plan = planAutoReply(history.messages, facts(deps, candidateId));
  if (!plan || Date.now() - Date.parse(plan.askedAt) > FRESH_MS) return;
  if (deps.auto.has(candidateId, applicationId, plan.askedAt)) return;
  const now = new Date();
  // Прежний ответ кандидата (в пути или не ушедший) не заменяется.
  const busy = deps.requests
    .forApplication(candidateId, applicationId, now)
    .some((request) => request.kind === 'reply');
  if (busy) return;
  const { answers } = plan;
  if (!deps.auto.withinLimits(candidateId, applicationId, answers, PER_CHAT_PER_DAY, now)) return;
  const id = randomUUID();
  deps.auto.add(candidateId, applicationId, id, plan);
  deps.requests.enqueue(candidateId, applicationId, 'reply', plan.text, now, id);
}

/** Поручение действует и никто не написал после того, как ответ был составлен. */
export function autoReplyAllowed(
  deps: ChatDeps,
  candidateId: string,
  auto: QueuedAutoReply,
): boolean {
  const chat = deps.chats.get(candidateId, auto.applicationId);
  if (!consented(deps, candidateId) || !chat || chat.closed) return false;
  return !chat.messages.some((message) => message.sentAt > auto.seenUntil);
}

/** Снятое поручение убирает и то, что ждёт отправки. */
export function withdrawRevoked(deps: ChatDeps, who: Signed): void {
  if (consented(deps, who.candidateId)) return;
  const now = new Date();
  for (const request of deps.requests.forApplication(who.candidateId, who.applicationId, now)) {
    if (deps.auto.byRequest(who.candidateId, request.id)) {
      deps.requests.remove(who.candidateId, request.id);
    }
  }
}

export function noteAutoSent(
  deps: ChatDeps,
  candidateId: string,
  requestId: string,
  applicationId: string,
  now: Date,
): void {
  if (deps.auto.markSent(candidateId, requestId, now)) {
    deps.forms.markSubmitted(candidateId, hhChatKey(applicationId), now.toISOString());
  }
}
