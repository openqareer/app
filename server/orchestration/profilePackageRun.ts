import type { ProfilePackageView } from '../../shared/profilePackage';
import type { CandidateStore } from '../data/candidateStore';
import type { StoredProfilePackage } from '../data/sqliteProfilePackageRepository';
import { packageLineView, type PackageContent } from '../domain/profilePackage';
import { continueDecisions, type EarlierPackage } from '../domain/profilePackageContinuity';
import { packageCard } from '../domain/profilePackageCard';
import { buildPackageRequest } from '../domain/profilePackageRequest';
import { EMPTY_RESUME_DRAFT } from '../domain/resumeDraft';
import type { ProfilePackageComposer } from '../providers/profilePackageComposer';

/** Сборку, которую никто не ведёт, «готовлю» дольше этого не держим: кандидат может повторить. */
const PREPARING_TTL_MS = 5 * 60_000;
/** Все ступени со всеми переспросами укладываются в это время: дальше сборка зависла. */
const RUNNING_TTL_MS = 30 * 60_000;
/** Рассказ в нескольких репликах собирается в один пакет, пока он помещается во вход модели. */
const MAX_STORY_CHARS = 14_000;
const QUESTION_CHARS = 600;
/** Между внесением и ответом на вопрос кандидат может переспросить: «а зачем?». */
const ANSWER_WITHIN = 3;

type Store = Pick<
  CandidateStore,
  'getMessages' | 'getSnapshot' | 'profilePackages' | 'profileChangeLog'
>;

export interface PackageMessage {
  readonly id: string;
  readonly role: string;
  readonly content: string;
}

export interface PackageRunDeps {
  readonly store: Store;
  readonly composer: ProfilePackageComposer;
  readonly log: (event: Readonly<Record<string, unknown>>) => void;
}

/** Ещё не решённые: первый рассказ может собираться, когда приходит второй. */
const OPEN: ReadonlySet<string> = new Set(['preparing', 'proposed', 'failed']);

/** Сервер продлевает владение, пока модель отвечает: такая сборка идёт, сколько бы ни шла. */
const isRunning = ({ claimedUntil }: StoredProfilePackage): boolean =>
  claimedUntil !== undefined && Date.parse(claimedUntil) > Date.now();

const isStale = (item: StoredProfilePackage): boolean =>
  item.status === 'preparing' &&
  Date.now() - Date.parse(item.updatedAt) > (isRunning(item) ? RUNNING_TTL_MS : PREPARING_TTL_MS);

export function profilePackageView(item: StoredProfilePackage): ProfilePackageView {
  return {
    id: item.id,
    messageId: item.messageId,
    messageIds: item.content.messageIds,
    status: isStale(item) ? 'failed' : item.status,
    lines: item.content.lines.map(packageLineView),
    ...(item.content.clarify ? { clarify: item.content.clarify } : {}),
    ...(item.content.undone ? { undone: item.content.undone } : {}),
    ...(item.content.noRoom ? { noRoom: item.content.noRoom } : {}),
    ...(item.applied ? { appliedCount: item.applied.count } : {}),
  };
}

/** Пакеты правок под этими репликами. */
export function packagesUnder(
  store: Pick<Store, 'profilePackages'>,
  candidateId: string,
  messages: readonly { readonly id: string }[],
): ProfilePackageView[] {
  const shown = new Set(messages.map(({ id }) => id));
  return store.profilePackages
    .list(candidateId)
    .filter((item) => shown.has(item.messageId))
    .map(profilePackageView);
}

/** Невнесённые пакеты этой беседы: новый рассказ продолжает их, решение остаётся одно. */
function openPackages(
  store: Store,
  candidateId: string,
  messages: readonly PackageMessage[],
  messageId: string,
): StoredProfilePackage[] {
  const shown = new Set(messages.map((message) => message.id));
  return store.profilePackages
    .list(candidateId)
    .filter(
      (item) => item.messageId !== messageId && OPEN.has(item.status) && shown.has(item.messageId),
    )
    .reverse();
}

