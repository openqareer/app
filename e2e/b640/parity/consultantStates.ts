// Сверка «Консультанта» с макетом consultant.html: состояния, до которых нужен путь по панели или свой мок.
// Названия, реплики и цифры — как в макете (Северный Терминал, Гранд Ритейл, Карго Тех).
import type { Page } from '@playwright/test';
import { mockSignedInCabinet } from '../../fixtures/mockSignedInCabinet';
import { consultant } from './states';

export interface ConsultantParityState {
  readonly id: string;
  readonly root: string;
  readonly open: (page: Page) => Promise<void>;
}

const ROOT = '.b640 aside.panel-col';
const SETTLE_MS = 1000;
const AT = '2026-12-10T12:00:00.000Z';
const QUOTA_END = '2027-01-03T09:00:00.000Z';

type Feed = readonly { id: string; role: string; content: string }[];

interface Memory {
  readonly id: string;
  readonly statement: string;
  readonly status: 'proposed' | 'confirmed';
}

interface Base {
  readonly feed?: Feed;
  readonly memory?: readonly Memory[];
  readonly replies?: readonly Record<string, unknown>[];
  readonly history?: readonly string[];
  readonly historyMore?: boolean;
  readonly open?: boolean;
}

const TOPICS = [
  'Почему у Гранд Ритейл 82 %, а у Карго Тех только 71',
  'Что проверить в профиле перед откликами в ритейл',
  'Как ответить про уход с прошлого места',
  'Кому напомнить о себе на этой неделе',
  'Стоит ли целиться выше операционного директора',
  'Как назвать бюджет 140 млн ₽ в резюме',
  'Оффер «Северный Терминал»: торговаться или нет',
  'Почему «Сфера Софт» отказала через день',
  'Что спросят на интервью в «Гранд Ритейл»',
  'Письмо в Карго Тех: что поставить первой строкой',
];

const SHORT_FEED: Feed = [
  { id: 'u1', role: 'user', content: 'А что с Карго Тех?' },
  {
    id: 'a1',
    role: 'assistant',
    content:
      'Карго Тех просит «опыт внедрения учётных систем». В профиле есть проект на 14 складов, но не сказано, вели ли вы его сами. Как было?',
  },
];

const PAST_FEED: Feed = [
  { id: 'p1', role: 'user', content: 'Как назвать бюджет 140 млн ₽ в резюме?' },
  {
    id: 'p2',
    role: 'assistant',
    content:
      'Напишите числом и сроком: «Бюджет 140 млн ₽ в год». Так его найдёт и рекрутёр, и фильтр вакансий.',
  },
];

function summary(id: string, firstPhrase: string) {
  return {
    id,
    stage: 'today',
    openedAt: '2026-11-11T10:00:00.000Z',
    lastMessageAt: '2026-11-11T10:05:00.000Z',
    closedAt: '2026-11-11T11:00:00.000Z',
    messageCount: 2,
    firstPhrase,
    summary: '',
  };
}

const withTime = (feed: Feed) => feed.map((item) => ({ ...item, createdAt: AT }));

/** Эталоны макета сняты в окне высотой 844: панель прижата к низу окна, высота 900 сдвинула бы поле и подвал. */
export async function windowLikeMockup(page: Page): Promise<void> {
  const width = page.viewportSize()?.width ?? 0;
  if (width >= 768) await page.setViewportSize({ width, height: 844 });
}

