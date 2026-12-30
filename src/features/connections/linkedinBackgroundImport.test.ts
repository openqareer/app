import { describe, expect, it, vi } from 'vitest';
import type { SessionInspectionResult, SessionPageResult } from './connectorSession';
import {
  runLinkedInBackgroundImport,
  type LinkedInBackgroundImportDependencies,
  type LinkedInBackgroundState,
} from './linkedinBackgroundImport';

const PROFILE_HTML = `<main><h1>Ada Lovelace</h1><section><h2>Experience</h2>
<p>Lead Engineer at Analytical Engines</p><p>2020 – Present</p></section></main>`;

function page(overrides: Partial<SessionInspectionResult> = {}): SessionInspectionResult {
  return {
    ready: true,
    url: 'https://www.linkedin.com/feed/',
    signedInApplicant: true,
    login: false,
    otp: false,
    captcha: false,
    ...overrides,
  };
}

const LOGIN_PAGE = page({
  url: 'https://www.linkedin.com/login',
  signedInApplicant: false,
  login: true,
});

function profileRead(url: string): Promise<SessionPageResult> {
  if (url === 'https://www.linkedin.com/in/me/') {
    return Promise.resolve({
      ok: true,
      url: 'https://www.linkedin.com/in/ada/',
      body: PROFILE_HTML,
    });
  }
  return Promise.resolve({ ok: false });
}

function harness(
  inspections: SessionInspectionResult[],
  overrides: Partial<LinkedInBackgroundImportDependencies> = {},
) {
  const states: LinkedInBackgroundState[] = [];
  const calls: string[] = [];
  let index = 0;
  let clock = 0;
  const dependencies: LinkedInBackgroundImportDependencies = {
    prepareRoute: async () => {
      calls.push('route');
      return { release: async () => void calls.push('release') };
    },
    isWindowOpen: async () => calls.includes('open') && !calls.includes('close'),
    openOutOfSight: async () => {
      calls.push('open');
      return true;
    },
    park: async () => void calls.push('park'),
    close: async () => void calls.push('close'),
    inspectCurrentPage: async () => inspections[Math.min(index++, inspections.length - 1)],
    readSessionPage: profileRead,
    detailReadThrottle: { lastReadAt: () => Date.now(), markRead: () => undefined },
    persist: async () => 'Из LinkedIn сохранено 3 факта.',
    onState: (state) => states.push(state),
    sleep: async (ms) => {
      clock += ms;
    },
    now: () => clock,
    deadline: () => new Promise(() => undefined),
    ...overrides,
  };
  return { dependencies, states, calls };
}