function storyOf(
  messages: readonly PackageMessage[],
  latest: PackageMessage,
  open: readonly StoredProfilePackage[],
): {
  readonly story: string;
  readonly messageIds: string[];
  readonly merged: boolean;
  readonly base: RequestBase;
} {
  const alone = { story: latest.content, messageIds: [latest.id], merged: false, base: {} };
  if (open.length === 0) return alone;
  const ids = new Set([...open.flatMap((item) => item.content.messageIds), latest.id]);
  const parts = messages.filter((message) => message.role === 'user' && ids.has(message.id));
  const story = parts.map((message) => message.content).join('\n');
  // Реплика выпала из окна беседы — прежний пакет остаётся отдельным, иначе её правки пропали бы.
  if (parts.length !== ids.size || story.length > MAX_STORY_CHARS) return alone;
  return {
    ...{ story, messageIds: parts.map((message) => message.id), merged: true },
    base: baseOf(parts, open),
  };
}

type RequestBase = Pick<Parameters<typeof buildPackageRequest>[0], 'card' | 'added' | 'replies'>;

/** Карточка, которая ждёт решения, и то, что кандидат сказал после неё. */
function baseOf(
  parts: readonly PackageMessage[],
  open: readonly StoredProfilePackage[],
): RequestBase {
  const waiting = open.filter(({ status }) => status === 'proposed');
  const told = new Set(waiting.flatMap(({ content }) => content.messageIds));
  return {
    card: packageCard(waiting.map(({ content }) => content.lines)),
    added: parts
      .filter(({ id }) => !told.has(id))
      .map(({ content }) => content)
      .join('\n'),
  };
}

/** Вопрос консультанта, на который отвечает реплика: «38 человек» без него непонятно. */
function questionBefore(messages: readonly PackageMessage[], latest: PackageMessage): string {
  const before = messages.slice(0, messages.indexOf(latest));
  const asked = before.filter((message) => message.role === 'assistant').at(-1);
  return asked?.content.slice(-QUESTION_CHARS) ?? '';
}

const ANSWERABLE: ReadonlySet<string> = new Set(['proposed', 'applied', 'reverted']);

/**
 * Пакет, чей вопрос ждёт ответа: последний в этой беседе. Ждёт пару реплик, дальше
 * кандидат говорит уже о другом.
 */
export function awaitedPackage(
  store: Pick<CandidateStore, 'profilePackages'>,
  candidateId: string,
  messages: readonly PackageMessage[],
): StoredProfilePackage | undefined {
  const said = messages.filter((message) => message.role === 'user').map(({ id }) => id);
  const latest = said.at(-1);
  const item = store.profilePackages
    .list(candidateId)
    .find(({ messageId }) => messageId !== latest && said.includes(messageId));
  if (!item?.content.clarify) return undefined;
  if (!ANSWERABLE.has(item.status)) return undefined;
  return said.length - 1 - said.indexOf(item.messageId) <= ANSWER_WITHIN ? item : undefined;
}

/** Вопрос рассказа и реплика, с которой ждём ответ; несобранный ответ и продолжение помнят их. */
function questionOf(
  open: readonly StoredProfilePackage[],
  latest: PackageMessage,
): Pick<PackageContent, 'asked' | 'answeredFrom'> & { pending: boolean } {
  const content = open.filter((item) => item.content.clarify ?? item.content.asked).at(-1)?.content;
  const asked = content?.clarify ?? content?.asked;
  const answeredFrom = content?.clarify ? latest.id : content?.answeredFrom;
  return {
    ...(asked ? { asked } : {}),
    ...(asked && answeredFrom ? { answeredFrom } : {}),
    pending: Boolean(content?.clarify),
  };
}

