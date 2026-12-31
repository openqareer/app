// B787: сайт работодателя в приложении: команды окна имитируются, наружу ничего не уходит.
import { expect, type Page } from '@playwright/test';
import { CAPABILITY_CONSENT_CURRENT_VERSION } from '../../src/features/legal/capabilityConsents';
import { installDesktopApiTestBridge } from '../../scripts/desktop-api-test-bridge.mjs';
import { mockResponses } from './responsesFixture';

const VACANCY = 'v-ats';
export const HOST = 'jobs.lever.co';
const FORM_URL = `https://${HOST}/grinkod/1/apply`;
const LETTER = 'Здравствуйте!\n\nЯ вырастила группу разработки с 3 до 9 человек.';

const text = (key: string, label: string) => ({
  key,
  label,
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
});
const FIELDS = [
  text('id:name', 'Full name'),
  { ...text('id:resume', 'Resume/CV'), kind: 'file', accept: '.pdf' },
  text('id:why', 'Why do you want to work here?'),
  { ...text('id:gdpr', 'I consent to the processing of my personal data'), kind: 'checkbox' },
];

/** Форма Greenhouse: письмо файлом, город — список, который открывается на набранный текст. */
const LETTER_FIELDS = [
  ...FIELDS,
  { ...text('id:cover_letter', 'Cover Letter'), kind: 'file', accept: '.pdf', required: false },
  { ...text('id:candidate-location', 'Location (City)'), kind: 'combobox' },
];
/** Галочка Dayforce: текст политики рядом не вошёл в подпись, открыть его можно ссылкой. */
const POLICY_URL = 'https://jobs.lever.co/acme/clientPrivacyPolicy';
const CONSENT_FIELDS = [
  ...FIELDS,
  {
    ...text('id:agree', 'I agree to the Privacy Statement'),
    kind: 'checkbox',
    unread: true,
    link: POLICY_URL,
    links: [POLICY_URL],
    anchors: [{ url: POLICY_URL, text: 'Privacy Statement' }],
  },
];
export const CITIES = ['Berlin, Germany', 'Berlin, New Hampshire, United States'];

export interface Scenario {
  /** `false` — письмо ещё не одобрено. */
  readonly approved?: boolean;
  /** Форма с полем для письма и списком городов. */
  readonly letterForm?: boolean;
  /** Обязательное согласие, которое за кандидата не ставят. */
  readonly consent?: boolean;
  readonly inApp?: boolean;
  readonly outcome?: 'confirmed' | 'unconfirmed' | 'code' | 'captcha';
  /** Приложение заполнило форму и не нажимало: последнее нажатие за кандидатом. */
  readonly unpressed?: boolean;
  readonly formState?: 'ready' | 'captcha';
  readonly mandate?: boolean;
  /** Первое открытие: сайт работодателя не открылся. */
  readonly unopened?: boolean;
  readonly channel?: 'lever' | 'site';
  /** Отклик уже в очереди: «Отправить на сайте» или «Проверка на сайте». */
  readonly queued?: 'other' | 'captcha';
}

