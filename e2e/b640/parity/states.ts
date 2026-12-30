// Сверка с макетами: как открыть в сборке состояние, снятое в макетах v2 (эталон: mockups.json).
// Фикстуры те же, что у e2e раздела. Состояния без фикстуры не перечислены: в таблице они «нет фикстуры».
import type { Page } from '@playwright/test';
import {
  HISTORY_NOW,
  mockConnections,
  mockPhoto,
  mockProfileHistory,
  mockStatus,
} from './profilePages';
import { installDesktopApiTestBridge } from '../../../scripts/desktop-api-test-bridge.mjs';
import { mockSignedInCabinet } from '../../fixtures/mockSignedInCabinet';
import { matchedVacancyPage } from '../../fixtures/readabilityWorkspace';
import { mockOffers } from '../offersFixture';
import { GOALS_FORM_PARITY_STATES } from './goalsFormStates';
import { DIARY_PARITY_STATES } from './diaryStates';
import { CAREER_V2_STATES } from './careerV2States';
import { CAREER_VAC_PARITY_STATES } from './careerVacanciesStates';
import { CONSULTANT_PARITY_STATES, windowLikeMockup } from './consultantStates';
import { INTERVIEW_PARITY_STATES } from './interviewStates';
import { LINKEDIN_PARITY_STATES } from './linkedinStates';
import { SHEET_PARITY_STATES } from './sheetStates';
import { CHAT_COMPANY_PARITY_STATES } from './chatCompanyStates';
import { TODAY_ERROR_PARITY_STATES } from './todayErrorStates';
import { TODAY_START_PARITY_STATES } from './todayStartStates';
import { COMPANY_GALLERY_STATES } from './companyGalleryStates';
import { openAccount } from '../accountFixture';
import { OLEG_FINDING_ID, openOlegFootprint } from './footprintOleg';
import { openCabinet as openVacancies } from '../vacanciesFixture';
import { openV2Card } from '../vacancyV2Fixture';
import { ADVICE_FIT } from '../../../src/features/b640/vacancies/card/desktop/testFit';
import { openWideToday, type WideMocks } from '../todayWideFixture';
import {
  OLEG_CONNECTIONS,
  OLEG_INCOME,
  OLEG_PROFILE,
  OLEG_ROLES,
  OLEG_VERSIONS,
} from './olegProfile';
import { mockApply } from '../applyFixture';
import {
  mockResponses,
  responseFixtures,
  siteDraft,
  type ResponsesMockOptions,
} from '../responsesFixture';
import {
  RESPONSES_NOW,
  REVIEW_LOW_DATA,
  reviewReadyData,
  SPISOK_APPLICATIONS,
  SPISOK_APPROVED,
  SPISOK_FORMS,
  THREE_WEEKS_APPLICATIONS,
  THREE_WEEKS_AUTO,
  THREE_WEEKS_FORMS,
} from './responsesData';
import { reviewStateParts } from './reviewStates';
import { openPrepMockup } from './prepMockup';

export interface ParityState {
  /** Ключ эталона: файл макета и состояние. */
  readonly id: string;
  /** Корень замера: у макета и сборки одинаковый смысл (страница или панель). */
  readonly root: string;
  readonly open: (page: Page) => Promise<void>;
}

const SETTLE_MS = 1000;