/** Всё, что кандидат сказал начиная с ответа на вопрос. */
function repliesFrom(messages: readonly PackageMessage[], ids: readonly string[], from?: string) {
  const said = messages.filter(({ id, role }) => role === 'user' && ids.includes(id));
  const start = said.findIndex(({ id }) => id === from);
  if (start < 0) return {};
  return {
    replies: said
      .slice(start)
      .map(({ content }) => content)
      .join('\n'),
  };
}

function requestOf(
  store: Store,
  candidateId: string,
  story: string,
  question: { readonly question: string; readonly clarified: boolean },
  base: RequestBase,
) {
  const snapshot = store.getSnapshot(candidateId);
  const today = new Date().toISOString().slice(0, 10);
  return buildPackageRequest({
    draft: snapshot.resume?.draft ?? EMPTY_RESUME_DRAFT,
    memory: store.profileChangeLog.factsForWriting(candidateId, snapshot),
    story,
    ...question,
    ...base,
    today,
  });
}

/** Из чего собирать пакет последней реплики: рассказ, вопрос перед ним и прежние пакеты. */
function planOf(store: Store, candidateId: string, messages: readonly PackageMessage[]) {
  const latest = messages.filter((message) => message.role === 'user').at(-1);
  if (!latest) return undefined;
  const waiting = openPackages(store, candidateId, messages, latest.id);
  const awaited = awaitedPackage(store, candidateId, messages);
  const open = waiting.length > 0 || !awaited ? waiting : [awaited];
  const { story, messageIds, merged, base } = storyOf(messages, latest, open);
  const { pending, ...answer } = questionOf(merged ? open : [], latest);
  const { asked, answeredFrom } = answer;
  // Ответ на вопрос из прежнего пакета без самого вопроса непонятен.
  const before = pending ? undefined : questionBefore(messages, latest);
  return {
    messageId: latest.id,
    origin: { messageIds, ...answer },
    story,
    base: { ...base, ...repliesFrom(messages, messageIds, answeredFrom) },
    question: {
      question: [asked, before].filter(Boolean).join('\n'),
      clarified: asked !== undefined,
    },
    replaces: merged ? open : [],
  };
}

/**
 * Собирает пакет правок из последней реплики. Отказ модели оставляет пакет в состоянии `failed`,
 * реплика без новых сведений не оставляет ничего; ход консультанта от этого не зависит.
 */
export async function runProfilePackage(
  deps: PackageRunDeps,
  candidateId: string,
  messages: readonly PackageMessage[],
): Promise<void> {
  const plan = planOf(deps.store, candidateId, messages);
  const id = plan && deps.store.profilePackages.start(candidateId, plan.messageId, plan.origin);
  if (!id) return;
  try {
    await composePackage(deps, candidateId, id, plan);
  } finally {
    deps.store.profilePackages.leave(id);
  }
}

async function composePackage(
  deps: PackageRunDeps,
  candidateId: string,
  id: string,
  { story, base, question, origin, replaces }: NonNullable<ReturnType<typeof planOf>>,
): Promise<void> {
  const { store } = deps;
  try {
    const composed = await deps.composer.compose(
      requestOf(store, candidateId, story, question, base),
    );
    if (!composed) {
      store.profilePackages.settle(candidateId, id, { status: 'failed' });
      deps.log({ event: 'profile-package-failed' });
      return;
    }
    const { content, ...usage } = composed;
    deps.log({ event: 'profile-package-composed', lines: content.lines.length, ...usage });
    if (content.lines.length === 0 && !content.clarify && !content.undone) {
      // Все строки отброшены проверкой — сказанное не теряем: рассказ можно собрать ещё раз.
      if (composed.refused > 0) store.profilePackages.settle(candidateId, id, { status: 'failed' });
      else store.profilePackages.discard(candidateId, id);
      return;
    }
    const ready = store.profilePackages.settle(candidateId, id, {
      status: 'proposed',
      content: decided(deps, candidateId, { ...content, ...origin }, replaces),
    });
    if (ready) replaces.forEach(({ id: replaced }) => dropMerged(store, candidateId, replaced));
  } catch (error) {
    store.profilePackages.settle(candidateId, id, { status: 'failed' });
    deps.log({
      event: 'profile-package-failed',
      reason: error instanceof Error ? error.name : 'unknown',
    });
  }
}

