import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  invokeDesktopCommand,
  isTauriEnvironment,
} from '../../../../services/desktop/desktopBridge';
import { getConnections } from '../../../coach/coachApi';
import { openConnectorSession } from '../../../connections/connectorSession';
import {
  applyFailure,
  applyLinkedinAbout,
  readLinkedinApplyTarget,
  showLinkedinToCandidate,
} from './linkedinApply';

vi.mock('../../../../services/desktop/desktopBridge', () => ({
  invokeDesktopCommand: vi.fn(),
  isTauriEnvironment: vi.fn(),
}));
vi.mock('../../../coach/coachApi', () => ({ getConnections: vi.fn() }));
vi.mock('../../../connections/connectorSession', () => ({
  openConnectorSession: vi.fn(),
  logConnectorDiagnostic: vi.fn(),
}));
const route = vi.hoisted(() => ({ calls: [] as string[], refuse: false }));
vi.mock('../../../connections/linkedinProtectedRoute', () => ({
  withLinkedInRoute: async (work: () => Promise<unknown>) => {
    if (route.refuse) throw new Error('tunnel_start_failed');
    route.calls.push('route');
    try {
      return await work();
    } finally {
      route.calls.push('release');
    }
  },
}));

const connected = (account: string | null) =>
  [{ platform: 'linkedin', status: 'connected', account }] as never;
const input = { profile: 'ivan', text: 'Стало', was: 'Было' };

beforeEach(() => {
  vi.clearAllMocks();
  route.calls.length = 0;
  route.refuse = false;
  vi.mocked(isTauriEnvironment).mockReturnValue(true);
});

describe('readLinkedinApplyTarget', () => {
  it('даёт адрес профиля из импорта, когда приложение умеет писать «О себе»', async () => {
    vi.mocked(invokeDesktopCommand).mockResolvedValue(['about']);
    vi.mocked(getConnections).mockResolvedValue(connected('linkedin.com/in/ivan'));
    await expect(readLinkedinApplyTarget()).resolves.toEqual({ profile: 'ivan' });
    expect(invokeDesktopCommand).toHaveBeenCalledWith('linkedin_edit_sections');
  });

  it('кнопки нет: сайт, закрытая запись, неизвестный профиль, старое приложение', async () => {
    vi.mocked(isTauriEnvironment).mockReturnValueOnce(false);
    await expect(readLinkedinApplyTarget()).resolves.toBeNull();
    expect(invokeDesktopCommand).not.toHaveBeenCalled();

    vi.mocked(invokeDesktopCommand).mockResolvedValueOnce([]);
    await expect(readLinkedinApplyTarget()).resolves.toBeNull();

    vi.mocked(invokeDesktopCommand).mockResolvedValueOnce(['about']);
    vi.mocked(getConnections).mockResolvedValueOnce(connected(null));
    await expect(readLinkedinApplyTarget()).resolves.toBeNull();

    vi.mocked(invokeDesktopCommand).mockRejectedValueOnce(new Error('unknown command'));
    await expect(readLinkedinApplyTarget()).resolves.toBeNull();
  });
});

describe('applyLinkedinAbout', () => {
  it('отдаёт приложению только «О себе»', async () => {
    vi.mocked(invokeDesktopCommand).mockResolvedValue({ outcome: 'applied' });
    await expect(applyLinkedinAbout(input)).resolves.toBeNull();
    expect(invokeDesktopCommand).toHaveBeenCalledWith('run_linkedin_edit', {
      request: { section: 'about', ...input },
    });
  });

  it('отказ, пустой ответ и сбой — это код, а не успех', async () => {
    vi.mocked(invokeDesktopCommand).mockResolvedValueOnce({
      outcome: 'failed',
      failureCode: 'not_signed_in',
    });
    await expect(applyLinkedinAbout(input)).resolves.toBe('not_signed_in');
    vi.mocked(invokeDesktopCommand).mockResolvedValueOnce(null);
    await expect(applyLinkedinAbout(input)).resolves.toBe('desktop_unavailable');
    vi.mocked(invokeDesktopCommand).mockRejectedValueOnce(new Error('edit_invalid'));
    await expect(applyLinkedinAbout(input)).resolves.toBe('unknown');
  });
});

describe('applyFailure', () => {
  it('у каждого отказа есть ход дальше и нет внутренних кодов в тексте', () => {
    const codes = [
      'not_signed_in',
      'captcha',
      'account_mismatch',
      'changed_since_import',
      'linkedin_busy',
      'linkedin_window_open',
      'check_pause',
      'edit_limit',
      'text_too_long',
      'not_kept',
      'layout_unknown',
      'form_not_confirmed',
    ];
    for (const code of codes) {
      const failure = applyFailure(code);
      expect(['login', 'open', 'import']).toContain(failure.next);
      expect(failure.text).not.toMatch(/_|[a-z]{4,}\b(?<!LinkedIn)/u);
    }
  });

  it('вход и проверка открывают окно LinkedIn по нажатию', async () => {
    await showLinkedinToCandidate(applyFailure('not_signed_in').next as 'login');
    expect(openConnectorSession).toHaveBeenCalledWith('linkedin', 'https://www.linkedin.com/login');
  });
});

describe('канал LinkedIn вокруг окна', () => {
  const opened = async () => {
    route.calls.push('window');
    return { outcome: 'applied', opened: true } as never;
  };

  it('запись и показ окна идут по порядку: канал, окно, освобождение', async () => {
    vi.mocked(invokeDesktopCommand).mockImplementation(opened);
    vi.mocked(openConnectorSession).mockImplementation(opened);
    await applyLinkedinAbout(input);
    await showLinkedinToCandidate('login');
    expect(route.calls).toEqual(['route', 'window', 'release', 'route', 'window', 'release']);
  });

  it('отказ канала не открывает окно', async () => {
    route.refuse = true;
    await expect(applyLinkedinAbout(input)).resolves.toBe('unknown');
    await expect(showLinkedinToCandidate('open')).resolves.toBeUndefined();
    expect(invokeDesktopCommand).not.toHaveBeenCalled();
    expect(openConnectorSession).not.toHaveBeenCalled();
  });

  it('ошибка посреди записи освобождает канал', async () => {
    vi.mocked(invokeDesktopCommand).mockRejectedValue(new Error('page_load_failed'));
    await expect(applyLinkedinAbout(input)).resolves.toBe('unknown');
    expect(route.calls).toEqual(['route', 'release']);
  });
});