async function mockBase(page: Page, base: Base): Promise<void> {
  await windowLikeMockup(page);
  await mockSignedInCabinet(page, { cabinetB640: true });
  const feed = base.feed ?? [];
  const memory = (base.memory ?? []).map((item) => ({
    ...item,
    kind: 'fact',
    domain: 'outcome',
    confidence: 'candidate-reported',
    sourceMessageIds: [],
    sensitive: false,
  }));
  await page.route('**/api/v1/candidate/me/messages**', (route) =>
    route.fulfill({ json: { data: withTime(feed), meta: { nextOffset: null } } }),
  );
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
  await page.route('**/api/v1/candidate/billing/quotas', (route) =>
    route.fulfill({
      json: {
        data: {
          plan: 'standard',
          unlimited: false,
          quotas: [],
          fitPercentLimit: null,
          period: { startedAt: '2026-12-01T00:00:00.000Z', endsAt: QUOTA_END },
          consultation: {
            state: 'ok',
            dialogsUsed: 3,
            dialogsLimit: 10,
            upgradePlan: 'pro',
            resetsAt: QUOTA_END,
          },
        },
      },
    }),
  );
  await page.route('**/api/v1/candidate/consultant/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/current')) {
      const data =
        base.open === false
          ? null
          : {
              id: 'current',
              stage: 'today',
              startedAt: AT,
              closedAt: null,
              messages: withTime(feed),
              replies: base.replies ?? [],
              analysisPending: false,
            };
      return route.fulfill({ json: { data } });
    }
    if (path.endsWith('/confirm')) return route.fulfill({ json: { data: { changeId: 'c1' } } });
    return route.fulfill({ status: 404, json: { error: { code: 'not_found', message: 'Нет.' } } });
  });
  await page.route('**/api/v1/candidate/consultant-history**', (route) => {
    const id = new URL(route.request().url()).pathname.split('/consultant-history/')[1];
    if (id) {
      return route.fulfill({
        json: { data: { ...summary(id, TOPICS[5]!), messages: withTime(PAST_FEED) } },
      });
    }
    const data = (base.history ?? []).map((phrase, index) => summary(`c${index}`, phrase));
    return route.fulfill({
      json: { data, meta: { nextCursor: base.historyMore ? 'page-2' : null } },
    });
  });
}

