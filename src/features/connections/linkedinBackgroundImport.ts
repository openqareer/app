import { t } from '../../../shared/i18n/t';
import { useSyncExternalStore } from 'react';
import { isTauriEnvironment } from '../../services/desktop/desktopBridge';
import {
  closeConnectorSession,
  inspectSessionPage,
  isConnectorSessionOpen,
  logConnectorDiagnostic,
  openConnectorSession,
  parkConnectorSession,
  readSessionPage,
  resizeConnectorSession,
  showConnectorSession,
  type SessionInspectionResult,
  type SessionLayout,
  type SessionPageResult,
} from './connectorSession';
import { workAreaLayout } from './connectorLayout';
import { createImportWalkSync } from './importWalkSync';
import {
  applyLinkedInImportProgress,
  type LinkedInImportProgressEvent,
} from './linkedinImportProgress';
import { startLinkedInCompanySearch } from './linkedinCompanySearch';
import { startLinkedInContactsRefresh } from './linkedinContactsRefresh';
import {
  endLinkedInProtectedRoute,
  protectedRouteFailureMessage,
  startLinkedInProtectedRoute,
} from './linkedinProtectedRoute';
import {
  createLinkedInSessionImportFlow,
  isAllowedLinkedInUrl,
  linkedinWaitingNotice,
  type DetailReadThrottle,
  type LinkedInSessionPollResult,
} from './linkedinSessionPoll';
import { sessionWaitingStage, type SessionWaitingStage } from './sessionWaitingStage';

export type LinkedInReadyCapture = Extract<LinkedInSessionPollResult, { status: 'ready' }>;

/**
 * Where the out-of-sight import stands. `needs_person`: LinkedIn asked for a
 * sign-in, a code or a captcha; the window is shown when the candidate asks.
 */
export type LinkedInBackgroundState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'opening' }
  | { readonly phase: 'needs_person'; readonly message: string }
  | { readonly phase: 'reading' }
  | { readonly phase: 'saving' }
  | { readonly phase: 'done'; readonly message: string }
  | { readonly phase: 'failed'; readonly message: string };

type Outcome = Extract<LinkedInBackgroundState, { phase: 'done' | 'failed' }>;