async function settle(page: Page, ready: string): Promise<void> {
  await page.locator(ready).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

interface ListSetup {
  readonly applications: NonNullable<ResponsesMockOptions['applications']>;
  readonly auto: readonly string[];
  readonly approved: readonly string[];
  readonly forms: readonly object[];
  readonly automation: boolean;
  /** Раскрытый отклик: на 1440 макет показывает первую строку раскрытой. */
  readonly open?: string;
  readonly notes?: ResponsesMockOptions['notes'];
}

/** Список «Отклики» с отметками строк: авто, одобренное письмо, анкета в чате hh.ru. */
/** Макет «Что было»: третье событие — согласие на обработку данных 1 декабря. */
const LADOGA_CONSENTS = [
  {
    id: 'consent-ladoga',
    applicationId: 'r-ladoga',
    host: 'hh.ru',
    employer: 'Ладога Логистик',
    checkboxText: 'Согласен на обработку персональных данных',
    policyUrl: null,
    policySha256: null,
    checkboxLabel: null,
    command: 'Отправить отклик',
    mandateVersion: '1',
    occurredAt: '2026-12-01T09:00:00.000Z',
    results: [{ result: 'sent', at: '2026-12-01T09:00:00.000Z' }],
  },
];

/** Макет «Кто нанимает · 2» под вакансией первого отклика. */
const LADOGA_PEOPLE = {
  items: [
    { id: 'p-irina', circle: 3, name: 'Ирина Кольцова', roleTitle: 'HR-директор' },
    { id: 'p-denis', circle: 1, name: 'Денис Лавров', roleTitle: 'руководитель складов' },
  ],
  total: 2,
  offset: 0,
  nextOffset: null,
};

async function openList(page: Page, setup: ListSetup): Promise<void> {
  await page.clock.setFixedTime(RESPONSES_NOW);
  await mockResponses(page, {
    applications: setup.applications,
    automation: setup.automation,
    notes: setup.notes,
  });
  await page.route('**/api/v1/candidate/b640/responses/summary', (route) =>
    route.fulfill({
      json: { data: { autoApplicationIds: setup.auto, approvedLetterIds: setup.approved } },
    }),
  );
  await page.route('**/api/v1/candidate/hh-chat-questionnaires', (route) =>
    route.fulfill({ json: { data: setup.forms } }),
  );
  await page.route('**/api/v1/candidate/apply-consents?*', (route) => {
    const id = new URL(route.request().url()).searchParams.get('applicationId');
    const entries = id === 'r-ladoga' ? LADOGA_CONSENTS : [];
    return route.fulfill({ json: { data: { entries, total: entries.length } } });
  });
  await page.route('**/api/v1/candidate/b640/companies/*/people?*', (route) =>
    route.fulfill({ json: { data: LADOGA_PEOPLE } }),
  );
  const wide = (page.viewportSize()?.width ?? 0) >= 768;
  const path = setup.open && wide ? `/app/responses/${setup.open}` : '/app/responses';
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await settle(page, '[data-b640-section]');
}

/** Окно отклика (макет apply.html): черновик «Руководитель проектного офиса» в «Ладога Логистик». */
const LADOGA_LETTER =
  'Здравствуйте! Восемь лет руковожу проектным офисом в «Норд Строй»: команда 40 человек, запустил учётную систему в трёх филиалах. У вас похожая задача: выстроить проектный офис в логистике. Готов рассказать, как мы это сделали.';

function ladoga(list: ReturnType<typeof responseFixtures>) {
  return list.map((item) =>
    item.id === 'a-draft'
      ? {
          ...item,
          vacancy: {
            ...(item.vacancy as object),
            title: 'Руководитель проектного офиса',
            company: 'Ладога Логистик',
          },
        }
      : item,
  );
}

const claim = (value: string | boolean) => ({
  value,
  memoryId: 'm',
  sourceMessageIds: [],
  reviewFlags: [],
});

function place(
  id: string,
  employer: string,
  title: string,
  start: string,
  end: string | null,
  bullets: string[],
) {
  return {
    id,
    title: claim(title),
    employer: claim(employer),
    location: claim('Москва'),
    startDate: claim(start),
    endDate: end ? claim(end) : null,
    current: claim(!end),
    description: null,
    bullets: bullets.map(claim),
  };
}

/** Резюме под вакансию из макета apply.html. */
const LADOGA_RESUME = {
  kind: 'targeted',
  targetRole: 'Руководитель проектного офиса',
  contact: {
    fullName: 'Олег Смирнов',
    email: 'oleg@example.test',
    phone: '+7 900 000-00-00',
    location: 'Москва',
    links: [],
  },
  about: null,
  experience: [
    place('1', 'Норд Строй', 'Руководитель проектного офиса', '2018', null, [
      'Портфель из 14 проектов, бюджет 1,2 млрд ₽',
      'Запуск складов и маршрутов: 3 объекта',
      'Учётная система в трёх филиалах',
    ]),
    place('2', 'Сфера Ритейл', 'Руководитель отдела закупок', '2011', '2018', [
      'Закупки и логистика для 40 магазинов',
    ]),
  ],
  education: [],
  skills: ['Логистика', 'Управление проектами', '1С:ERP', 'Бюджетирование'].map((name) => ({
    id: name,
    name,
  })),
  languages: [] as object[],
  unknowns: [],
};

/** Окно приложения: сессия hh.ru открыта, список резюме читается со страницы hh.ru. */
async function installHhApp(page: Page): Promise<void> {
  await page.addInitScript(installDesktopApiTestBridge);
  await page.addInitScript(() => {
    localStorage.setItem('openqareer_session_token', 'desktop-e2e-session');
    const list =
      '<a href="/resume/abc1">Руководитель проектного офиса</a><a href="/resume/abc2">Операционный директор</a>';
    (window as unknown as { __TAURI_INTERNALS__: Record<string, unknown> }).__TAURI_INTERNALS__ = {
      invoke: (command: string, args?: { request?: { url?: string } }) => {
        if (command === 'is_connector_session_open') return Promise.resolve(true);
        if (command === 'inspect_connector_session_page')
          return Promise.resolve({
            ready: true,
            url: 'https://hh.ru/applicant/resumes',
            signedInApplicant: true,
            login: false,
            otp: false,
            captcha: false,
          });
        if (command === 'read_connector_session_page')
          return Promise.resolve({
            ok: true,
            url: args?.request?.url,
            body: args?.request?.url?.includes('/resume/')
              ? '<div data-qa="resume-block-title-position">Руководитель проектного офиса</div>'
              : list,
          });
        return Promise.resolve(null);
      },
    };
  });
}

async function mockHhResumes(page: Page): Promise<void> {
  const selected = {
    id: 'abc1',
    title: 'Руководитель проектного офиса',
    text: 'Опыт',
    sections: {
      title: 'Руководитель проектного офиса',
      about: '',
      skills: ['Логистика', 'Управление проектами', '1С:ERP', 'Бюджетирование'],
      places: [
        {
          employer: 'Норд Строй',
          title: 'Руководитель проектного офиса',
          period: '2018 – сейчас',
          text: 'Портфель из 14 проектов, бюджет 1,2 млрд ₽.',
        },
      ],
    },
  };
  const snapshot = {
    resumes: [
      { id: 'abc1', title: selected.title },
      { id: 'abc2', title: 'Операционный директор' },
    ],
    selected,
    readAt: 'x',
    selectedCheckedAt: new Date().toISOString(),
  };
  await page.route('**/api/v1/candidate/hh/resumes*', (route) =>
    route.fulfill({ json: { data: snapshot } }),
  );
  await page.route('**/api/v1/candidate/hh/resumes/edits?*', (route) =>
    route.fulfill({ json: { data: { edits: [] } } }),
  );
  await page.route('**/api/v1/candidate/hh/resumes/choice', (route) =>
    route.fulfill({ json: { data: snapshot } }),
  );
}

/** Зарплата из шапки макета; на сайте компании отклик уже в очереди «отправить самому» (g06s). */
async function mockLadogaVacancy(page: Page, site: boolean): Promise<void> {
  const cluster = {
    id: 'cluster-a-draft',
    canonicalTitle: 'Руководитель проектного офиса',
    canonicalCompany: 'Ладога Логистик',
    salary: { from: 260_000, to: 300_000, currency: '₽' },
    sources: [],
  };
  await page.route('**/api/v1/candidate/b640/vacancies/*', (route) =>
    route.fulfill({ json: { data: { cluster, explanation: {} } } }),
  );
  if (!site) return;
  const item = {
    vacancyId: 'cluster-a-draft',
    applicationId: 'a-draft',
    title: cluster.canonicalTitle,
    company: cluster.canonicalCompany,
    url: 'https://greencode.example/jobs/1',
    reason: 'other',
    host: 'greencode.example',
    state: 'ready',
    preparing: false,
    missingAnswers: 0,
    letter: LADOGA_LETTER,
    createdAt: RESPONSES_NOW.toISOString(),
  };
  await page.route('**/api/v1/candidate/manual-applications**', (route) => {
    const list = new URL(route.request().url()).pathname.endsWith('/manual-applications');
    return route.fulfill({ json: { data: list ? [item] : item } });
  });
}

async function openApply(page: Page, site: boolean): Promise<void> {
  if (!site) await installHhApp(page);
  await page.clock.setFixedTime(RESPONSES_NOW);
  await mockApply(page, {
    questionnaire: true,
    mockupQuestions: site ? true : 'hh',
    letterFacts: ['f1', 'f2', 'f3'],
    withPath: !site,
    applications: ladoga(site ? siteDraft() : responseFixtures()),
  });
  await mockLadogaVacancy(page, site);
  await page.route('**/api/v1/candidate/vacancies/*/pitch', (route) =>
    route.fulfill({
      json: {
        data: {
          vacancyId: 'cluster-a-draft',
          emailPitch: { subject: 'Отклик', body: LADOGA_LETTER },
          linkedInNote: LADOGA_LETTER,
          contactMessage: LADOGA_LETTER,
          atsCoverLetter: LADOGA_LETTER,
          usedEvidenceIds: ['f1', 'f2', 'f3'],
          language: 'ru',
          resumeAvailable: true,
          resumeKind: 'master',
          generatedAt: RESPONSES_NOW.toISOString(),
        },
      },
    }),
  );
  const fact = (id: string, statement: string, confirmed: boolean) => ({
    id,
    kind: 'fact',
    domain: 'outcome',
    statement,
    confidence: confirmed ? 'candidate-confirmed' : 'candidate-reported',
    sourceMessageIds: [],
  });
  const memory = [
    fact('f1', 'Руководил проектным офисом в «Норд Строй» с 2018 года', true),
    fact('f2', 'В команде было 40 человек', true),
    fact('f3', 'Запустил учётную систему в трёх филиалах', false),
  ];
  await page.route('**/api/v1/candidate/me?memoryOffset=*', (route) =>
    route.fulfill({ json: { data: { candidate: { id: 'c1' }, memory, turns: [] } } }),
  );
  const variant = (position: number) => ({
    id: `variant-${position}`,
    position,
    text: LADOGA_LETTER,
    wish: { chips: [], text: '' },
    createdAt: RESPONSES_NOW.toISOString(),
    payload: { emailPitch: { subject: 'Отклик', body: LADOGA_LETTER }, usedEvidenceIds: [] },
  });
  await page.route('**/api/v1/candidate/vacancies/*/resume-edits', (route) =>
    route.fulfill({ json: { data: { edits: [], lang: 'ru' } } }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-resume', (route) =>
    route.fulfill({ json: { data: { ready: true, versionId: 'v-1' } } }),
  );
  await page.route('**/api/v1/candidate/resume/versions/v-1', (route) =>
    route.fulfill({
      json: {
        data: {
          version: {
            id: 'v-1',
            title: 'Руководитель проектного офиса',
            revision: 1,
            snapshot: { document: LADOGA_RESUME },
          },
          currentMasterRevision: 'r',
        },
      },
    }),
  );
  await page.route('**/api/v1/candidate/text-variants**', (route) =>
    route.fulfill({ json: { data: { variants: [variant(1), variant(2)], remaining: 1 } } }),
  );
  if (!site) await mockHhResumes(page);
  await page.goto('/app/responses/a-draft/letter', { waitUntil: 'domcontentloaded' });
  await settle(page, '[data-b640-node="o02"]');
  // Резюме hh.ru читается после открытия экрана: замер ждёт блок целиком.
  if (!site && (page.viewportSize()?.width ?? 0) >= 768) {
    await page.getByRole('button', { name: 'Выбрать другое' }).waitFor();
  }
}

/** g20n: заметки к трём откликам, новые сверху. */
const note = (applicationId: string, day: number, body: string, afterInterview = false) => ({
  id: `n-${applicationId}-${day}`,
  applicationId,
  body,
  afterInterview,
  notedAt: `2026-12-${day}T09:00:00.000Z`,
});
const G20N_NOTES = [
  note(
    'w-ladoga',
    19,
    'Спросили про размер команды складов и бюджет на год. Договорились о встрече с директором по операциям.',
    true,
  ),
  note('w-ladoga', 18, 'Спросить про размер команды складов и бюджет на год'),
  note('w-sever', 18, 'Узнать у Ирины Кольцовой, кто будет на встрече'),
  note('w-alfa', 17, 'Написать Денису Лаврову до напоминания'),
];

function openThreeWeeks(page: Page, notes?: ResponsesMockOptions['notes']): Promise<void> {
  return openList(page, {
    notes,
    applications: THREE_WEEKS_APPLICATIONS,
    auto: THREE_WEEKS_AUTO,
    approved: [],
    forms: THREE_WEEKS_FORMS,
    automation: true,
    open: 'w-ladoga',
  });
}

async function responses(
  page: Page,
  options: Parameters<typeof mockResponses>[1],
  path = '/app/responses',
): Promise<void> {
  await mockResponses(page, options);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await settle(page, '[data-b640-section]');
}

async function offers(
  page: Page,
  path: string,
  node: string,
  options: Parameters<typeof mockOffers>[1] = {},
): Promise<void> {
  await mockOffers(page, options);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await settle(page, `[data-b640-node="${node}"]`);
}

/** Запросы Профиля, которых общий мок кабинета не отдаёт: статус, доход, версии резюме, файл-источник. */
async function mockOlegExtras(page: Page): Promise<void> {
  const json = (data: unknown) => ({ json: { data } });
  await page.route('**/api/v1/candidate/status', (route) =>
    route.fulfill(
      json({
        current: { status: 'job_search', title: 'Ищу работу', targetProfession: null },
        statuses: [],
        history: [],
        revert: null,
      }),
    ),
  );
  await page.route('**/api/v1/candidate/profile/income', (route) =>
    route.fulfill(json(OLEG_INCOME)),
  );
  await page.route('**/api/v1/candidate/resume/versions**', (route) =>
    route.fulfill(json(OLEG_VERSIONS)),
  );
  // Число страниц PDF под роль приходит отдельным запросом и дописывает строку резюме.
  await page.route('**/api/v1/candidate/resume-builder/pages', (route) =>
    route.fulfill(json({ pages: 2 })),
  );
  // В макете у резюме операционного директора свой список языков — только русский.
  await page.route('**/api/v1/candidate/b640/role-resume-languages', (route) =>
    route.fulfill(json({ items: [{ title: 'Операционный директор', languages: ['Русский'] }] })),
  );
}

/** «Профиль»: роли ячейками, как в profile-390.spec. */
export async function profile(
  page: Page,
  path = '/app/profile',
  prepare?: (page: Page) => Promise<void>,
  diary: typeof OLEG_PROFILE = OLEG_PROFILE,
): Promise<void> {
  await mockSignedInCabinet(page, {
    cabinetB640: true,
    careerDiary: diary,
    vacancyTotal: 260,
    accountConnections: OLEG_CONNECTIONS as never,
  });
  await mockOlegExtras(page);
  await page.route('**/api/v1/candidate/campaign', (route) =>
    route.fulfill({
      json: {
        data: {
          roles: { value: OLEG_ROLES, origin: 'explicit' },
          regions: { value: [], origin: 'default' },
        },
      },
    }),
  );
  await prepare?.(page);
  // Листы прижаты к низу окна: высота та же, с какой снят макет (record-mockups.mjs).
  const viewport = page.viewportSize();
  if (viewport && /\/(status|photo)$/u.test(path))
    await page.setViewportSize({ width: viewport.width, height: 844 });
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await settle(page, '[data-testid="cabinet-b640"] h1');
}

/** g09: в макете у третьего места строки под формой без результатов. */
const MESTO_DIARY: typeof OLEG_PROFILE = {
  ...OLEG_PROFILE,
  profileExperiences: OLEG_PROFILE.profileExperiences?.map((job) =>
    job.id === 'exp-3' ? { ...job, bulletMemoryIds: [] } : job,
  ),
};

/** g08p2: выбран файл, открыт кадр. */
async function photoCrop(page: Page): Promise<void> {
  await profile(page, '/app/profile/photo', mockPhoto);
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 400;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#9ab';
      context.fillRect(0, 0, 400, 400);
    }
    return canvas.toDataURL('image/png').split(',')[1] ?? '';
  });
  await page
    .locator('input[type="file"]')
    .first()
    .setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    });
  await page
    .getByRole('button', {
      name: /^(Сохранить фото|Save photo|Foto speichern|Guardar foto|Enregistrer la photo|Salvar foto)$/u,
    })
    .waitFor();
}