/** Строки нового пакета с тем, что кандидат уже решил о них в прежних. */
function decided(
  { store }: Pick<PackageRunDeps, 'store'>,
  candidateId: string,
  content: PackageContent,
  open: readonly StoredProfilePackage[],
): PackageContent {
  const earlier = currentOf(store, candidateId, open);
  const { lines, pastLines } = continueDecisions(content.lines, earlier);
  // Внесённая карточка остаётся на экране вместе со своим «Не внесено»; прочие новая заменяет.
  const told = new Set(
    open
      .filter(({ id }) => store.profilePackages.get(candidateId, id)?.status === 'applied')
      .flatMap((item) => (item.content.undone ?? []).map(({ text }) => text)),
  );
  const { undone: asked = [], ...rest } = content;
  const undone = asked.filter(({ text }) => !told.has(text));
  return {
    ...rest,
    ...(undone.length > 0 ? { undone } : {}),
    lines,
    ...(pastLines.length > 0 ? { pastLines } : {}),
  };
}

/** Кандидат внёс пакет или нажал «Не нужно». */
const DECIDED: ReadonlySet<string> = new Set(['applied', 'dismissed']);

/** Прежние пакеты, какими они стали, пока собирался новый: кандидат мог успеть решить. */
const currentOf = (
  store: Store,
  candidateId: string,
  open: readonly StoredProfilePackage[],
): EarlierPackage[] =>
  open.flatMap(({ id, status: before }) => {
    const item = store.profilePackages.get(candidateId, id);
    if (!item) return [];
    const { status, content } = item;
    const decidedMeanwhile = status !== before && DECIDED.has(status);
    return [
      {
        ...{ id, status, lines: content.lines, decidedMeanwhile },
        pastLines: [...(content.excludedLines ?? []), ...(content.pastLines ?? [])],
      },
    ];
  });

/** Беседа до реплики пакета включительно; пусто — реплики в ней больше нет. */
export function messagesOfPackage(
  store: Pick<Store, 'getMessages' | 'profilePackages'>,
  candidateId: string,
  messageId: string,
): PackageMessage[] {
  const own = new Set(store.profilePackages.conversationMessageIds(candidateId, messageId));
  const messages = store.getMessages(candidateId).filter((message) => own.has(message.id));
  return messages.slice(0, messages.findIndex((message) => message.id === messageId) + 1);
}

/** Собирает заново то, что бросил остановившийся сервер: кандидат ничего не нажимает. */
export function resumeAbandonedPackages(deps: PackageRunDeps): Promise<void>[] {
  const { store } = deps;
  store.profilePackages.keepAlive();
  return store.profilePackages.claimAbandoned().map(async ({ candidateId, packageId }) => {
    try {
      const item = store.profilePackages.get(candidateId, packageId);
      const messages = item ? messagesOfPackage(store, candidateId, item.messageId) : [];
      const plan = planOf(store, candidateId, messages);
      deps.log({ event: 'profile-package-resumed', packageId, found: plan !== undefined });
      if (plan) await composePackage(deps, candidateId, packageId, plan);
      else store.profilePackages.settle(candidateId, packageId, { status: 'failed' });
    } finally {
      store.profilePackages.leave(packageId);
    }
  });
}

/** Прежний пакет вошёл в новый, отменённый и отклонённый тоже: вернуть его рядом с новым нельзя. */
function dropMerged(store: Store, candidateId: string, id: string): void {
  const status = store.profilePackages.get(candidateId, id)?.status;
  if (status && status !== 'applied') {
    store.profilePackages.remove(candidateId, id);
  }
}

/** «Повторить» у несобранного пакета: та же реплика, сообщения берутся из беседы. */
export function canRetry(item: StoredProfilePackage): boolean {
  return item.status === 'failed' || isStale(item);
}