/** Команды приложения: форма, заполнение, одно нажатие. Наружу ничего не уходит. */
async function installApp(page: Page, scenario: Scenario): Promise<void> {
  await page.addInitScript(installDesktopApiTestBridge);
  await page.addInitScript(
    ({
      fields,
      cities,
      host,
      scenario: { outcome = 'confirmed', formState = 'ready', unopened, unpressed },
    }) => {
      localStorage.setItem('openqareer_session_token', 'desktop-e2e-session');
      const state = window as unknown as {
        __ats: { command: string; args: unknown }[];
        __TAURI_INTERNALS__: unknown;
      };
      state.__ats = [];
      interface Entry {
        readonly key: string;
        readonly value: string;
        readonly file?: { readonly name: string };
      }
      const answers: Record<string, (args: never) => unknown> = {
        ats_form_open: () => {
          const opened = state.__ats.filter(({ command }) => command === 'ats_form_open').length;
          if (unopened && opened === 1) throw 'page_not_loaded';
          return {
            state: formState,
            adapter: 'lever',
            host,
            form: formState === 'ready' ? { fields, step: 'submit' } : {},
          };
        },
        ats_form_fill: ({ request }: { request: { entries: readonly Entry[] } }) => ({
          results: Object.fromEntries(request.entries.map(({ key }) => [key, 'set'])),
          values: Object.fromEntries(
            request.entries.map(({ key, value, file }) => [key, file?.name ?? value]),
          ),
        }),
        ats_form_options: () => cities.map((city) => ({ value: city, label: city })),
        ats_form_outcome: () => receipt(outcome),
        ats_form_submit: () => receipt(outcome),
        ats_form_code: ({ request }: { request: { code: string } }) =>
          request.code === 'aB3dE9x0' ? receipt('confirmed') : receipt('code'),
      };
      function receipt(result: string) {
        return {
          outcome: result,
          reason: null,
          host,
          path: '/grinkod/1/thanks',
          pressedAtMs: unpressed ? null : Date.now(),
          fieldKeys: [],
          invalidKeys: [],
        };
      }
      state.__TAURI_INTERNALS__ = {
        invoke: async (command: string, args: never) => {
          if (command.startsWith('ats_form')) state.__ats.push({ command, args });
          return answers[command]?.(args) ?? null;
        },
      };
    },
    {
      fields: scenario.letterForm ? LETTER_FIELDS : scenario.consent ? CONSENT_FIELDS : FIELDS,
      cities: CITIES,
      host: HOST,
      scenario,
    },
  );
}

const json = (data: unknown, status = 200) => ({ status, json: { data } });

async function mockVacancy(page: Page, { channel = 'lever' }: Scenario): Promise<void> {
  const url = channel === 'lever' ? FORM_URL : 'https://grinkod.example/jobs/1';
  await page.route('**/api/v1/candidate/b640/vacancies/*', (route) =>
    route.fulfill(
      json({
        cluster: {
          id: VACANCY,
          canonicalTitle: 'Head of Engineering',
          canonicalCompany: 'Гринкод',
          primaryUrl: url,
          sources: [],
        },
        explanation: {},
        applyTarget: { channel, url, formUrl: url, origin: 'url' },
      }),
    ),
  );
  await page.route('**/api/v1/candidate/vacancies/*/detail', (route) =>
    route.fulfill(
      json({
        id: VACANCY,
        description: 'Задачи.',
        truncated: false,
        skills: [],
        responsibilities: [],
      }),
    ),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-approvals/latest', (route) =>
    route.fulfill(
      json({
        approval: {
          applicationId: 'a-ats',
          documentId: 'letter-1',
          approvedAt: '2026-11-19T10:00:00.000Z',
          status: 'approved',
          sent: false,
          resume: {
            kind: 'general',
            versionId: null,
            documentId: 'cv-1',
            snapshotAt: '2026-11-19T10:00:00.000Z',
          },
          subject: 'Отклик',
          body: LETTER,
          variantId: null,
          factsChanged: false,
          profileChanged: false,
        },
        draft: null,
      }),
    ),
  );
  await page.route('**/api/v1/candidate/documents/cv-1/download', (route) =>
    route.fulfill({ contentType: 'application/pdf', body: Buffer.from('%PDF-1.4 e2e') }),
  );
  await page.route('**/api/v1/candidate/applications/a-ats/letter-file', (route) =>
    route.fulfill(json({ type: 'application/pdf', base64: 'JVBERi0xLjQ=' })),
  );
  await page.route('**/api/v1/candidate/resume', (route) =>
    route.fulfill(
      json({
        projection: {
          master: {
            contact: {
              fullName: 'Марина Соколова',
              email: 'm@example.com',
              location: 'Berlin, DE',
              links: [],
            },
          },
        },
      }),
    ),
  );
}

interface Question {
  readonly id: string;
  readonly required: boolean;
  readonly known?: string;
}