/** «Профиль», «Опыта нет» (e01): резюме без мест работы, учёбы и навыков. */
async function profileEmpty(page: Page): Promise<void> {
  await mockSignedInCabinet(page, {
    cabinetB640: true,
    careerDiary: {
      ...OLEG_PROFILE,
      profileExperiences: [],
      profileDraft: {
        ...OLEG_PROFILE.profileDraft,
        skills: [],
        education: [],
        courses: [],
        projects: [],
        recommendations: [],
        achievements: [],
        languages: [],
      },
    },
    vacancyTotal: 260,
    accountConnections: OLEG_CONNECTIONS as never,
  });
  await mockOlegExtras(page);
  await page.route('**/api/v1/candidate/campaign', (route) =>
    route.fulfill({
      json: {
        data: {
          roles: { value: [], origin: 'explicit' },
          regions: { value: [], origin: 'default' },
        },
      },
    }),
  );
  await page.goto('/app/profile', { waitUntil: 'domcontentloaded' });
  await settle(page, '[data-testid="cabinet-b640"] h1');
}

const QUOTA_END = '2027-01-03T09:00:00.000Z';

const FACT_ID = 'm-budget';
const REF_ID = 'm-role';

/**
 * Запись памяти на проверку и ссылка «Открыть в профиле» под ответом: в макете
 * разговор показывает их, и без них сверка не видит «Верно», «Исправить», «Не нужно».
 */
async function mockConsultantFacts(
  page: Page,
  feed: readonly { id: string; role: string; content: string }[],
): Promise<void> {
  const memory = [
    {
      id: REF_ID,
      kind: 'fact',
      domain: 'role',
      statement: 'Северный Терминал · операционный директор',
      confidence: 'confirmed',
      sourceMessageIds: [],
      sensitive: false,
      status: 'confirmed',
    },
    {
      id: FACT_ID,
      kind: 'fact',
      domain: 'outcome',
      statement: 'Северный Терминал, бюджет 140 млн ₽ в год',
      confidence: 'candidate-reported',
      sourceMessageIds: ['u2'],
      sensitive: false,
      status: 'proposed',
    },
  ];
  await page.route('**/api/v1/candidate/me?memoryOffset=*', (route) =>
    route.fulfill({
      json: {
        data: {
          candidate: { id: 'candidate-1', dataClass: 'synthetic', locale: 'ru-RU' },
          messages: [],
          memory,
          turns: [],
        },
        meta: { memory: { nextOffset: null }, turns: { nextOffset: null } },
      },
    }),
  );
  await page.route('**/api/v1/candidate/consultant/current**', (route) =>
    route.fulfill({
      json: {
        data: {
          id: 'current',
          stage: 'today',
          startedAt: '2026-12-01T10:00:00.000Z',
          closedAt: null,
          messages: feed.map((item) => ({ ...item, createdAt: '2026-12-01T10:00:00.000Z' })),
          replies: [
            { messageId: 'a1', actions: ['profile'], memoryIds: [REF_ID] },
            {
              messageId: 'a4',
              actions: ['letter'],
              memoryIds: [],
              vacancyId: 'cluster-src-hh-search:1',
            },
          ],
          analysisPending: false,
        },
      },
    }),
  );
}

/** Макетный «лимит»: в ленте один вопрос, ответа нет, внизу «Лимит исчерпан» и «Перейти на Basic». */
/** Лимит закрывает ввод, только когда открытого диалога нет: сервер отдаёт `current: null`. */
async function mockConsultantLimitChat(page: Page): Promise<void> {
  await page.route('**/api/v1/candidate/me/messages**', (route) =>
    route.fulfill({ json: { data: [], meta: { nextOffset: null } } }),
  );
  await page.route('**/api/v1/candidate/consultant/current**', (route) =>
    route.fulfill({ json: { data: null } }),
  );
}

