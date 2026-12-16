import { beforeEach, describe, expect, it, vi } from 'vitest';
import { invokeDesktopCommand } from '../../../../services/desktop/desktopBridge';
import {
  endLinkedInProtectedRoute,
  startLinkedInProtectedRoute,
} from '../../../connections/linkedinProtectedRoute';
import { runEasyApplyInSession } from './easyApplyDesktop';

const calls: string[] = [];

vi.mock('../../../../services/desktop/desktopBridge', () => ({ invokeDesktopCommand: vi.fn() }));
vi.mock('../../../connections/linkedinProtectedRoute', () => {
  const start = vi.fn();
  const end = vi.fn();
  return {
    startLinkedInProtectedRoute: start,
    endLinkedInProtectedRoute: end,
    withLinkedInRoute: async (work: () => Promise<unknown>) => {
      await start();
      try {
        return await work();
      } finally {
        await end();
      }
    },
  };
});

const run = () => runEasyApplyInSession('42', { fields: [], answers: [], submit: false });

beforeEach(() => {
  calls.length = 0;
  vi.mocked(startLinkedInProtectedRoute).mockImplementation(async () => {
    calls.push('route');
    return { probe: null, tunnelActive: true };
  });
  vi.mocked(endLinkedInProtectedRoute).mockImplementation(async () => {
    calls.push('release');
  });
  vi.mocked(invokeDesktopCommand).mockReset();
  vi.mocked(invokeDesktopCommand).mockImplementation(async () => {
    calls.push('window');
    return { outcome: 'ready', failureCode: null, missing: 0 };
  });
});

describe('runEasyApplyInSession', () => {
  it('raises the route before the window and releases it after', async () => {
    await expect(run()).resolves.toMatchObject({ outcome: 'ready' });
    expect(calls).toEqual(['route', 'window', 'release']);
  });

  it('opens no window when the route is refused', async () => {
    vi.mocked(startLinkedInProtectedRoute).mockRejectedValue(new Error('tunnel_start_failed'));
    await expect(run()).rejects.toThrow('tunnel_start_failed');
    expect(invokeDesktopCommand).not.toHaveBeenCalled();
  });

  it('releases the route when the fill fails midway', async () => {
    vi.mocked(invokeDesktopCommand).mockRejectedValue(new Error('script_error'));
    await expect(run()).rejects.toThrow('script_error');
    expect(calls).toEqual(['route', 'release']);
  });
});
