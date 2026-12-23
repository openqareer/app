import type { UserDirectory } from '../auth/userDirectory';
import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { ResumeCandidateInput } from '../domain/resumeDraft';
import { SmmAgent } from './smmAgent';
import { SmmBot } from './smmBot';
import { backgroundStep } from '../observability/backgroundSteps';
import { createSmmModel } from './smmModel';
import { SmmStore } from './smmStore';
import { createSmmTelegram, type TelegramUpdate } from './smmTelegram';

const TICK_MS = 5 * 60_000;
const BRIEF_TTL_MS = 60 * 60_000;
const BRIEF_MAX_CHARS = 2_500;
const DEFAULT_OWNER_USERNAME = 'adenisov.test';
const CHAT_ID_PATTERN = /^-?\d{1,20}$/;
const TOKEN_PATTERN = /^\d{5,15}:[A-Za-z0-9_-]{30,}$/;

export interface SmmRuntimeConfig {
  readonly token: string;
  readonly chatId: string;
  readonly openRouterKey?: string;
  readonly geminiKey?: string;
  readonly ownerUsername: string;
  readonly autopost: boolean;
}

/** Бот включается только с токеном и чатом SMM; чат владельца для оповещений — другой. */
export function readSmmConfig(env: NodeJS.ProcessEnv): SmmRuntimeConfig | null {
  const token = env.OPENQAREER_TELEGRAM_BOT_TOKEN?.trim() ?? '';
  const chatId = env.OPENQAREER_SMM_CHAT_ID?.trim() ?? '';
  if (!TOKEN_PATTERN.test(token) || !CHAT_ID_PATTERN.test(chatId)) return null;
  return {
    token,
    chatId,
    openRouterKey: env.OPENQAREER_OPENROUTER_API_KEY?.trim() || undefined,
    geminiKey: env.OPENQAREER_GEMINI_API_KEY?.trim() || undefined,
    ownerUsername: env.OPENQAREER_SMM_OWNER_USERNAME?.trim() || DEFAULT_OWNER_USERNAME,
    autopost: env.OPENQAREER_SMM_AUTOPOST === '1',
  };
}

/** Факты профиля владельца на платформе — только то, что он сам туда положил. */
export function ownerBriefFrom(resume: ResumeCandidateInput | null): string {
  if (!resume) return '';
  const lines = [
    resume.fullName ? `Имя: ${resume.fullName}` : '',
    resume.headline ? `Заголовок: ${resume.headline}` : '',
    resume.about ? `О себе: ${resume.about}` : '',
  ].filter(Boolean);
  return lines.join('\n').slice(0, BRIEF_MAX_CHARS);
}

export interface SmmRuntimeDeps {
  readonly databasePath: string;
  /** Чтение пользователей: по умолчанию SQLite на соединении помощника, при флаге PostgreSQL. */
  readonly users: (database: DatabaseSync) => UserDirectory;
  readonly config: SmmRuntimeConfig;
  readonly getResumeCandidate: (candidateId: string) => ResumeCandidateInput | null;
  readonly log: (event: string, detail?: Record<string, unknown>) => void;
}

const BRIEF_RETRY_MS = 60_000;

/**
 * Бриф владельца из его профиля; перечитывается раз в час, в фоне: агенту нужна строка сразу. Сбой чтения
 * пользователей пишется в журнал и оставляет прежний бриф, а не пустой.
 */
function cachedOwnerBrief(users: UserDirectory, deps: SmmRuntimeDeps): () => string {
  let brief = { text: '', at: 0 };
  let refreshing = false;
  const refresh = async () => {
    refreshing = true;
    try {
      const user = await users.userByUsername(deps.config.ownerUsername);
      brief = {
        text: user?.candidateId ? ownerBriefFrom(deps.getResumeCandidate(user.candidateId)) : '',
        at: Date.now(),
      };
    } catch (error) {
      deps.log('smm-owner-brief-failed', { error: error instanceof Error ? error.name : 'unknown' });
      // Прежний бриф остаётся; повтор через минуту, а не через час.
      brief = { ...brief, at: Date.now() - BRIEF_TTL_MS + BRIEF_RETRY_MS };
    } finally {
      refreshing = false;
    }
  };
  const read = (): string => {
    if (!refreshing && Date.now() - brief.at >= BRIEF_TTL_MS) void refresh();
    return brief.text;
  };
  void refresh();
  return read;
}

/** Запущенный SMM: обновления своего чата он получает с общего вебхука бота (B732). */
export interface SmmAssistant {
  readonly chatId: string;
  readonly handle: (update: unknown) => void;
  readonly stop: () => void;
}

function isTelegramUpdate(update: unknown): update is TelegramUpdate {
  return (
    typeof update === 'object' &&
    update !== null &&
    Number.isSafeInteger((update as { update_id?: unknown }).update_id)
  );
}

export function startSmmAssistant(deps: SmmRuntimeDeps): SmmAssistant {
  const database = new DatabaseSync(deps.databasePath);
  database.exec('PRAGMA journal_mode = WAL;');
  applySqliteBusyTimeout(database);
  const store = new SmmStore(database);
  const ownerBrief = cachedOwnerBrief(deps.users(database), deps);
  const model = createSmmModel({
    openRouterKey: deps.config.openRouterKey,
    geminiKey: deps.config.geminiKey,
    log: (event, detail) => deps.log(event, detail),
  });
  const agent = new SmmAgent({ store, model, ownerBrief, now: Date.now });
  const bot = new SmmBot({
    autopost: deps.config.autopost,
    store,
    agent,
    telegram: createSmmTelegram(deps.config.token),
    chatId: deps.config.chatId,
    now: Date.now,
    log: deps.log,
  });
  // B776: такт ассистента виден журналу задержек веб-процесса под своим именем.
  const timer = setInterval(() => {
    backgroundStep('web:smm-tick', () => bot.tick())
      .catch((error: unknown) =>
        deps.log('smm-tick-failed', { error: error instanceof Error ? error.name : 'unknown' }),
      );
  }, TICK_MS);
  timer.unref();
  deps.log('smm-assistant-started');
  return {
    chatId: deps.config.chatId,
    handle: (update) => {
      if (!isTelegramUpdate(update)) return;
      void bot.receive(update);
    },
    stop: () => clearInterval(timer),
  };
}