/** Консультант: тариф и тема разговора, как в consultant-dialog-states.spec. */
export async function consultant(
  page: Page,
  consultation: Record<string, unknown>,
  withFeed: boolean,
): Promise<void> {
  await windowLikeMockup(page);
  await mockSignedInCabinet(page, { cabinetB640: true });
  const feed = withFeed
    ? [
        { id: 'u1', role: 'user', content: 'Почему у Гранд Ритейл 82 %, а у Карго Тех только 71?' },
        {
          id: 'a1',
          role: 'assistant',
          content:
            'В Гранд Ритейл совпало 9 из 11 требований. Не хватает одного: «опыт управления бюджетом от 100 млн ₽». Он у вас есть, но в профиле так не назван:',
        },
        { id: 'u2', role: 'user', content: 'Да, бюджет был 140 млн ₽ в год.' },
        {
          id: 'a2',
          role: 'assistant',
          content:
            'Принято. Это нужно записать в профиль, иначе процент для Гранд Ритейл останется ниже.',
        },
        { id: 'u3', role: 'user', content: 'А что с Карго Тех?' },
        {
          id: 'a3',
          role: 'assistant',
          content:
            'Карго Тех просит «опыт внедрения учётных систем». В профиле есть проект на 14 складов, но не сказано, вели ли вы его сами. Как было?',
        },
        { id: 'u4', role: 'user', content: 'Вёл сам, команда из 6 человек.' },
        {
          id: 'a4',
          role: 'assistant',
          content:
            'Это сильнее, чем «участвовал во внедрении». Поставлю первой строкой в письмо в Карго Тех, черновик уже есть.',
        },
      ]
    : [];
  await page.route('**/api/v1/candidate/me/messages**', (route) =>
    route.fulfill({ json: { data: feed, meta: { nextOffset: null } } }),
  );
  if (withFeed) await mockConsultantFacts(page, feed);
  else await mockConsultantLimitChat(page);
  await page.route('**/api/v1/candidate/billing/quotas', (route) =>
    route.fulfill({
      json: {
        data: {
          plan: 'standard',
          unlimited: false,
          quotas: [],
          fitPercentLimit: null,
          period: { startedAt: '2026-12-01T00:00:00.000Z', endsAt: QUOTA_END },
          consultation: { ...consultation, resetsAt: QUOTA_END },
        },
      },
    }),
  );
  await page.goto('/app/consultant', { waitUntil: 'domcontentloaded' });
  // Строка под полем есть только у закрытого ввода (лимит); в обычном разговоре ждём само поле.
  const ready = consultation['state'] === 'ok' ? '.cmp-in' : '.cmp-line';
  await settle(page, `.b640 aside.panel-col ${ready}`);
  // Макет снят с лентой в начале; кабинет по ходу прокручивает её к последней реплике.
  await page.evaluate(() => {
    for (const chat of document.querySelectorAll('.b640 aside.panel-col .chat')) chat.scrollTop = 0;
  });
}

const MOCK_VACANCIES = [
  ['Руководитель проектного офиса', 'Ладога Логистик', 260, 300, 'Москва', '2026-11-27', 6, 7],
  ['Операционный директор', 'Северный Терминал', 350, 420, 'Санкт-Петербург', '2026-11-26', 9, 11],
  ['Руководитель PMO', 'Альфа Девелопмент', 240, 280, 'Москва', '2026-11-25', 7, 9],
  [
    'Руководитель проектов внедрения',
    'Сфера Софт',
    220,
    260,
    'Удалённо, из России',
    '2026-11-24',
    5,
    7,
  ],
  ['Head of PMO', 'Медитерра Шиппинг', 4, 5, 'Кипр, Лимасол', '2026-11-23', 6, 9, '€'],
  ['Директор по операциям', 'Гранд Ритейл', 320, 380, 'Москва', '2026-11-22', 7, 11],
  ['Руководитель проектного офиса', 'Карго Тех', 250, 290, 'Москва', '2026-11-21', 4, 8],
  ['Операционный директор', 'Агро Холдинг', 300, 360, 'Краснодар', '2026-11-20', 3, 8],
  // g14 пишет «200–240», но фильтр «от 250» такую строку убрал бы: верхняя граница 250.
  ['Руководитель проектов', 'Медиа Ферма', 200, 250, 'Москва', '2026-11-19', 1, 2],
  ['Директор проектного офиса', 'Т-Девелопмент', 300, 350, 'Москва', '2026-11-19', 5, 8],
] as const satisfies readonly MockRow[];

/** Формат работы из макета; остальные строки пула остаются удалёнными. */
const MOCK_FORMATS: Readonly<Record<string, 'office' | 'hybrid' | 'remote'>> = {
  'Ладога Логистик': 'hybrid',
  'Северный Терминал': 'office',
  'Альфа Девелопмент': 'office',
  'Север Инвест': 'hybrid',
  'Сфера Софт': 'remote',
  'Медитерра Шиппинг': 'office',
  'Гранд Ритейл': 'hybrid',
  'Карго Тех': 'hybrid',
  'Агро Холдинг': 'office',
  'Медиа Ферма': 'hybrid',
  'Т-Девелопмент': 'hybrid',
};

type MockRow = readonly [string, string, number, number, string, string, number, number, string?];

/** Строки пула из макета: первые по порядку, остальные — «роль · N» с типовой зарплатой. */
function mockItemsMap(
  rows: readonly MockRow[],
  roles: readonly string[],
): NonNullable<Parameters<typeof openVacancies>[2]>['itemsMap'] {
  return (items) =>
    items.map((item, position) => {
      // Следующие порции несут свой номер: иначе подборка повторяла бы первые строки.
      const index = Number(/^cluster-(\d+)$/u.exec(item.cluster.id)?.[1] ?? position);
      const row = rows[index];
      const [title, company, from, to, city, day, matched, total, currency] = row ?? [
        roles[index % roles.length]!,
        item.cluster.canonicalCompany,
        300,
        380,
        'Москва',
        '2026-11-20',
        5,
        8,
      ];
      const at = `${day}T09:00:00.000Z`;
      return {
        ...item,
        cluster: {
          ...item.cluster,
          // Отклики фикстуры привязаны к `cluster-N`.
          id: `cluster-${index}`,
          // «С переездом · 18» (g15): видимая строка одна (Head of PMO), остальные глубоко в списке.
          companyFeatures:
            rows === MOCK_VACANCIES && (index === 4 || (index >= 30 && index < 47))
              ? { ...item.cluster.companyFeatures, relocation: true }
              : item.cluster.companyFeatures,
          canonicalTitle: row ? title : `${title} · ${index + 1}`,
          canonicalCompany: company,
          canonicalLocation: city,
          isRemote: (MOCK_FORMATS[company] ?? 'remote') === 'remote',
          workFormat: MOCK_FORMATS[company] ?? 'remote',
          salary: { from: from * 1000, to: to * 1000, currency: currency ?? '₽' },
          firstObservedAt: at,
          lastSeenAt: at,
          sources: item.cluster.sources.map((source) => ({ ...source, observedAt: at })),
        },
        explanation: {
          ...item.explanation,
          clusterId: `cluster-${index}`,
          requirements: { matched, total },
          matchingCount: matched,
          // g14: у «Т-Девелопмент» расчёт ещё идёт.
          fitView:
            company === 'Т-Девелопмент'
              ? { state: 'processing' }
              : {
                  state: 'ready',
                  result: {
                    status: 'assessed',
                    dataState: 'known',
                    coveragePercent: Math.round((matched / total) * 100),
                    coverage: { total },
                    requirements: [],
                    assessments: [],
                  },
                },
        },
      };
    });
}

/** e03: опыта нет — процента ни у одной вакансии нет, в макете три строки из 214. */
async function vacanciesNoExperience(page: Page): Promise<void> {
  const rows = mockItemsMap(MOCK_VACANCIES, [])!;
  await openVacancies(page, '/app/vacancies', {
    total: 214,
    campaignRoles: ['Операционный директор'],
    itemsMap: (items) =>
      rows(items.slice(0, 3)).map((item) => ({
        ...item,
        explanation: {
          ...item.explanation,
          fitView: {
            state: 'ready',
            result: {
              status: 'insufficient_data',
              reason: 'no_eligible_facts',
              dataState: 'known',
              coveragePercent: null,
              coverage: { total: 0 },
              requirements: [],
              assessments: [],
            },
          },
        },
      })),
  });
  await settle(page, '.vw-noexp, .sk-strip');
}