async function show(page: Page, path: string, ready: string): Promise<void> {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.locator(`${ROOT} ${ready}`).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

const PENDING = [
  { id: 'm-budget', statement: 'Северный Терминал, бюджет 140 млн ₽ в год', status: 'proposed' },
] as const;

const FIELD_TEXT = {
  1: 'Что поправить в резюме?',
  3: 'Хочу понять, почему в Карго Тех 71 %, а в Гранд Ритейл 82 %. Чего мне не хватает?',
  7: 'Хочу понять, почему в Карго Тех 71 %, а в Гранд Ритейл 82 %. Чего мне не хватает в профиле? Бюджет я уже назвал, команду тоже. Что ещё можно подтвердить из опыта, чтобы процент вырос до отклика?',
  8: 'Хочу понять, почему в Карго Тех 71 %, а в Гранд Ритейл 82 %. Чего мне не хватает в профиле? Бюджет я уже назвал, команду из шести человек тоже. Что ещё можно подтвердить из опыта, чтобы процент вырос до отклика? Ещё важно, чтобы письмо в Карго Тех начиналось с внедрения учётной системы на 14 складах, потому что это главное требование вакансии. Подскажи, как это написать коротко.',
} as const;

/** Макет показывает поле с обводкой от клавиатуры: уводим фокус и возвращаем без мыши. */
async function keyboardRing(page: Page): Promise<void> {
  await page.evaluate((root) => {
    const field = document.querySelector<HTMLTextAreaElement>(`${root} .cmp-in`);
    field?.blur();
    field?.focus();
  }, ROOT);
  await page.waitForTimeout(200);
}

function typed(id: string, text: string): ConsultantParityState {
  return {
    id,
    root: ROOT,
    open: async (page) => {
      await consultant(
        page,
        { state: 'ok', dialogsUsed: 3, dialogsLimit: 10, upgradePlan: 'pro' },
        true,
      );
      await page.locator(`${ROOT} .cmp-in`).fill(text);
      await page.waitForTimeout(400);
    },
  };
}

async function fakeSpeech(page: Page): Promise<void> {
  await page.addInitScript(() => {
    class Recognition {
      processLocally = true;
      lang = '';
      continuous = false;
      interimResults = false;
      onstart: (() => void) | null = null;
      onresult: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onend: (() => void) | null = null;
      static available = async () => 'available';
      start() {
        setTimeout(() => this.onstart?.(), 0);
      }
      stop() {
        setTimeout(() => this.onend?.(), 0);
      }
      abort() {
        this.stop();
      }
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = Recognition;
  });
}

export const CONSULTANT_PARITY_STATES: readonly ConsultantParityState[] = [
  typed('consultant#pole-1', FIELD_TEXT[1]),
  typed('consultant#pole-3', FIELD_TEXT[3]),
  typed('consultant#pole-7', FIELD_TEXT[7]),
  typed('consultant#pole-skroll', FIELD_TEXT[8]),
  {
    id: 'consultant#diktovka',
    root: ROOT,
    open: async (page) => {
      await fakeSpeech(page);
      await mockBase(page, { feed: SHORT_FEED, memory: PENDING });
      await show(page, '/app/consultant', '.cmp-in');
      await page.locator(`${ROOT} .cmp-mic`).click();
      await page.waitForTimeout(600);
      await keyboardRing(page);
    },
  },
  {
    id: 'consultant#istoriya',
    root: ROOT,
    open: async (page) => {
      await mockBase(page, { memory: PENDING, history: TOPICS, historyMore: true });
      await show(page, '/app/consultant/history', 'li');
    },
  },
  {
    id: 'consultant#net-razgovorov',
    root: ROOT,
    open: async (page) => {
      await mockBase(page, {
        memory: [
          { id: 'm-1', statement: 'Северный Терминал, бюджет 140 млн ₽ в год', status: 'proposed' },
          { id: 'm-2', statement: 'Альфа Девелопмент, команда 12 человек', status: 'proposed' },
        ],
        history: [],
        open: false,
      });
      await show(page, '/app/consultant/history', '.ph2');
    },
  },
  {
    id: 'consultant#razgovor',
    root: ROOT,
    open: async (page) => {
      await mockBase(page, { history: TOPICS });
      await show(page, '/app/consultant?conversation=c5', '.msg');
    },
  },
  {
    id: 'consultant#pravka-rezyume',
    root: ROOT,
    open: async (page) => {
      await mockBase(page, {
        feed: [{ id: 'a1', role: 'assistant', content: 'Исправили первую строку' }],
        replies: [{ messageId: 'a1', actions: [], memoryIds: [], resumeRewordPlace: 'e1' }],
      });
      await page.route('**/api/v1/candidate/resume', (route) =>
        route.fulfill({
          json: {
            data: {
              draft: {
                experience: [{ id: 'e1', employer: 'Северный Терминал', bulletMemoryIds: ['b1'] }],
                factRewrites: [],
                declinedFactIds: [],
              },
            },
          },
        }),
      );
      await page.route('**/api/v1/candidate/experience-fact-rewrite/reword', (route) =>
        route.fulfill({
          json: {
            data: {
              before: 'Руководил операциями терминала',
              proposal: {
                id: 'p1',
                places: [
                  {
                    experienceId: 'e1',
                    bullets: [
                      {
                        text: 'Руководил операциями терминала с бюджетом 140 млн ₽ в год',
                        sourceFactIds: ['m-budget'],
                        replacesMemoryId: 'b1',
                      },
                    ],
                  },
                ],
                leftOutFactIds: [],
              },
            },
          },
        }),
      );
      await show(page, '/app/consultant', '.ec');
      await keyboardRing(page);
    },
  },
  {
    id: 'consultant#zapisi',
    root: ROOT,
    open: async (page) => {
      await mockBase(page, {
        memory: [
          { id: 'm-1', statement: 'Северный Терминал, бюджет 140 млн ₽ в год', status: 'proposed' },
          { id: 'm-2', statement: 'Северный Терминал, команда 6 человек', status: 'proposed' },
          { id: 'm-3', statement: 'Альфа Девелопмент, команда 12 человек', status: 'proposed' },
        ],
      });
      await show(page, '/app/consultant?review=1', '.fc');
      await page.locator(`${ROOT} .fc`).nth(1).getByRole('button', { name: 'Верно' }).click();
      await page.waitForTimeout(600);
    },
  },
];
