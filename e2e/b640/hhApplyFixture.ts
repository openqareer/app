import type { Page } from '@playwright/test';
import { installDesktopApiTestBridge } from '../../scripts/desktop-api-test-bridge.mjs';

/**
 * Окно hh.ru в приложении: кандидат вошёл, в списке два резюме. `hidden` > 0 —
 * в списке столько резюме, и все скрыты. Наружу ничего не уходит.
 */
export async function installHhWindow(page: Page, signedIn = true, hidden = 0): Promise<void> {
  await page.addInitScript(installDesktopApiTestBridge);
  await page.addInitScript(
    ([signed, hidden]) => {
      localStorage.setItem('openqareer_session_token', 'desktop-e2e-session');
      const card = (id: string, title: string) =>
        `<div data-qa="resume"><a href="/resume/${id}">${title}</a><span>${hidden ? 'Скрыто от всех кроме меня' : ''}</span></div>`;
      const cards = [card('abc1', 'Head of Engineering'), card('abc2', 'Lead Go developer')];
      const list = cards.slice(0, hidden || cards.length).join('');
      const inspected = {
        ready: true,
        url: signed ? 'https://hh.ru/applicant/resumes' : 'https://hh.ru/account/login',
        signedInApplicant: signed,
        login: !signed,
        otp: false,
        captcha: false,
      };
      const answers: Record<string, (url: string | undefined) => unknown> = {
        is_connector_session_open: () => true,
        inspect_connector_session_page: () => inspected,
        read_connector_session_page: (url) => ({
          ok: true,
          url,
          body: url?.includes('/resume/')
            ? '<div data-qa="resume-block-title-position">Head of Engineering</div>'
            : list,
        }),
      };
      (window as unknown as { __TAURI_INTERNALS__: unknown }).__TAURI_INTERNALS__ = {
        invoke: async (command: string, args?: { request?: { url?: string } }) =>
          answers[command]?.(args?.request?.url) ?? null,
      };
    },
    [signedIn, hidden] as const,
  );
}

const SELECTED = {
  id: 'abc1',
  title: 'Head of Engineering',
  text: 'Experience',
  sections: {
    title: 'Head of Engineering',
    about: '',
    skills: [],
    places: [{ employer: 'Fintech Lab', title: 'Head', period: '2021', text: 'Led the platform.' }],
  },
};
const EDITS = [
  { id: 'title', section: 'title', was: 'Team lead', now: 'Head of Engineering' },
  {
    id: 'about',
    section: 'about',
    was: 'Five years in charge.',
    now: 'I have led teams for five years.',
    variantOf: { vacancyId: 'v', subjectId: 'b'.repeat(64) },
  },
];

/** Ответы сервера о резюме hh.ru: ставятся после общих заглушек отклика. */
export async function mockHhResumes(page: Page): Promise<void> {
  const snapshot = {
    resumes: [{ id: 'abc1', title: SELECTED.title }],
    selected: SELECTED,
    readAt: '2026-12-01T10:00:00.000Z',
    selectedCheckedAt: new Date().toISOString(),
  };
  const reviewed = (resumeId: string, editCount: number) => ({
    resumeId,
    title: '',
    status: 'fits',
    matched: ['Kubernetes'],
    missing: ['Go'],
    editCount,
  });
  const review = {
    vacancyId: 'v',
    requirements: [],
    recommendedId: 'abc1',
    resumes: [reviewed('abc1', 2), reviewed('abc2', 0)],
  };
  const base = '**/api/v1/candidate/hh/resumes';
  const answers = [
    [`${base}*`, snapshot],
    [`${base}/choice`, snapshot],
    [`${base}/edits**`, { resumeId: 'abc1', vacancyId: 'v', edits: EDITS }],
    [`${base}/review**`, review],
  ] as const;
  for (const [url, data] of answers) {
    await page.route(url, (route) => route.fulfill({ json: { data } }));
  }
}