const SAVED_VACANCIES = [
  ['Операционный директор', 'Северный Терминал', 350, 420, 'Санкт-Петербург', '2026-11-26', 9, 11],
  ['Руководитель проектов внедрения', 'Сфера Софт', 220, 260, 'Удалённо', '2026-11-24', 5, 7],
  ['Head of PMO', 'Медитерра Шиппинг', 4, 5, 'Кипр, Лимасол', '2026-11-23', 6, 9, '€'],
] as const satisfies readonly MockRow[];

/** Разбор первой строки g14: «логистика или склады» в опыте не нашлась. */
const LIST_TEXTS: Readonly<Record<string, string>> = {
  a: 'Проектный офис от 5 лет',
  g: 'Логистика или склады',
};
const LIST_FIT = {
  ...ADVICE_FIT,
  // В строке g14 названы два требования: остальные считаются, но в разбор не выписаны.
  requirements: ADVICE_FIT.requirements.map((item) => ({
    ...item,
    text: LIST_TEXTS[item.id] ?? item.text,
    origin: LIST_TEXTS[item.id] ? item.origin : ('inferred' as const),
  })),
  result: {
    ...ADVICE_FIT.result!,
    assessments: ADVICE_FIT.result!.assessments.map((item) =>
      item.requirementId === 'g' ? { ...item, status: 'unmatched' as const } : item,
    ),
  },
};

/** Раскрытая первая вакансия g14: задачи и требования, одного из которых нет в опыте. */
async function mockFirstRowDetail(page: Page): Promise<void> {
  const json = (data: unknown) => ({ json: { data, meta: { requestId: 'row' } } });
  await page.route('**/api/v1/candidate/vacancies/cluster-0/fit', (route) =>
    route.fulfill(json(LIST_FIT)),
  );
  await page.route('**/api/v1/candidate/vacancies/cluster-0/detail', (route) =>
    route.fulfill(
      json({
        id: 'cluster-0',
        description: 'Склады и маршруты доставки.',
        truncated: false,
        skills: [],
        responsibilities: [],
        brief: {
          opening: '',
          duties: [
            'портфель из 25 проектов по запуску складов',
            'отчётность для совета директоров',
          ],
          requirements: ['проектный офис от 5 лет', 'логистика или склады'],
          conditions: [],
        },
      }),
    ),
  );
}

const MOCK_OWN = {
  id: 'own-fixture',
  title: 'Руководитель PMO',
  company: 'Север Инвест',
  location: 'Москва',
  workFormat: 'hybrid',
  salary: { from: 270_000, to: 320_000, currency: 'RUB' },
  url: null,
  // В макете дата своей — «сегодня».
  createdAt: new Date().toISOString(),
  coverage: { matched: 6, total: 8 },
  comparing: false,
};

/** «Вакансии» макета: 260 в подборке, «Роли · 2», Москва и удалённо, от 250 тыс. ₽, три первые вакансии v2. */
/** Роли листа фильтров в макете g15: три частые, две следующие и ещё четыре под «Показать ещё». */
const MOCK_ROLE_FACETS = (
  [
    ['Руководитель проектного офиса', 140],
    ['Операционный директор', 120],
    ['Руководитель отдела закупок', 90],
    ['Руководитель цепочки поставок', 96],
    ['Директор по трансформации', 34],
    ['Руководитель PMO', 20],
    ['Директор по операциям', 18],
    ['Директор проектного офиса', 12],
    ['Руководитель проектов внедрения', 8],
  ] as const
).map(([role, count]) => ({ role, count }));

async function vacanciesV2(
  page: Page,
  path: string,
  { rows = MOCK_VACANCIES as readonly MockRow[], marks = true, row = true, shown = 0 } = {},
): Promise<void> {
  const roles = ['Руководитель проектного офиса', 'Операционный директор'];
  await openVacancies(page, path, {
    total: 260,
    skillGap: 0,
    campaignRoles: roles,
    roleFacets: MOCK_ROLE_FACETS,
    initialFilters: {
      roles,
      regions: [],
      remoteOnly: false,
      selectedLocations: ['Москва'],
      locationRemote: false,
      salaryMinimum: 250_000,
      salaryCurrency: 'RUB',
    },
    // g05 показывает три строки: сервер фикстуры отдаёт только их.
    // g14: своя вакансия четвёртой строкой подборки (по проценту, 6 из 8).
    own: rows === MOCK_VACANCIES ? [MOCK_OWN] : [],
    itemsMap:
      rows === MOCK_VACANCIES
        ? (items) => mockItemsMap(rows, roles)!(shown ? items.slice(0, shown) : items)
        : (items) => mockItemsMap(rows, roles)!(items.slice(0, rows.length)),
    places: {
      items: [
        ['Москва', 208],
        ['Санкт-Петербург', 22],
        ['Казань', 9],
        // За рубежом 31 (g15): каждый город меньше Казани, чтобы чипы городов остались как в макете.
        ['Берлин, Германия', 8],
        ['Дубай, ОАЭ', 8],
        ['Белград, Сербия', 8],
        ['Ереван, Армения', 7],
      ],
      remote: 64,
      relocation: 18,
      remoteFrom: { ru: 52, any: 12 },
    },
  });
  await mockFirstRowDetail(page);
  // Лист фильтров (`row: false`) раскрытую строку не меряет.
  if (marks) await mockRowMarks(page);
  if (row) await mockRowSide(page);
  // Первая строка раскрывается сразу: перечитываем, чтобы её расчёт пришёл из макета.
  if (row || marks) await page.reload();
  // Число подборки появляется, когда пул дочитан: ждём его, но состояние снимаем и без него.
  await page
    .locator('#list-title')
    .first()
    .waitFor({ state: 'visible', timeout: 15_000 })
    .catch(() => undefined);
  await settle(page, '[data-b640-node]');
}

