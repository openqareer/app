import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ProtectedRouteError,
  endLinkedInProtectedRoute,
  resetProtectedRouteForTests,
  startLinkedInProtectedRoute,
  withLinkedInRoute,
} from './linkedinProtectedRoute';

// The app holds a LinkedIn window the person was never shown.
vi.mock('./connectorSession', () => ({
  isConnectorSessionOpen: vi.fn(async () => true),
  isConnectorSessionOnScreen: vi.fn(async () => false),
}));

const blocked = {
  linkedin: { platform: 'linkedin', target_url: 'https://www.linkedin.com', accessible: false },
} as never;

function world() {
  const calls: string[] = [];
  let running = false;
  let windowOpen = false;
  return {
    calls,
    openWindow: () => (windowOpen = true),
    closeWindow: () => (windowOpen = false),
    start: {
      probeNetwork: vi.fn().mockResolvedValue(blocked),
      fetchBootstrap: vi.fn(async () => new Response(JSON.stringify({ data: {} }))),
      startTunnel: vi.fn(async () => {
        calls.push('start');
        running = true;
        return { state: 'running' } as never;
      }),
      tunnelStatus: vi.fn(async () => ({ state: running ? 'running' : 'stopped' }) as never),
    },
    end: {
      stopTunnel: vi.fn(async () => {
        calls.push('stop');
        running = false;
        return null;
      }),
      isWindowOnScreen: vi.fn(async () => windowOpen),
    },
  };
}

beforeEach(() => {
  resetProtectedRouteForTests();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe('the route shared by LinkedIn operations', () => {
  it('two users raise it once and only the last one stops it', async () => {
    const w = world();
    await Promise.all([startLinkedInProtectedRoute(w.start), startLinkedInProtectedRoute(w.start)]);
    expect(w.calls).toEqual(['start']);
    await endLinkedInProtectedRoute(w.end);
    expect(w.calls).toEqual(['start']);
    await endLinkedInProtectedRoute(w.end);
    expect(w.calls).toEqual(['start', 'stop']);
  });

  it('stays up while the LinkedIn window is open and ends after it closes', async () => {
    const w = world();
    w.openWindow();
    await startLinkedInProtectedRoute(w.start);
    await endLinkedInProtectedRoute(w.end);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(w.calls).toEqual(['start']);
    w.closeWindow();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(w.calls).toEqual(['start', 'stop']);
  });

  it('a new user of a route kept for the window does not restart it', async () => {
    const w = world();
    w.openWindow();
    await startLinkedInProtectedRoute(w.start);
    await endLinkedInProtectedRoute(w.end);
    await startLinkedInProtectedRoute(w.start);
    w.closeWindow();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(w.calls).toEqual(['start']);
    await endLinkedInProtectedRoute(w.end);
    expect(w.calls).toEqual(['start', 'stop']);
  });

  it('a hidden window does not keep the route: one stop, no timer', async () => {
    const w = world();
    await startLinkedInProtectedRoute(w.start);
    await endLinkedInProtectedRoute({ stopTunnel: w.end.stopTunnel });
    expect(w.end.stopTunnel).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('runs route, work and release in order, also when the work fails', async () => {
    const w = world();
    await expect(
      withLinkedInRoute(
        async () => {
          w.calls.push('window');
          throw new Error('boom');
        },
        { ...w.start, ...w.end },
      ),
    ).rejects.toThrow('boom');
    expect(w.calls).toEqual(['start', 'window', 'stop']);
  });

  it('does not run the work when the route is refused', async () => {
    const w = world();
    w.start.startTunnel.mockRejectedValue(new Error('no_sidecar'));
    const work = vi.fn();
    await expect(withLinkedInRoute(work, { ...w.start, ...w.end })).rejects.toEqual(
      new ProtectedRouteError('tunnel_start_failed'),
    );
    expect(work).not.toHaveBeenCalled();
    expect(w.end.stopTunnel).not.toHaveBeenCalled();
  });
});
