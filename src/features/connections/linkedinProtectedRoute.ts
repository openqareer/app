import { t } from '../../../shared/i18n/t';
import {
  getTunnelStatus,
  probeNetworkStatus,
  startTunnel,
  stopTunnel,
  type NetworkEnvironmentStatus,
  type PlatformProbeResult,
  type TunnelConfig,
  type TunnelStatusReport,
} from '../../services/desktop/desktopBridge';
import { apiFetch } from '../coach/apiClient';
import { isConnectorSessionOnScreen } from './connectorSession';

export type ProtectedRouteErrorCode =
  'session_expired' | 'bootstrap_unavailable' | 'bootstrap_invalid' | 'tunnel_start_failed';

/**
 * Says which boundary refused, in the candidate's words. One sentence for four
 * different failures ("маршрут не запустился") sent the owner restarting the
 * app for a problem that was never in the app (B157).
 */
export function protectedRouteFailureMessage(reason: unknown): string {
  const code = reason instanceof ProtectedRouteError ? reason.code : undefined;
  switch (code) {
    case 'bootstrap_unavailable':
      return t(
        'Сервер OpenQareer сейчас не выдаёт доступ к защищённому маршруту LinkedIn. Повторите через минуту или загрузите PDF-экспорт профиля.',
      );
    case 'bootstrap_invalid':
      return t(
        'Ответ сервера о защищённом маршруте LinkedIn не распознан. Обновите приложение до свежей версии или загрузите PDF-экспорт профиля.',
      );
    case 'tunnel_start_failed':
      return t(
        'Защищённый EU-маршрут LinkedIn не поднялся на этом компьютере. Проверьте сеть и повторите попытку или загрузите PDF-экспорт профиля.',
      );
    default:
      return t(
        'Подключиться к LinkedIn не удалось до открытия окна входа. Повторите попытку или загрузите PDF-экспорт профиля.',
      );
  }
}

export class ProtectedRouteError extends Error {
  constructor(readonly code: ProtectedRouteErrorCode) {
    super(code);
    this.name = 'ProtectedRouteError';
  }
}

interface ProtectedRouteDependencies {
  readonly probeNetwork?: () => Promise<NetworkEnvironmentStatus | null>;
  readonly fetchBootstrap?: () => Promise<Response>;
  readonly startTunnel?: (config: TunnelConfig) => Promise<TunnelStatusReport>;
  readonly tunnelStatus?: () => Promise<TunnelStatusReport | null>;
}

interface ProtectedRouteEndDependencies {
  readonly stopTunnel?: () => Promise<TunnelStatusReport | null>;
  readonly isWindowOnScreen?: () => Promise<boolean>;
}

/**
 * One tunnel serves every LinkedIn operation of the app (B868): each raise is
 * counted, a second user joins the running sidecar instead of restarting it,
 * and the last release stops it — but not under a LinkedIn window the person has
 * on screen: it may hold an unsent application. A hidden window keeps nothing,
 * the next operation rebuilds it for its own route.
 */
const WINDOW_CHECK_MS = 5_000;
let holders = 0;
let raised = false;
let windowWatch: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();

function inTurn<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task);
  queue = run.catch(() => undefined);
  return run;
}

export function resetProtectedRouteForTests(): void {
  clearTimeout(windowWatch);
  windowWatch = undefined;
  holders = 0;
  raised = false;
  queue = Promise.resolve();
}

async function stopUnlessWindowOpen(dependencies: ProtectedRouteEndDependencies): Promise<void> {
  const isWindowOnScreen =
    dependencies.isWindowOnScreen ?? (() => isConnectorSessionOnScreen('linkedin'));
  if (await isWindowOnScreen().catch(() => false)) {
    watchWindow(dependencies);
    return;
  }
  raised = false;
  try {
    await (dependencies.stopTunnel ?? stopTunnel)();
  } catch {
    // Nothing the candidate can act on: the session is closing either way.
  }
}