/** Отметки строк g14: отклик у «Альфа», закладка у «Сфера Софт», «Хочу в компанию» у «Гранд Ритейл». */
async function mockRowMarks(page: Page): Promise<void> {
  const record = (index: number, stage: 'applied' | 'saved', day: string) => ({
    id: `${stage}-fixture-${index}`,
    candidateId: 'candidate-fixture',
    clusterId: `cluster-${index}`,
    stage,
    starred: stage === 'saved',
    archivePreviousStage: null,
    version: 1,
    ...(stage === 'applied' ? { appliedAt: `${day}T09:00:00.000Z` } : {}),
    vacancy: { title: 'Вакансия', company: 'Компания', url: '', source: 'fixture' },
    stageChangedAt: `${day}T09:00:00.000Z`,
    createdAt: `${day}T09:00:00.000Z`,
    updatedAt: `${day}T09:00:00.000Z`,
  });
  await page.route(/\/api\/v1\/candidate\/applications(\?.*)?$/u, (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({
          json: { data: [record(2, 'applied', '2026-11-28'), record(3, 'saved', '2026-11-24')] },
        })
      : route.fallback(),
  );
  await page.route('**/api/v1/candidate/applications/company-wants', (route) =>
    route.fulfill({
      json: {
        data: [
          {
            companyKey: 'mock:гранд ритейл',
            companyName: 'Гранд Ритейл',
            nextStep: null,
            nextStepDueAt: null,
            updatedAt: '2026-11-20T09:00:00.000Z',
          },
        ],
      },
    }),
  );
}

/** Правая колонка раскрытой строки: чем занята компания и кто из «Мои связи» там работает. */
async function mockRowSide(page: Page): Promise<void> {
  const json = (data: unknown) => ({ json: { data, meta: { requestId: 'side' } } });
  await page.route('**/api/v1/candidate/b640/companies/*?offset=0&limit=20', (route) =>
    route.fulfill(json({ company: { industry: 'склады и доставка для маркетплейсов' } })),
  );
  // «вы просите от 250»: ожидание из профиля ограничений.
  await page.route('**/api/v1/candidate/decision-profile', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill(
          json({
            citizenship: [],
            languages: [],
            workFormats: [],
            salaryFloor: 250_000,
            salaryCurrency: 'RUB',
          }),
        )
      : route.fallback(),
  );
  const person = (fullName: string) => ({ source: 'own', recipient: { fullName } });
  await page.route('**/api/v1/candidate/vacancies/cluster-0/connection-circles', (route) =>
    route.fulfill(
      json({
        circles: [
          {
            circle: 1,
            state: 'available',
            paths: [person('Денис Лавров'), person('Олеся Миронова')],
          },
        ],
      }),
    ),
  );
}

/** g17: раскрытая первая сохранённая — разбор «9 из 11» и знакомая в компании. */
async function mockSavedRowDetail(page: Page): Promise<void> {
  const json = (data: unknown) => ({ json: { data, meta: { requestId: 'saved-row' } } });
  const texts = ['Портовая логистика', 'Таможенное оформление'];
  const requirements = Array.from({ length: 11 }, (_, index) => ({
    ...ADVICE_FIT.requirements[0]!,
    id: `s${index}`,
    text: texts[index] ?? `Требование ${index + 1}`,
  }));
  await page.route('**/api/v1/candidate/vacancies/cluster-0/fit', (route) =>
    route.fulfill(
      json({
        state: 'ready',
        requirements,
        result: {
          ...ADVICE_FIT.result!,
          coveragePercent: 82,
          coverage: { matched: 9, total: 11, unknown: 0 },
          duties: [],
          wishes: [],
          assessments: requirements.map(({ id }, index) => ({
            requirementId: id,
            status: index < texts.length ? 'unmatched' : 'matched',
            evidence: [],
          })),
        },
      }),
    ),
  );
  await page.route('**/api/v1/candidate/vacancies/cluster-0/connection-circles', (route) =>
    route.fulfill(
      json({
        circles: [
          {
            circle: 1,
            state: 'available',
            paths: [{ source: 'own', recipient: { fullName: 'Олеся Миронова' } }],
          },
        ],
      }),
    ),
  );
  await page.reload();
  await settle(page, '[data-b640-node]');
}

/** Фильтры макета «Где: Москва, удалённо из России» и «От 250 тыс. ₽»: ставятся в листе, как их ставит кандидат. */
async function pickMockFilters(page: Page): Promise<void> {
  await page
    .getByRole('button', { name: /Все фильтры/u })
    .first()
    .click();
  const sheet = page.getByRole('dialog');
  await sheet.waitFor({ state: 'visible', timeout: 15_000 });
  const press = (name: RegExp) =>
    sheet
      .getByRole('button', { name })
      .first()
      .evaluate((el) => (el as HTMLElement).click(), undefined, { timeout: 4000 })
      .catch(() => undefined);
  await press(/^Москва/u);
  await press(/^Удалённо/u);
  await press(/^Из России/u);
  await sheet
    .locator('input.vw-input')
    .last()
    .fill('250000', { timeout: 4000 })
    .catch(() => undefined);
  await page.waitForTimeout(400);
  // В макете лист открыт с начала: после ввода суммы возвращаем прокрутку тела наверх.
  await sheet
    .locator('.vt-sheet-body')
    .evaluate((el) => {
      el.scrollTop = 0;
    })
    .catch(() => undefined);
  await page.waitForTimeout(200);
}

const json = (data: unknown) => ({ json: { data } });
const SESSION_BASE = {
  createdAt: '2026-11-20T09:00:00.000Z',
  expiresAt: '2027-01-10T09:00:00.000Z',
};

/** Аккаунт Олега из макета account.html: 2FA, Touch ID, два устройства, подключено, обновления, валюта. */
async function mockOlegAccount(page: Page): Promise<void> {
  const account = {
    username: 'oleg.smirnov',
    email: 'oleg.smirnov@mail.ru',
    displayName: 'Олег Смирнов',
    profile: {
      headline: null,
      location: 'Москва',
      workMode: 'remote',
      timezone: 'Europe/Moscow',
      updatedAt: '2026-11-20T09:00:00.000Z',
    },
    sessions: [
      {
        id: '0123456789abcdef',
        current: true,
        deviceLabel: 'MacBook · приложение openqareer',
        lastSeenAt: new Date().toISOString(),
        ...SESSION_BASE,
      },
      {
        id: 'fedcba9876543210',
        current: false,
        deviceLabel: 'iPhone · Safari',
        lastSeenAt: '2026-12-09T21:40:00.000Z',
        ...SESSION_BASE,
      },
    ],
  };
  await page.route('**/api/v1/account', (route) => route.fulfill(json(account)));
  await page.route('**/api/v1/account/two-factor', (route) =>
    route.fulfill(json({ enabled: true, backupCodesLeft: 8 })),
  );
  await page.route('**/api/v1/account/passkeys', (route) =>
    route.fulfill(
      json({
        passkeys: [
          {
            id: 'pk-1',
            deviceLabel: 'MacBook · приложение openqareer',
            createdAt: '2026-11-21T09:00:00.000Z',
            lastUsedAt: null,
          },
        ],
      }),
    ),
  );
  await page.route('**/api/v1/candidate/b640/app-preferences', (route) =>
    route.fulfill(json({ theme: 'system', moneyCurrency: 'RUB', linkedinImportProfile: true })),
  );
  // Макет g34: hh.ru и LinkedIn подключены, Telegram — нет.
  const linked = (platform: string, factCount: number) => ({
    platform,
    available: true,
    capabilities: [platform === 'hh' ? 'resume_read' : 'profile_read'],
    importsCareerHistory: true,
    status: 'connected',
    accessMode: 'native_session_snapshot',
    connectedAt: '2026-11-10T09:00:00.000Z',
    lastImportedAt: '2026-12-10T06:12:00.000Z',
    factCount,
  });
  await page.route('**/api/v1/candidate/connections**', (route) =>
    route.fulfill(json([linked('hh', 12), linked('linkedin', 8)])),
  );
  await page.route('**/api/v1/candidate/account/deletion', (route) => route.fulfill(json(null)));
}

/** Строки hh.ru с «Обновить сейчас» и «Сменить резюме» есть только в окне приложения (макет account.html). */
const APP_ACCOUNT_PATHS: readonly string[] = ['/app/account', '/app/account/connections'];

async function account(page: Page, path: string): Promise<void> {
  if (APP_ACCOUNT_PATHS.includes(path)) await installHhApp(page);
  // Макет n02 (account.html): Telegram привязан — «Отвязать» и «Как присылать»; в n03 (g34) он не подключён.
  // Телефонный макет (g35) строки Telegram не показывает.
  const wide = (page.viewportSize()?.width ?? 0) >= 768;
  const telegram = path === '/app/account/notifications' && wide ? 'on' : undefined;
  await openAccount(page, path, { before: mockOlegAccount, plan: 'free', telegram });
  await settle(page, '.b640 .page.set-page');
}

const ACCOUNT_PAGES: readonly (readonly [string, string])[] = [
  ['razdely', '/app/account'],
  ['podklyucheniya', '/app/account/connections'],
  ['uvedomleniya', '/app/account/notifications'],
  ['bezopasnost', '/app/account/security'],
  ['dannye', '/app/account/data'],
  ['podpiska', '/app/account/billing'],
  ['prilozhenie', '/app/account/app'],
];

/** Три новые вакансии макета today.html и «Все 260 вакансий»: подбор отдаёт общую фикстуру с этими названиями. */
/** Три строки таблицы g07: зарплата, совпадение, город и дата — как в макете. */
const TODAY_VACANCIES = [
  {
    title: 'Операционный директор',
    company: 'Гранд Ритейл',
    cluster: {
      canonicalLocation: 'Санкт-Петербург · офис, релокация',
      isRemote: false,
      workFormat: 'office',
    },
    salary: { from: 350_000, to: 420_000, currency: '₽' },
    seen: '2026-11-26',
    percent: 82,
    total: 11,
  },
  {
    title: 'Руководитель проектов внедрения',
    company: 'Карго Тех',
    cluster: { canonicalLocation: 'Россия', isRemote: true, workFormat: 'remote' },
    salary: { from: 220_000, to: 260_000, currency: '₽' },
    seen: '2026-11-24',
    percent: 71,
    total: 7,
  },
  {
    title: 'Head of PMO',
    company: 'Медитерра Шиппинг',
    cluster: { canonicalLocation: 'Кипр, Лимасол', isRemote: false, workFormat: 'office' },
    salary: { from: 4000, to: 5000, currency: '€' },
    seen: '2026-11-23',
    percent: 67,
    total: 9,
  },
] as const;

const TODAY_CABINET_VACANCIES = {
  vacancyTotal: 260,
  vacancyItemsMap: (items: ReturnType<typeof matchedVacancyPage>['data']) =>
    items.map((item, index) => {
      const row = TODAY_VACANCIES[index];
      if (!row) return item;
      const at = `${row.seen}T09:00:00.000Z`;
      const matched = Math.round((row.percent / 100) * row.total);
      return {
        ...item,
        cluster: {
          ...item.cluster,
          ...row.cluster,
          canonicalTitle: row.title,
          canonicalCompany: row.company,
          salary: row.salary,
          firstObservedAt: at,
          lastSeenAt: at,
          sources: item.cluster.sources.map((source) => ({ ...source, observedAt: at })),
        },
        explanation: {
          ...item.explanation,
          requirements: { matched, total: row.total },
          matchingCount: matched,
          fitView: {
            state: 'ready' as const,
            result: {
              status: 'assessed' as const,
              dataState: 'known' as const,
              coveragePercent: row.percent,
              coverage: { total: row.total },
              requirements: [],
              assessments: [],
            },
          },
        },
      };
    }),
};

interface InterviewNotice {
  readonly kind: 'interview_reminder' | 'interview_debrief';
  readonly role: string;
  readonly company: string;
  readonly eventAt: string;
}

/** «Завтра, 15:00» — относительно дня прогона. */
function reminder(): InterviewNotice {
  const at = new Date();
  at.setDate(at.getDate() + 1);
  at.setHours(15, 0, 0, 0);
  return {
    kind: 'interview_reminder',
    role: 'Операционный директор',
    company: 'Северный Терминал',
    eventAt: at.toISOString(),
  };
}

const debriefAsk = (): InterviewNotice => ({
  kind: 'interview_debrief',
  role: 'Руководитель проектного офиса',
  company: 'Ладога Логистик',
  eventAt: '2026-12-19T12:00:00.000Z',
});

async function openTodayNotice(page: Page, notice: InterviewNotice): Promise<void> {
  const item = {
    ...notice,
    id: 'n-interview',
    category: 'invitations',
    important: true,
    title: '',
    createdAt: new Date().toISOString(),
    readAt: null,
    sourceType: 'interview',
    sourceId: 'iv-1',
  };
  await openWideToday(page, {
    cabinet: TODAY_CABINET_VACANCIES,
    routes: async (target) => {
      await target.route('**/api/v1/candidate/b640/notifications**', (route) =>
        route.fulfill({
          json: { data: { items: [], pinned: [item], unreadCount: 1, nextCursor: null } },
        }),
      );
    },
  });
  await settle(page, '.iv-toast');
}

/** Места работы из макета w2: чипы «Проектный офис, «Норд Строй» · 8 лет». */
const TODAY_EXPERIENCE = [
  {
    id: 'te-1',
    chronologyMemoryId: 'o-r1',
    title: 'Проектный офис',
    employer: 'Норд Строй',
    startDate: '2018-12',
    current: true,
    bulletMemoryIds: [],
  },
  {
    id: 'te-2',
    chronologyMemoryId: 'o-r2',
    title: 'Закупки',
    employer: 'Сфера Ритейл',
    startDate: '2011-01',
    endDate: '2018-01',
    current: false,
    bulletMemoryIds: [],
  },
];

/** Резюме с этими местами и 140 вакансий по названной роли: данные макета w1–w2. */
const TODAY_CABINET = {
  vacancyTotal: 140,
  careerDiary: { overview: {}, goals: [], workplace: null, profileExperiences: TODAY_EXPERIENCE },
};

/** «Сегодня»: вопросы статуса; открываются сменой статуса и пустыми ролями поиска. */
const TODAY_PROMPTS: readonly (readonly [string, WideMocks])[] = [
  ['znayu-rol', { searchRoles: [], cabinet: TODAY_CABINET }],
  ['ne-znayu', { status: 'choosing_role', searchRoles: [], cabinet: TODAY_CABINET }],
  ['smena', { status: 'changing_profession', cabinet: TODAY_CABINET }],
  ['rastu', { status: 'working', cabinet: TODAY_CABINET }],
];

/** В макете w1 роль уже названа и кнопка показывает число вакансий. */
async function fillRole(page: Page): Promise<void> {
  const field = page.locator('#td-role');
  if ((await field.count()) === 0) return;
  await field.fill('Руководитель проектного офиса');
  await page.getByRole('button', { name: /Показать 140 вакансий/u }).waitFor();
}

export const PARITY_STATES: readonly ParityState[] = [
  ...DIARY_PARITY_STATES,
  ...GOALS_FORM_PARITY_STATES,
  ...INTERVIEW_PARITY_STATES,
  ...CONSULTANT_PARITY_STATES,
  ...LINKEDIN_PARITY_STATES,
  ...SHEET_PARITY_STATES,
  ...CHAT_COMPANY_PARITY_STATES,
  ...TODAY_START_PARITY_STATES,
  ...TODAY_ERROR_PARITY_STATES,
  ...CAREER_VAC_PARITY_STATES,
  ...COMPANY_GALLERY_STATES,
  ...CAREER_V2_STATES,
  ...ACCOUNT_PAGES.map(([name, path]): ParityState => ({
    id: `account#${name}`,
    root: 'main',
    open: (p) => account(p, path),
  })),
  {
    id: 'tariffs#tarify',
    root: 'main',
    open: async (p) => {
      await mockSignedInCabinet(p, { cabinetB640: true, billing: { initialPlan: 'free' } });
      await p.goto('/app/tariffs', { waitUntil: 'domcontentloaded' });
      await settle(p, '.b640 [data-b640-node="t01"]');
    },
  },
  {
    id: 'vacancies#podborka',
    root: 'main',
    open: async (p) => {
      // g14 показывает десять строк пула и свою.
      await vacanciesV2(p, '/app/vacancies', { shown: MOCK_VACANCIES.length });
      await pickMockFilters(p);
      await p
        .getByRole('button', { name: /^Закрыть( фильтры)?$/u })
        .click({ timeout: 4000 })
        .catch(() => p.keyboard.press('Escape'));
      await p.waitForTimeout(500);
    },
  },
  {
    id: 'vacancies#filtry',
    root: 'main',
    open: async (p) => {
      // Макет g15 на широком экране снят при высоте 844: подвал листа стоит у нижнего края.
      if ((p.viewportSize()?.width ?? 0) >= 768)
        await p.setViewportSize({ width: 1440, height: 844 });
      await vacanciesV2(p, '/app/vacancies', { row: false });
      // За листом g15 все строки свёрнуты.
      await p
        .getByRole('button', { name: /^Свернуть: /u })
        .first()
        .click({ timeout: 4000 })
        .catch(() => undefined);
      await pickMockFilters(p);
      await settle(p, '[role="dialog"] h2');
    },
  },
  { id: 'vacancies#bez-opyta', root: 'main', open: vacanciesNoExperience },
  {
    id: 'vacancies#po-roli',
    root: 'main',
    open: async (p) => {
      // g05: «Вакансии по роли» открываются из «Карьеры» с ролью в адресе.
      await vacanciesV2(
        p,
        '/app/vacancies?role=Руководитель+проектного+офиса&role=Операционный+директор',
        // Отметок нет. 1440: три строки; 390: тот же список, что в g14.
        (p.viewportSize()?.width ?? 0) < 768
          ? { marks: false }
          : { rows: [MOCK_VACANCIES[0], MOCK_VACANCIES[2], MOCK_VACANCIES[3]], marks: false },
      );
      await pickMockFilters(p);
      await p
        .getByRole('button', { name: /^Закрыть( фильтры)?$/u })
        .click({ timeout: 4000 })
        .catch(() => p.keyboard.press('Escape'));
      await p.waitForTimeout(600);
    },
  },
  {
    id: 'vacancies-saved#sohranennye',
    root: 'main',
    open: async (p) => {
      await openVacancies(p, '/app/vacancies/saved', {
        total: 260,
        savedNames: SAVED_VACANCIES.map(([title, company]) => ({ title, company })),
        itemsMap: mockItemsMap(SAVED_VACANCIES, []),
      });
      await mockSavedRowDetail(p);
      await settle(p, '.vt-wrap .vr, .vt-wrap tbody tr, .vt-wrap li');
    },
  },
  {
    id: 'today#posle-otklika',
    root: 'main',
    open: async (p) => {
      await openWideToday(p, { cabinet: TODAY_CABINET_VACANCIES });
      await settle(p, '[data-b640-node="s03"] h2');
    },
  },
  // g24p, g24v: «Сегодня» после отклика и всплывающее напоминание об интервью.
  { id: 'interview#napominanie', root: 'main', open: (p) => openTodayNotice(p, reminder()) },
  { id: 'interview#posle', root: 'main', open: (p) => openTodayNotice(p, debriefAsk()) },
  ...TODAY_PROMPTS.map(([name, mocks]): ParityState => ({
    id: `today#${name}`,
    root: 'main',
    open: async (p) => {
      await openWideToday(p, mocks);
      await settle(p, '[data-b640-node="s03"] h2');
      await fillRole(p);
    },
  })),
  { id: 'profile#obychnyj', root: 'main', open: profile },
  { id: 'profile#opyta-net', root: 'main', open: profileEmpty },
  {
    id: 'profile#status',
    root: 'main',
    open: async (p) => {
      await profile(p, '/app/profile/status', mockStatus);
      await p
        .locator('.mx-opt[data-status="working"]')
        .click({ timeout: 8000 })
        .catch(() => undefined);
      await p.waitForTimeout(800);
    },
  },
  { id: 'profile#foto', root: 'main', open: (p) => profile(p, '/app/profile/photo', mockPhoto) },
  {
    id: 'profile#mesto',
    root: 'main',
    open: (p) => profile(p, '/app/profile/experience/exp-1', undefined, MESTO_DIARY),
  },
  { id: 'profile#foto-kadr', root: 'main', open: photoCrop },
  {
    id: 'profile-history#istoriya',
    root: 'main',
    open: async (p) => {
      await p.clock.setFixedTime(HISTORY_NOW);
      await profile(p, '/app/profile/history', mockProfileHistory);
    },
  },
  {
    id: 'profile-links#svyazi',
    root: 'main',
    open: async (p) => {
      await profile(p, '/app/profile/connections', mockConnections);
      await p
        .getByRole('button', { name: /^(Написать|Message|Nachricht|Escribir|Escrever):/u })
        .first()
        .click();
      await p.waitForTimeout(500);
    },
  },
  {
    id: 'profile-web#obzor',
    root: 'main',
    open: async (p) => {
      await openOlegFootprint(p, '/app/profile/footprint');
      await settle(p, '[data-b640-node]');
    },
  },
  {
    id: 'profile-finding#nahodka',
    root: 'main',
    open: async (p) => {
      await openOlegFootprint(p, `/app/profile/footprint/findings/${OLEG_FINDING_ID}`);
      await settle(p, '[data-b640-node]');
    },
  },
  {
    id: 'vacancy#vakansiya',
    root: 'main',
    open: async (p) => {
      await openV2Card(p);
      await settle(p, '.vc2-head');
    },
  },
  {
    id: 'responses#spisok',
    root: 'main',
    open: (p) =>
      openList(p, {
        applications: SPISOK_APPLICATIONS,
        auto: [],
        approved: SPISOK_APPROVED,
        forms: SPISOK_FORMS,
        automation: false,
        open: 'r-ladoga',
      }),
  },
  {
    id: 'responses#tri-nedeli',
    root: 'main',
    open: (p) => openThreeWeeks(p),
  },
  { id: 'responses#zametki', root: 'main', open: (p) => openThreeWeeks(p, G20N_NOTES) },
  {
    id: 'responses#po-ploshchadkam',
    root: 'main',
    open: async (p) => {
      await openThreeWeeks(p);
      const sources = p.getByText('По площадкам').first();
      if (await sources.isVisible()) await sources.click();
    },
  },
  { id: 'responses#pusto', root: 'main', open: (p) => responses(p, { applications: [] }) },
  {
    id: 'responses#razbor',
    root: 'main',
    open: async (p) => {
      await p.clock.setFixedTime(RESPONSES_NOW);
      await mockResponses(p, { applications: THREE_WEEKS_APPLICATIONS });
      await p.route('**/api/v1/candidate/applications/rejection-review', (route) =>
        route.fulfill({ json: { data: REVIEW_LOW_DATA } }),
      );
      await p.goto('/app/responses/review', { waitUntil: 'domcontentloaded' });
      await settle(p, '[data-b640-section]');
    },
  },
  {
    id: 'responses#otkaz',
    root: 'main',
    open: async (p) => {
      await p.clock.setFixedTime(RESPONSES_NOW);
      await mockResponses(p, { applications: THREE_WEEKS_APPLICATIONS });
      await p.route('**/api/v1/candidate/applications/rejection-review', (route) =>
        route.fulfill({ json: { data: REVIEW_LOW_DATA } }),
      );
      await p.goto('/app/responses/w-tdev?from=review', { waitUntil: 'domcontentloaded' });
      await settle(p, '[data-b640-section]');
      await p.getByRole('button', { name: 'Опыт' }).click();
    },
  },
  {
    id: 'responses#rekomendacii',
    root: 'main',
    open: async (p) => {
      await p.clock.setFixedTime(RESPONSES_NOW);
      await mockResponses(p, { applications: THREE_WEEKS_APPLICATIONS });
      await p.route('**/api/v1/candidate/applications/rejection-review', (route) =>
        route.fulfill({ json: { data: reviewReadyData() } }),
      );
      await p.goto('/app/responses/review', { waitUntil: 'domcontentloaded' });
      await settle(p, '[data-b640-section]');
    },
  },
  ...reviewStateParts(settle),
  { id: 'apply#hh', root: 'main', open: (p) => openApply(p, false) },
  { id: 'apply#sajt', root: 'main', open: (p) => openApply(p, true) },
  {
    id: 'interview#podgotovka',
    root: 'main',
    open: async (p) => {
      await openPrepMockup(p);
      await settle(p, '[data-b640-node="i01"]');
    },
  },
  {
    id: 'offers#sravnenie',
    root: 'main',
    open: (p) => offers(p, '/app/responses/offers', 'o06', { mockup: 'one' }),
  },
  {
    id: 'offers#dva',
    root: 'main',
    open: (p) => offers(p, '/app/responses/offers', 'o06', { mockup: 'two' }),
  },
  {
    id: 'offers#usloviya',
    root: 'main',
    open: async (p) => {
      await offers(p, '/app/responses/offers/o-med', 'o06a', { mockup: 'one', filledTerms: true });
      await p
        .getByLabel('Вставить текст письма с оффером')
        .fill(
          'Здравствуйте, Олег! Рады предложить вам должность Head of PMO. Оклад 4 500 € в месяц до налога. Первые 3 месяца испытательный срок, оклад на нём 4 000 €. Формат: офис. ДМС и помощь с релокацией. Выход 1 февраля. Просим ответить до 26 декабря.',
        );
    },
  },
  {
    id: 'offers#net',
    root: 'main',
    open: (p) => offers(p, '/app/responses/offers', 'o06', { empty: true }),
  },
  {
    id: 'consultant#dialog',
    root: '.b640 aside.panel-col',
    open: (p) =>
      consultant(p, { state: 'ok', dialogsUsed: 3, dialogsLimit: 10, upgradePlan: 'pro' }, true),
  },
  {
    id: 'consultant#limit',
    root: '.b640 aside.panel-col',
    open: (p) =>
      consultant(
        p,
        { state: 'full', dialogsUsed: 3, dialogsLimit: 3, upgradePlan: 'basic' },
        false,
      ),
  },
];