export interface LinkedInBackgroundImportDependencies {
  readonly prepareRoute: () => Promise<{ readonly release: () => Promise<void> }>;
  readonly isWindowOpen: () => Promise<boolean>;
  /** Opens the session window hidden, without focus. */
  readonly openOutOfSight: () => Promise<boolean>;
  /** Hides the window again once the candidate is done in it. */
  readonly park: () => Promise<void>;
  readonly close: () => Promise<void>;
  readonly inspectCurrentPage: () => Promise<SessionInspectionResult>;
  readonly readSessionPage: (url: string) => Promise<SessionPageResult>;
  /** Saves the capture; returns what the candidate is told when it is done. */
  readonly persist: (capture: LinkedInReadyCapture) => Promise<string | void>;
  readonly onState: (state: LinkedInBackgroundState) => void;
  readonly onDetailProgress?: (event: LinkedInImportProgressEvent) => void;
  readonly detailReadThrottle?: DetailReadThrottle;
  readonly pauseBetweenDetailReads?: () => Promise<void>;
  readonly waitBeforeRetry?: (attempt: number) => Promise<void>;
  /** Told once when LinkedIn never answered: the page it stopped on, as a code. */
  readonly onNoAnswer?: (page: string) => void;
  /** Settles after `ms` of real time; bounds calls that may never settle themselves. */
  readonly deadline?: (ms: number) => Promise<void>;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

const POLL_INTERVAL_MS = 750;
/** A contacts refresh or company search may hold the window; wait it out. */
const BUSY_WAIT_LIMIT_MS = 5 * 60_000;
const BUSY_POLL_MS = 2_000;
/** A page that does not settle unattended is handed to the candidate. */
const HIDDEN_PATIENCE_MS = 30_000;
const UNRECOGNISED_PATIENCE_POLLS = 8;
/** Nobody signed in: the window is closed rather than left open for ever. */
const SIGN_IN_LIMIT_MS = 15 * 60_000;
/** B968: LinkedIn has shown no page at all since the window opened. */
const FIRST_PAGE_LIMIT_MS = 2 * 60_000;
/** B968: after that, no call of the window has come back for this long. */
const STALL_LIMIT_MS = 5 * 60_000;
const STALL_CHECK_MS = 30_000;
/** A dead window must not hold the outcome, or «Повторить» would join the dead run. */
const CLOSE_LIMIT_MS = 10_000;
const PERSON_STAGES: ReadonlySet<SessionWaitingStage> = new Set(['login', 'otp', 'captcha']);
const doneMessage = () => t('Профиль из LinkedIn обновлён.');
export const linkedinBackgroundNotice = () =>
  t('Импорт LinkedIn идёт в фоне. Окно LinkedIn откроется, только если понадобится войти.');

const messages = () =>
  ({
    windowFailed: t(
      'Не удалось открыть LinkedIn в фоне. Перезапустите приложение и повторите импорт.',
    ),
    busy: t('LinkedIn сейчас занят другим чтением. Повторите импорт через несколько минут.'),
    closed: t('Окно LinkedIn закрыто, импорт не завершён. Профиль не изменился.'),
    noAnswer: t('LinkedIn не ответил. Профиль не изменился.'),
    signInTimeout: t('Вход в LinkedIn не завершён. Профиль не изменился — повторите импорт.'),
    captureFailed: t(
      'Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите импорт или загрузите PDF-экспорт.',
    ),
    saveFailed: t('Профиль LinkedIn прочитан, но сохранить его не удалось. Повторите импорт.'),
  }) as const;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs the LinkedIn profile import out of sight (owner, 30.10): the window
 * is built hidden and is never put on screen by the import itself. When
 * LinkedIn asks a person to sign in, enter a code or pass a captcha, the
 * cabinet says so and the candidate opens the window.
 * The anti-ban rules of the walk itself — pauses, page cap, 12 h interval,
 * stop on the first unanswered section — stay in the session flow.
 */
export async function runLinkedInBackgroundImport(
  dependencies: LinkedInBackgroundImportDependencies,
): Promise<Outcome> {
  const finish = (outcome: Outcome): Outcome => {
    dependencies.onState(outcome);
    return outcome;
  };
  dependencies.onState({ phase: 'opening' });
  if (!(await waitForFreeWindow(dependencies)))
    return finish({ phase: 'failed', message: messages().busy });
  let route: { readonly release: () => Promise<void> };
  try {
    route = await dependencies.prepareRoute();
  } catch (reason) {
    return finish({ phase: 'failed', message: protectedRouteFailureMessage(reason) });
  }
  try {
    const opened = await dependencies.openOutOfSight().catch(() => false);
    if (!opened) return finish({ phase: 'failed', message: messages().windowFailed });
    return finish(await pollUntilImported(dependencies));
  } finally {
    await withinLimit(dependencies, dependencies.close(), CLOSE_LIMIT_MS);
    await withinLimit(dependencies, route.release(), CLOSE_LIMIT_MS);
  }
}

/** Waits for clean-up, but not for ever: a call into a dead window may never settle. */
async function withinLimit(
  dependencies: LinkedInBackgroundImportDependencies,
  work: Promise<void>,
  limitMs: number,
): Promise<void> {
  const deadline = dependencies.deadline ?? defaultSleep;
  await Promise.race([work.catch(() => undefined), deadline(limitMs)]);
}

async function waitForFreeWindow(dependencies: LinkedInBackgroundImportDependencies) {
  const sleep = dependencies.sleep ?? defaultSleep;
  const now = dependencies.now ?? Date.now;
  const started = now();
  while (await dependencies.isWindowOpen().catch(() => false)) {
    if (now() - started >= BUSY_WAIT_LIMIT_MS) return false;
    await sleep(BUSY_POLL_MS);
  }
  return true;
}

/** Where one run stands between polls. */
interface RunProgress {
  needsPerson: boolean;
  signedIn: boolean;
  /** LinkedIn has shown a page of its own or asked for a person. */
  answered: boolean;
  /** When the window last came back from a call, on the run's clock. */
  lastActivity: number;
  /** The capture is complete: a slow save is not a silent window. */
  saving: boolean;
  /** The run is over: a late answer of the window starts nothing. */
  abandoned: boolean;
  lastUrl: string;
}

const NO_ANSWER = Symbol('no answer');

/** The first path step as a log code: no profile address, no words. */
function pageCode(url: string): string {
  try {
    return (
      new URL(url).pathname
        .split('/')[1]
        ?.replace(/[^a-z-]/giu, '')
        .slice(0, 40) || 'root'
    );
  } catch {
    return 'none';
  }
}

/** Marks the window alive whenever one of its calls settles, either way. */
function touching<T>(
  dependencies: LinkedInBackgroundImportDependencies,
  progress: RunProgress,
  call: Promise<T>,
): Promise<T> {
  return call.finally(() => {
    progress.lastActivity = (dependencies.now ?? Date.now)();
  });
}

/** A run that is over touches neither the window nor the screen again. */
function stopIfAbandoned(progress: RunProgress): void {
  if (progress.abandoned) throw new Error('linkedin_import_abandoned');
}

async function inspectAndRemember(
  dependencies: LinkedInBackgroundImportDependencies,
  progress: RunProgress,
): Promise<SessionInspectionResult> {
  const page = await touching(dependencies, progress, dependencies.inspectCurrentPage());
  stopIfAbandoned(progress);
  progress.lastUrl = page.url || progress.lastUrl;
  progress.answered ||=
    PERSON_STAGES.has(sessionWaitingStage(page)) || (page.ready && isAllowedLinkedInUrl(page.url));
  return page;
}

function createBackgroundFlow(
  dependencies: LinkedInBackgroundImportDependencies,
  progress: RunProgress,
) {
  return createLinkedInSessionImportFlow({
    inspectCurrentPage: () => inspectAndRemember(dependencies, progress),
    readSessionPage: async (url) => {
      stopIfAbandoned(progress);
      const read = await touching(dependencies, progress, dependencies.readSessionPage(url));
      stopIfAbandoned(progress);
      return read;
    },
    onDetailProgress: dependencies.onDetailProgress,
    detailReadThrottle: dependencies.detailReadThrottle,
    pauseBetweenDetailReads: dependencies.pauseBetweenDetailReads,
    waitBeforeRetry: dependencies.waitBeforeRetry,
    onAuthenticated: async () => {
      stopIfAbandoned(progress);
      progress.signedIn = true;
      if (progress.needsPerson) {
        progress.needsPerson = false;
        await dependencies.park().catch(() => undefined);
      }
      dependencies.onState({ phase: 'reading' });
    },
    onProviderDataCaptured: async () => {
      stopIfAbandoned(progress);
      await dependencies.close().catch(() => undefined);
    },
    onReady: () => undefined,
  });
}

const STALLED = Symbol('stalled');

/**
 * Ends a run whose calls never come back. Before LinkedIn shows anything the
 * limit is short; after that only a long silence ends it — a sign-in the
 * candidate is slow with keeps being polled.
 */
async function watchSilence(
  dependencies: LinkedInBackgroundImportDependencies,
  progress: RunProgress,
): Promise<typeof NO_ANSWER | typeof STALLED> {
  const deadline = dependencies.deadline ?? defaultSleep;
  const now = dependencies.now ?? Date.now;
  await deadline(FIRST_PAGE_LIMIT_MS);
  if (!progress.answered) return NO_ANSWER;
  while (!progress.abandoned) {
    await deadline(STALL_CHECK_MS);
    if (!progress.saving && now() - progress.lastActivity >= STALL_LIMIT_MS) return STALLED;
  }
  return new Promise<never>(() => undefined);
}

async function pollUntilImported(
  dependencies: LinkedInBackgroundImportDependencies,
): Promise<Outcome> {
  const progress: RunProgress = {
    needsPerson: false,
    signedIn: false,
    answered: false,
    lastActivity: (dependencies.now ?? Date.now)(),
    saving: false,
    abandoned: false,
    lastUrl: '',
  };
  const outcome = await Promise.race([
    pollPages(dependencies, progress),
    watchSilence(dependencies, progress),
  ]);
  progress.abandoned = true;
  if (outcome !== NO_ANSWER && outcome !== STALLED) return outcome;
  dependencies.onNoAnswer?.(pageCode(progress.lastUrl));
  const signedInStall = outcome === STALLED && progress.signedIn;
  const message = signedInStall ? messages().captureFailed : messages().noAnswer;
  return { phase: 'failed', message };
}

async function pollPages(
  dependencies: LinkedInBackgroundImportDependencies,
  progress: RunProgress,
): Promise<Outcome | typeof NO_ANSWER> {
  const sleep = dependencies.sleep ?? defaultSleep;
  const now = dependencies.now ?? Date.now;
  const started = now();
  const flow = createBackgroundFlow(dependencies, progress);
  let unrecognised = 0;
  while (!progress.abandoned) {
    if (!progress.signedIn && !(await dependencies.isWindowOpen().catch(() => false))) {
      return { phase: 'failed', message: messages().closed };
    }
    let result: LinkedInSessionPollResult | undefined;
    try {
      result = await flow.run();
    } catch {
      // Before sign-in a page that cannot be read yet is waited through; after
      // it, one failed capture ends the attempt (B157).
      if (progress.signedIn) return { phase: 'failed', message: messages().captureFailed };
    }
    // The section walk swallows read errors: a late one may still end 'ready'.
    if (progress.abandoned) break;
    if (result?.status === 'ready') {
      progress.saving = true;
      return save(dependencies, result);
    }
    const waited = now() - started;
    if (result) {
      unrecognised = result.stage === 'unrecognised' ? unrecognised + 1 : 0;
      progress.needsPerson ||= needsPerson(result.stage, unrecognised, waited);
      if (progress.needsPerson) {
        const notice = linkedinWaitingNotice(result.stage, unrecognised);
        dependencies.onState({ phase: 'needs_person', message: notice.text });
      }
    }
    // B968: a round that ended in an error obeys the limits too.
    if (!progress.answered && waited >= FIRST_PAGE_LIMIT_MS) return NO_ANSWER;
    if (waited >= SIGN_IN_LIMIT_MS) return { phase: 'failed', message: messages().signInTimeout };
    await sleep(POLL_INTERVAL_MS);
  }
  return NO_ANSWER;
}

function needsPerson(stage: SessionWaitingStage, unrecognised: number, waitedMs: number): boolean {
  return (
    PERSON_STAGES.has(stage) ||
    unrecognised >= UNRECOGNISED_PATIENCE_POLLS ||
    waitedMs >= HIDDEN_PATIENCE_MS
  );
}

async function save(
  dependencies: LinkedInBackgroundImportDependencies,
  capture: LinkedInReadyCapture,
): Promise<Outcome> {
  dependencies.onState({ phase: 'saving' });
  try {
    const message = await dependencies.persist(capture);
    return { phase: 'done', message: message || doneMessage() };
  } catch {
    return { phase: 'failed', message: messages().saveFailed };
  }
}

let state: LinkedInBackgroundState = { phase: 'idle' };
const listeners = new Set<() => void>();
let inFlight: Promise<Outcome> | undefined;

function publish(next: LinkedInBackgroundState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function subscribeLinkedInBackgroundImport(
  onState: (state: LinkedInBackgroundState) => void,
): () => void {
  return subscribe(() => onState(state));
}

export function useLinkedInBackgroundImport(): LinkedInBackgroundState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

/** Clears a finished run's message once the candidate has seen it. */
export function dismissLinkedInBackgroundImport(): void {
  if (state.phase === 'done' || state.phase === 'failed') publish({ phase: 'idle' });
}

/** Whether this app can read LinkedIn out of sight at all. */
export function canImportLinkedInInBackground(): boolean {
  return isTauriEnvironment();
}

/** The candidate asked for the window: it is put over the work area. */
export async function showLinkedInImportWindow(): Promise<boolean> {
  const layout = workAreaLayout(document.getElementById('career-main')) ?? FALLBACK_LAYOUT;
  await resizeConnectorSession('linkedin', layout);
  return showConnectorSession('linkedin');
}

const OUT_OF_SIGHT_GAP_PX = 4_000;
const OUT_OF_SIGHT_WIDTH_PX = 1156;
const OUT_OF_SIGHT_HEIGHT_PX = 900;
const FALLBACK_LAYOUT: SessionLayout = { x: 180, y: 140, width: 920, height: 620 };
const LINKEDIN_LOGIN_URL = 'https://www.linkedin.com/login?locale=en_US';

function outOfSightLayout(): SessionLayout {
  return {
    x: window.innerWidth + OUT_OF_SIGHT_GAP_PX,
    y: 0,
    width: OUT_OF_SIGHT_WIDTH_PX,
    height: OUT_OF_SIGHT_HEIGHT_PX,
  };
}

/**
 * Starts the out-of-sight import in the desktop shell; a second call while
 * one runs joins it. `persist` saves the capture and says what was saved.
 * Contacts and the company search follow a finished import, as before (B448).
 */
export function startLinkedInBackgroundImport(
  persist: (capture: LinkedInReadyCapture) => Promise<string | void>,
): Promise<Outcome> {
  if (inFlight) return inFlight;
  const syncWalk = createImportWalkSync();
  inFlight = runLinkedInBackgroundImport({
    prepareRoute: async () => {
      const route = await startLinkedInProtectedRoute();
      return {
        release: () => (route.tunnelActive ? endLinkedInProtectedRoute() : Promise.resolve()),
      };
    },
    isWindowOpen: () => isConnectorSessionOpen('linkedin'),
    openOutOfSight: async () =>
      (
        await openConnectorSession('linkedin', LINKEDIN_LOGIN_URL, outOfSightLayout(), {
          background: true,
        })
      ).opened,
    park: async () => {
      await parkConnectorSession('linkedin');
    },
    close: () => closeConnectorSession('linkedin'),
    inspectCurrentPage: () => inspectSessionPage('linkedin'),
    readSessionPage: (url) => readSessionPage('linkedin', url),
    persist,
    onNoAnswer: (page) => logConnectorDiagnostic('linkedin-import', 'no_answer', page),
    onState: publish,
    onDetailProgress: (event) => {
      applyLinkedInImportProgress(event);
      syncWalk(event);
    },
  })
    .then((outcome) => {
      if (outcome.phase === 'done') {
        void startLinkedInContactsRefresh(true).then(() => startLinkedInCompanySearch(true));
      }
      return outcome;
    })
    .finally(() => {
      inFlight = undefined;
    });
  return inFlight;
}