function watchWindow(dependencies: ProtectedRouteEndDependencies): void {
  if (windowWatch) return;
  windowWatch = setTimeout(() => {
    windowWatch = undefined;
    void inTurn(async () => {
      if (holders === 0) await stopUnlessWindowOpen(dependencies);
    });
  }, WINDOW_CHECK_MS);
}

/**
 * Releases the protected route raised for a sign-in session. `startTunnel` had
 * no counterpart, so a tunnel opened for LinkedIn outlived the session that
 * needed it and only ended with the application (PRB-010). Closing a session is
 * never allowed to fail because the tunnel refused to stop.
 */
export function endLinkedInProtectedRoute(
  dependencies: ProtectedRouteEndDependencies = {},
): Promise<void> {
  return inTurn(async () => {
    holders = Math.max(0, holders - 1);
    if (holders === 0) await stopUnlessWindowOpen(dependencies);
  });
}

/** Route, work, release — the work does not start when the route is refused. */
export async function withLinkedInRoute<T>(
  work: () => Promise<T>,
  dependencies: ProtectedRouteDependencies & ProtectedRouteEndDependencies = {},
): Promise<T> {
  const route = await startLinkedInProtectedRoute(dependencies);
  try {
    return await work();
  } finally {
    if (route.tunnelActive) await endLinkedInProtectedRoute(dependencies);
  }
}

export interface ProtectedRouteResult {
  /** `null` when the route was never measured — unknown, not reachable. */
  readonly probe: PlatformProbeResult | null;
  readonly tunnelActive: boolean;
}

/**
 * Resolves the complete protected-route boundary: current direct reachability,
 * an authenticated candidate-scoped bootstrap, and a sidecar status that was
 * earned by its live proxy probe. A 401 is an account-session failure, not a
 * tunnel failure, and callers must never collapse those two states again.
 *
 * An absent measurement is not a working direct route: when the probe reports
 * nothing, the protected route is raised instead of shortcutting past it (B167).
 */
export function startLinkedInProtectedRoute(
  dependencies: ProtectedRouteDependencies = {},
): Promise<ProtectedRouteResult> {
  return inTurn(async () => {
    if (raised) {
      const status = await (dependencies.tunnelStatus ?? getTunnelStatus)();
      if (status?.state === 'running') {
        holders += 1;
        return { probe: null, tunnelActive: true };
      }
    }
    const result = await raiseRoute(dependencies);
    if (result.tunnelActive) {
      raised = true;
      holders += 1;
    }
    return result;
  });
}

async function raiseRoute(dependencies: ProtectedRouteDependencies): Promise<ProtectedRouteResult> {
  const probe = await (dependencies.probeNetwork ?? probeNetworkStatus)();
  if (probe?.linkedin.accessible) {
    return { probe: probe.linkedin, tunnelActive: false };
  }

  const response = await (
    dependencies.fetchBootstrap ?? (() => apiFetch('/api/v1/candidate/desktop-tunnel'))
  )();
  if (response.status === 401) {
    throw new ProtectedRouteError('session_expired');
  }
  if (!response.ok) {
    throw new ProtectedRouteError('bootstrap_unavailable');
  }

  let payload: { data?: TunnelConfig };
  try {
    payload = (await response.json()) as { data?: TunnelConfig };
  } catch {
    throw new ProtectedRouteError('bootstrap_invalid');
  }
  if (!payload.data) {
    throw new ProtectedRouteError('bootstrap_invalid');
  }

  let tunnel: TunnelStatusReport;
  try {
    tunnel = await (dependencies.startTunnel ?? startTunnel)(payload.data);
  } catch {
    throw new ProtectedRouteError('tunnel_start_failed');
  }
  if (tunnel.state !== 'running') {
    throw new ProtectedRouteError('tunnel_start_failed');
  }
  return { probe: probe?.linkedin ?? null, tunnelActive: true };
}