describe('runLinkedInBackgroundImport', () => {
  it('imports a signed-in profile without ever showing the window', async () => {
    const { dependencies, states, calls } = harness([page()]);
    const outcome = await runLinkedInBackgroundImport(dependencies);
    expect(outcome).toEqual({ phase: 'done', message: 'Из LinkedIn сохранено 3 факта.' });
    expect(states.map((state) => state.phase)).not.toContain('needs_person');
    expect(calls[0]).toBe('route');
    expect(calls).toContain('open');
    expect(calls.slice(-2)).toEqual(['close', 'release']);
    expect(states.map((state) => state.phase)).toEqual(['opening', 'reading', 'saving', 'done']);
  });

  it('asks for a person when LinkedIn wants a sign-in, and hides the window after it', async () => {
    const { dependencies, states, calls } = harness([LOGIN_PAGE, LOGIN_PAGE, page()]);
    const outcome = await runLinkedInBackgroundImport(dependencies);
    expect(outcome.phase).toBe('done');
    expect(calls.filter((call) => call === 'park')).toHaveLength(1);
    expect(states).toContainEqual({
      phase: 'needs_person',
      message: 'Ждём, пока вы войдёте в LinkedIn в открывшемся окне.',
    });
  });

  it('asks for a person on a captcha', async () => {
    const captcha = page({ signedInApplicant: false, captcha: true });
    const { dependencies, states } = harness([captcha, page()]);
    await runLinkedInBackgroundImport(dependencies);
    expect(states.map((state) => state.phase)).toContain('needs_person');
  });

  it('keeps the window hidden while the page is still loading', async () => {
    const loading = page({ ready: false, signedInApplicant: false });
    const { dependencies, states } = harness([loading, loading, page()]);
    await runLinkedInBackgroundImport(dependencies);
    expect(states.map((state) => state.phase)).not.toContain('needs_person');
  });

  it('asks for a person when the page never settles on its own', async () => {
    const loading = page({ ready: false, signedInApplicant: false });
    const { dependencies, states, calls } = harness([loading]);
    const run = runLinkedInBackgroundImport({
      ...dependencies,
      isWindowOpen: async () =>
        calls.includes('open') && !states.some((state) => state.phase === 'needs_person'),
    });
    await expect(run).resolves.toEqual({
      phase: 'failed',
      message: 'Окно LinkedIn закрыто, импорт не завершён. Профиль не изменился.',
    });
    expect(states.map((state) => state.phase)).toContain('needs_person');
  });

  it('fails without a window when the route cannot be raised', async () => {
    const { dependencies, calls } = harness([page()], {
      prepareRoute: async () => {
        throw new Error('tunnel_down');
      },
    });
    const outcome = await runLinkedInBackgroundImport(dependencies);
    expect(outcome.phase).toBe('failed');
    expect(calls).not.toContain('open');
  });

  it('reports a failed capture after sign-in once and closes the window', async () => {
    const { dependencies, calls } = harness([page()], {
      readSessionPage: async () => ({ ok: false }),
      waitBeforeRetry: async () => undefined,
    });
    const outcome = await runLinkedInBackgroundImport(dependencies);
    expect(outcome).toEqual({
      phase: 'failed',
      message:
        'Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите импорт или загрузите PDF-экспорт.',
    });
    expect(calls.slice(-2)).toEqual(['close', 'release']);
  });

  it('says the profile was read but not saved when the save fails', async () => {
    const { dependencies } = harness([page()], {
      persist: async () => {
        throw new Error('server_down');
      },
    });
    const outcome = await runLinkedInBackgroundImport(dependencies);
    expect(outcome).toEqual({
      phase: 'failed',
      message: 'Профиль LinkedIn прочитан, но сохранить его не удалось. Повторите импорт.',
    });
  });

  it('waits for another LinkedIn read to free the window before opening it', async () => {
    let open = 2;
    const { dependencies, calls } = harness([page()], {
      isWindowOpen: async () => {
        if (!calls.includes('open')) return open-- > 0;
        return true;
      },
    });
    const outcome = await runLinkedInBackgroundImport(dependencies);
    expect(outcome.phase).toBe('done');
  });

  it('gives up when the window stays busy', async () => {
    const { dependencies, calls } = harness([page()], { isWindowOpen: async () => true });
    const outcome = await runLinkedInBackgroundImport(dependencies);
    expect(outcome).toEqual({
      phase: 'failed',
      message: 'LinkedIn сейчас занят другим чтением. Повторите импорт через несколько минут.',
    });
    expect(calls).not.toContain('open');
  });

  it('reports detail progress through the flow', async () => {
    const onDetailProgress = vi.fn();
    const { dependencies } = harness([page()], {
      detailReadThrottle: { lastReadAt: () => undefined, markRead: () => undefined },
      pauseBetweenDetailReads: async () => undefined,
      onDetailProgress,
    });
    await runLinkedInBackgroundImport(dependencies);
    expect(onDetailProgress).toHaveBeenCalledWith(expect.objectContaining({ type: 'start' }));
    expect(onDetailProgress).toHaveBeenCalledWith({ type: 'end' });
  });

  describe('B968: LinkedIn не отвечает', () => {
    const NO_ANSWER = { phase: 'failed', message: 'LinkedIn не ответил. Профиль не изменился.' };

    it('страница ни разу не прочиталась: через две минуты ошибка, окно закрыто, профиль не тронут', async () => {
      const persist = vi.fn(async () => undefined);
      const onNoAnswer = vi.fn();
      const { dependencies, states, calls } = harness([], {
        inspectCurrentPage: async () => {
          throw new Error('eval_timeout');
        },
        persist,
        onNoAnswer,
      });
      await expect(runLinkedInBackgroundImport(dependencies)).resolves.toEqual(NO_ANSWER);
      expect(dependencies.now!()).toBeGreaterThanOrEqual(2 * 60_000);
      expect(dependencies.now!()).toBeLessThan(2 * 60_000 + 1_000);
      expect(states.at(-1)).toEqual(NO_ANSWER);
      expect(calls.slice(-2)).toEqual(['close', 'release']);
      expect(persist).not.toHaveBeenCalled();
      expect(onNoAnswer).toHaveBeenCalledExactlyOnceWith('none');
    });

    it('чтение и закрытие окна зависли: ошибка всё равно приходит, поздний ответ ничего не начинает', async () => {
      let answer: (value: SessionInspectionResult) => void = () => undefined;
      const readSessionPage = vi.fn(profileRead);
      const { dependencies, states } = harness([], {
        inspectCurrentPage: () => new Promise((resolve) => (answer = resolve)),
        readSessionPage,
        close: () => new Promise(() => undefined),
        deadline: async () => undefined,
      });
      await expect(runLinkedInBackgroundImport(dependencies)).resolves.toEqual(NO_ANSWER);
      answer(page());
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(readSessionPage).not.toHaveBeenCalled();
      expect(states.at(-1)).toEqual(NO_ANSWER);
    });

    it('после ошибки повтор проходит без перезапуска', async () => {
      const { dependencies } = harness([], {
        inspectCurrentPage: async () => {
          throw new Error('eval_timeout');
        },
      });
      await runLinkedInBackgroundImport(dependencies);
      const again = harness([page()]);
      await expect(runLinkedInBackgroundImport(again.dependencies)).resolves.toMatchObject({
        phase: 'done',
      });
    });

    it('LinkedIn показал вход: ждём 15 минут, и ошибка чтения предел не снимает', async () => {
      let polls = 0;
      const { dependencies } = harness([], {
        inspectCurrentPage: async () => {
          polls += 1;
          if (polls === 1) return LOGIN_PAGE;
          throw new Error('eval_timeout');
        },
      });
      await expect(runLinkedInBackgroundImport(dependencies)).resolves.toEqual({
        phase: 'failed',
        message: 'Вход в LinkedIn не завершён. Профиль не изменился — повторите импорт.',
      });
      expect(dependencies.now!()).toBeGreaterThanOrEqual(15 * 60_000);
    });

    it('страницы открылись, а чтение потом зависло: через пять минут ошибка, а не вечное ожидание', async () => {
      let clock = 0;
      const persist = vi.fn(async () => undefined);
      const { dependencies, states, calls } = harness([page()], {
        readSessionPage: () => new Promise(() => undefined),
        persist,
        now: () => clock,
        deadline: async (ms) => {
          await new Promise((resolve) => setTimeout(resolve, 0));
          clock += ms;
        },
      });
      const outcome = await runLinkedInBackgroundImport(dependencies);
      expect(outcome).toMatchObject({ phase: 'failed' });
      expect(clock).toBeGreaterThanOrEqual(5 * 60_000);
      expect(clock).toBeLessThan(8 * 60_000);
      expect(states.at(-1)).toEqual(outcome);
      expect(calls.slice(-2)).toEqual(['close', 'release']);
      expect(persist).not.toHaveBeenCalled();
    });

    it('долгое сохранение прочитанного профиля не считается зависанием', async () => {
      let clock = 0;
      const { dependencies } = harness([page()], {
        persist: async () => {
          await new Promise((resolve) => setTimeout(resolve, 30));
          return 'сохранено';
        },
        now: () => clock,
        deadline: async (ms) => {
          await new Promise((resolve) => setTimeout(resolve, 1));
          clock += ms;
        },
      });
      await expect(runLinkedInBackgroundImport(dependencies)).resolves.toEqual({
        phase: 'done',
        message: 'сохранено',
      });
    });

    it('зависшее чтение ответило после предела: профиль не сохраняется, окно повтора не закрывается', async () => {
      let clock = 0;
      const late: Array<() => void> = [];
      const persist = vi.fn(async () => 'сохранено');
      const readSessionPage = vi.fn(
        (url: string) =>
          new Promise<SessionPageResult>((resolve) => late.push(() => resolve(profileRead(url)))),
      );
      const { dependencies, states, calls } = harness([page()], {
        readSessionPage,
        persist,
        now: () => clock,
        deadline: async (ms) => {
          await new Promise((resolve) => setTimeout(resolve, 0));
          clock += ms;
        },
      });
      await runLinkedInBackgroundImport(dependencies);
      const settled = { states: states.length, calls: calls.length };
      late.splice(0).forEach((answer) => answer());
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(persist).not.toHaveBeenCalled();
      expect(readSessionPage).toHaveBeenCalledTimes(1);
      expect({ states: states.length, calls: calls.length }).toEqual(settled);
    });
  });
});