async function mockForm(page: Page, calls: string[]): Promise<void> {
  let questions: readonly Question[] = [];
  let answers: { questionId: string; text: string }[] = [];
  const view = () => ({
    vacancyId: VACANCY,
    state: questions.length > 0 ? 'ready' : 'none',
    formUrl: questions.length > 0 ? FORM_URL : null,
    questions,
    vacancyTitle: 'Head of Engineering',
    vacancyCompany: 'Гринкод',
    answers,
    suggestions: [],
    answered: answers.length,
    total: questions.length,
    missingRequired: 0,
    readAt: null,
    submittedAt: null,
  });
  await page.route('**/api/v1/candidate/vacancies/*/questionnaire**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (path.endsWith('/ats-form')) {
      questions = (route.request().postDataJSON() as { questions: Question[] }).questions;
      answers = questions.flatMap(({ id, known }) =>
        known ? [{ questionId: id, text: known }] : [],
      );
    } else if (method === 'PUT') {
      answers = (route.request().postDataJSON() as { answers: typeof answers }).answers;
    } else if (method === 'POST') {
      calls.push('form submitted');
      await route.fulfill(json({ submittedAt: new Date().toISOString() }));
      return;
    }
    await route.fulfill(json(view()));
  });
}

async function mockSending(page: Page, calls: string[], scenario: Scenario): Promise<void> {
  let granted = scenario.mandate !== false;
  const versionId = CAPABILITY_CONSENT_CURRENT_VERSION.actions_on_behalf;
  const consent = { capability: 'actions_on_behalf', versionId, revokedAt: null };
  await page.route('**/api/v1/me/consents**', async (route) => {
    if (route.request().method() === 'POST') {
      granted = true;
      calls.push('mandate');
      await route.fulfill(json({ consent }));
      return;
    }
    await route.fulfill(json({ consents: granted ? [consent] : [] }));
  });
  await page.route('**/api/v1/candidate/b640/auto-apply/taken', (route) =>
    route.fulfill(json({ taken: true })),
  );
  await page.route('**/api/v1/candidate/b640/auto-apply/taken/result', (route) =>
    route.fulfill(json({ recorded: true })),
  );
  await page.route('**/api/v1/candidate/apply-consents**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    calls.push(path.endsWith('/result') ? 'consent result' : 'consent');
    await route.fulfill(json({}, 201));
  });
  const queueItem = (reason: string, host: string) => ({
    vacancyId: VACANCY,
    applicationId: 'a-ats',
    title: 'Head of Engineering',
    company: 'Гринкод',
    url: FORM_URL,
    reason,
    host,
    state: 'ready',
    preparing: false,
    missingAnswers: 0,
    letter: LETTER,
    createdAt: '2026-11-25T10:00:00.000Z',
  });
  let queued: Record<string, unknown> | null = scenario.queued
    ? queueItem(scenario.queued, HOST)
    : null;
  await page.route('**/api/v1/candidate/manual-applications**', async (route) => {
    const request = route.request();
    if (request.method() === 'POST' && request.url().endsWith('/sent')) {
      calls.push('queue sent');
      await route.fulfill(json({ applicationId: 'a-ats' }));
      return;
    }
    if (request.method() === 'POST') {
      const body = request.postDataJSON() as { reason: string; host: string };
      calls.push(`queue ${body.reason} ${body.host}`);
      queued = queueItem(body.reason, body.host);
    }
    if (queued) await route.fulfill(json(queued));
    else await route.fulfill({ status: 404, json: { error: { code: 'not_found', message: '' } } });
  });
  await page.route('**/api/v1/candidate/vacancy-applications**', async (route) => {
    if (route.request().method() === 'POST') calls.push('applied');
    await route.fulfill(json(route.request().method() === 'POST' ? { clusterId: VACANCY } : []));
  });
}

export async function openAts(
  page: Page,
  step: string,
  scenario: Scenario = {},
): Promise<string[]> {
  const calls: string[] = [];
  if (scenario.inApp !== false) await installApp(page, scenario);
  await mockResponses(page, {});
  await mockVacancy(page, scenario);
  if (scenario.approved === false)
    await page.route('**/api/v1/candidate/vacancies/*/letter-approvals/latest', (route) =>
      route.fulfill(json({ approval: null, draft: null })),
    );
  await mockForm(page, calls);
  await mockSending(page, calls, scenario);
  await page.goto(`/app/responses/${VACANCY}/letter?step=${step}`, {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('[data-b640-node="o02"]')).toBeVisible({ timeout: 15_000 });
  return calls;
}
