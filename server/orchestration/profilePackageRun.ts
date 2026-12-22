import type { ProfilePackageView } from '../../shared/profilePackage';
import type { CandidateStore } from '../data/candidateStore';
import type { StoredProfilePackage } from '../data/sqliteProfilePackageRepository';
import { packageLineView } from '../domain/profilePackage';
import { buildPackageRequest } from '../domain/profilePackageRequest';
import { EMPTY_RESUME_DRAFT } from '../domain/resumeDraft';
import type { ProfilePackageComposer } from '../providers/profilePackageComposer';

/** Выкатка или сбой обрывает сборку: дольше этого «готовлю» не держим, кандидат может повторить. */
const PREPARING_TTL_MS = 5 * 60_000;
/** Рассказ в нескольких репликах собирается в один пакет, пока он помещается во вход модели. */
const MAX_STORY_CHARS = 14_000;
const QUESTION_CHARS = 600;

type Store = Pick<CandidateStore, 'getSnapshot' | 'profilePackages'>;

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

const isStale = (item: StoredProfilePackage): boolean =>
  item.status === 'preparing' && Date.now() - Date.parse(item.updatedAt) > PREPARING_TTL_MS;

export function profilePackageView(item: StoredProfilePackage): ProfilePackageView {
  return {
    id: item.id,
    messageId: item.messageId,
    status: isStale(item) ? 'failed' : item.status,
    lines: item.content.lines.map(packageLineView),
    ...(item.applied ? { appliedCount: item.applied.count } : {}),
  };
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
): { readonly story: string; readonly messageIds: string[]; readonly merged: boolean } {
  const alone = { story: latest.content, messageIds: [latest.id], merged: false };
  if (open.length === 0) return alone;
  const ids = new Set([...open.flatMap((item) => item.content.messageIds), latest.id]);
  const parts = messages.filter((message) => message.role === 'user' && ids.has(message.id));
  const story = parts.map((message) => message.content).join('\n');
  // Реплика выпала из окна беседы — прежний пакет остаётся отдельным, иначе её правки пропали бы.
  if (parts.length !== ids.size || story.length > MAX_STORY_CHARS) return alone;
  return { story, messageIds: parts.map((message) => message.id), merged: true };
}

/** Вопрос консультанта, на который отвечает реплика: «38 человек» без него непонятно. */
function questionBefore(messages: readonly PackageMessage[], latest: PackageMessage): string {
  const before = messages.slice(0, messages.indexOf(latest));
  const asked = before.filter((message) => message.role === 'assistant').at(-1);
  return asked?.content.slice(-QUESTION_CHARS) ?? '';
}

function requestOf(store: Store, candidateId: string, story: string, question: string) {
  const { resume, memory } = store.getSnapshot(candidateId);
  const today = new Date().toISOString().slice(0, 10);
  return buildPackageRequest({
    draft: resume?.draft ?? EMPTY_RESUME_DRAFT,
    memory,
    story,
    question,
    today,
  });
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
  const latest = messages.filter((message) => message.role === 'user').at(-1);
  if (!latest) return;
  const { store } = deps;
  const open = openPackages(store, candidateId, messages, latest.id);
  const { story, messageIds, merged } = storyOf(messages, latest, open);
  const id = store.profilePackages.start(candidateId, latest.id, messageIds);
  if (!id) return;
  try {
    const question = questionBefore(messages, latest);
    const composed = await deps.composer.compose(requestOf(store, candidateId, story, question));
    if (!composed) {
      store.profilePackages.update(candidateId, id, 'preparing', { status: 'failed' });
      deps.log({ event: 'profile-package-failed' });
      return;
    }
    const { content, ...usage } = composed;
    deps.log({ event: 'profile-package-composed', lines: content.lines.length, ...usage });
    if (content.lines.length === 0) {
      // Все строки отброшены проверкой — сказанное не теряем: рассказ можно собрать ещё раз.
      if (composed.refused > 0)
        store.profilePackages.update(candidateId, id, 'preparing', { status: 'failed' });
      else store.profilePackages.remove(candidateId, id);
      return;
    }
    const ready = store.profilePackages.update(candidateId, id, 'preparing', {
      status: 'proposed',
      content: { ...content, messageIds },
    });
    if (ready && merged) open.forEach((item) => dropOpen(store, candidateId, item.id));
  } catch (error) {
    store.profilePackages.update(candidateId, id, 'preparing', { status: 'failed' });
    deps.log({
      event: 'profile-package-failed',
      reason: error instanceof Error ? error.name : 'unknown',
    });
  }
}

/** Прежний пакет вошёл в новый; внесённый за время сборки остаётся. */
function dropOpen(store: Store, candidateId: string, id: string): void {
  if (OPEN.has(store.profilePackages.get(candidateId, id)?.status ?? '')) {
    store.profilePackages.remove(candidateId, id);
  }
}

/** «Повторить» у несобранного пакета: та же реплика, сообщения берутся из беседы. */
export function canRetry(item: StoredProfilePackage): boolean {
  return item.status === 'failed' || isStale(item);
}
