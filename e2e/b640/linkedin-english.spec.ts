import { expect, test, type Page } from '../fixtures/test';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';
import { expectEnglish, speakEnglish, uiLabel } from './englishCabinet';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const ROOT = '[data-testid="cabinet-b640"]';
const PROFILE = '/app/profile/linkedin';
const POSTS = '/app/profile/linkedin/posts';
const FEED = '/app/profile/linkedin/feed';
const API = '**/api/v1/candidate';
const AT = '2030-01-15T10:00:00.000Z';

const data = (value: unknown) => ({ json: { data: value } });
const failure = { status: 500, json: { error: { code: 'internal', message: 'x' } } };
const pageOf = (items: readonly unknown[]) => ({
  items,
  total: items.length,
  offset: 0,
  limit: 20,
});

const offer = (key: string, variants: readonly string[], doneAt: string | null = null) => ({
  key,
  variants,
  doneAt,
});
const place = (id: string, label: string, current: string, text?: string, doneAt?: string) => ({
  id,
  label,
  current,
  offer: text ? offer(`experience:${id}`, [text], doneAt ?? null) : null,
});

/** Семь разделов: предложения с двумя вариантами, места работы, раздел без данных. */
function sections(doneAt: string | null = null) {
  return [
    {
      id: 'headline',
      current: 'Операционный директор',
      offer: offer('headline', ['Операционный директор · склады', 'Директор по операциям'], doneAt),
    },
    {
      id: 'about',
      current: 'Руковожу складской сетью.',
      offer: offer('about', ['Руковожу складской сетью: 12 складов, 340 человек.'], doneAt),
    },
    {
      id: 'experience',
      current: null,
      offer: null,
      places: [
        place(
          'e1',
          'Северный Терминал · Операционный директор',
          'Склады.',
          'Сеть из 12 складов.',
          doneAt ?? undefined,
        ),
        place('e2', 'Сфера Софт · Руководитель проектов', 'Внедрения.'),
        place(
          'e3',
          'Карта Технологии · Аналитик',
          'Отчёты.',
          'Строил отчёты.',
          doneAt ?? undefined,
        ),
        place('e4', 'Нордстрой · Инженер', 'Сметы.'),
      ],
    },
    { id: 'education', current: null, offer: null },
    { id: 'courses', current: 'Управление проектами · 2023', offer: null },
    {
      id: 'skills',
      current: 'Планирование · Склады',
      offer: offer('skills', ['Планирование · Склады · Логистика'], doneAt),
    },
    { id: 'languages', current: 'Русский — родной · Английский — B2', offer: null },
  ];
}

const draft = (index: number, status: string, kind = 'post') => ({
  id: `d${index}`,
  kind,
  status,
  topic: `Тема ${index}`,
  text: `Текст черновика ${index}`,
  ...(status === 'published' ? { publishedAt: '2026-11-04T10:00:00.000Z' } : {}),
});

const POST_DRAFTS = [
  draft(1, 'draft'),
  draft(2, 'copied'),
  draft(3, 'approved'),
  draft(4, 'published'),
];

const feedPost = (index: number, state = 'draft') => ({
  draftId: `f${index}`,
  postUrl: index === 1 ? 'https://www.linkedin.com/posts/example' : null,
  postExcerpt: `Пост о складе ${index}. Подробности ниже в тексте.`,
  comment: `Комментарий ${index}`,
  state,
  createdAt: '2026-11-18T10:00:00.000Z',
  scheduledAt: state === 'draft' ? null : AT,
});

const queueItem = (index: number) => ({
  id: `q${index}`,
  draftId: `c${index}`,
  kind: 'comment',
  text: `Комментарий в очереди ${index}`,
  scheduledAt: AT,
  state: 'queued',
  updatedAt: AT,
  remindedAt: null,
  openUrl: null,
});

const journalEvents = [
  {
    id: 'queue:1',
    kind: 'post_published',
    at: '2026-11-04T10:00:00.000Z',
    text: 'Пост о складе',
    url: null,
    contact: null,
  },
  {
    id: 'queue:2',
    kind: 'comment_published',
    at: '2026-11-05T10:00:00.000Z',
    text: 'Комментарий',
    url: null,
    contact: null,
  },
  {
    id: 'queue:3',
    kind: 'removed',
    at: '2026-11-06T10:00:00.000Z',
    text: 'Снятый комментарий',
    url: null,
    contact: null,
  },
  {
    id: 'reply:9',
    kind: 'replied',
    at: '2026-11-07T10:00:00.000Z',
    text: null,
    url: null,
    contact: { id: '9', name: 'Павел Иванов' },
  },
];

const STRATEGY = {
  voiceSamples: [
    { title: 'Итоги квартала', kind: 'post', text: 'Мы закрыли квартал.' },
    { title: 'Письмо коллеге', kind: 'letter', text: 'Добрый день.' },
  ],
  audience: 'Руководители складов и логистики',
  topics: ['Склады', 'Найм', 'Автоматизация'],
  frequency: 'weekly',
};

interface Options {
  readonly profile?: unknown;
  readonly drafts?: readonly unknown[];
  readonly failDrafts?: boolean;
  readonly feed?: readonly unknown[];
  readonly failFeed?: boolean;
  readonly queue?: readonly unknown[];
  readonly journal?: readonly unknown[];
  readonly failJournal?: boolean;
  readonly strategy?: unknown;
  readonly failStrategy?: boolean;
  readonly topics?: readonly unknown[];
  readonly app?: boolean;
}

/** Мост приложения: API идёт через desktop_native_fetch в обычный fetch, его ловят моки. */
async function pretendApp(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('openqareer_session_token', 'desktop-e2e-session');
    Object.assign(window, {
      isTauri: true,
      __TAURI_INTERNALS__: {
        invoke: async (command: string, args: { request: RequestInit & { url: string } }) => {
          if (command !== 'desktop_native_fetch') return null;
          const { url, ...init } = args.request;
          const response = await fetch(url, { ...init, body: init.body || undefined });
          return {
            status: response.status,
            ok: response.ok,
            headers: Object.fromEntries(response.headers.entries()),
            body: await response.text(),
          };
        },
        transformCallback: () => 0,
      },
    });
  });
}

async function mock(page: Page, options: Options = {}): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true, billing: { initialPlan: 'max' } });
  if (options.app) await pretendApp(page);
  await page.route(`${API}/connections`, (route) =>
    route.fulfill(
      data([
        {
          platform: 'linkedin',
          available: true,
          capabilities: ['profile_read'],
          importsCareerHistory: true,
          status: 'imported',
          importedAt: '2026-11-03T09:40:00.000Z',
        },
      ]),
    ),
  );
  await page.route(`${API}/b640/linkedin/profile`, (route) =>
    route.fulfill(
      data(options.profile ?? { kind: 'ready', sections: sections(), rewriting: false }),
    ),
  );
  await page.route(`${API}/b640/linkedin/rhythm`, (route) =>
    route.fulfill(
      data({
        postsPerWeek: 1,
        days: ['fri'],
        time: '10:00',
        timezone: 'Europe/Moscow',
        comments: {
          perDay: 2,
          days: ['mon', 'tue', 'wed', 'thu', 'fri'],
          from: '10:00',
          to: '18:00',
        },
      }),
    ),
  );
  await page.route(`${API}/b640/linkedin/queue?*`, (route) =>
    route.fulfill(data({ ...pageOf(options.queue ?? []), paused: false })),
  );
  await page.route(`${API}/b640/linkedin/feed-posts?*`, (route) =>
    options.failFeed ? route.fulfill(failure) : route.fulfill(data(pageOf(options.feed ?? []))),
  );
  await page.route(`${API}/b640/linkedin/journal?*`, (route) => {
    if (options.failJournal) return route.fulfill(failure);
    const events = options.journal ?? [];
    return route.fulfill(
      data({
        events,
        total: events.length,
        offset: 0,
        limit: 20,
        month: { month: '2026-11-01', posts: 1, comments: 1, replies: 1 },
      }),
    );
  });
  await page.route(`${API}/drafts?*`, (route) =>
    options.failDrafts ? route.fulfill(failure) : route.fulfill(data(options.drafts ?? [])),
  );
  await page.route(`${API}/drafts/topics?*`, (route) =>
    route.fulfill(
      data({
        items: options.topics ?? [
          {
            id: 'a'.repeat(64),
            title: 'Бюджет 140 млн ₽ в год',
            source: 'Резюме',
            sourceRef: 'resume:1',
          },
        ],
        total: 1,
        cadence: { timezone: 'UTC', lastPublishedAt: null, nextAllowedAt: null, canPublish: true },
      }),
    ),
  );
  await page.route(`${API}/linkedin/strategy`, (route) =>
    options.failStrategy
      ? route.fulfill(failure)
      : route.fulfill(
          data(
            options.strategy ?? {
              voiceSamples: [],
              audience: '',
              topics: [],
              frequency: 'biweekly',
            },
          ),
        ),
  );
  await page.route(`${API}/text-variants?*`, (route) =>
    route.fulfill(data({ variants: [], remaining: 3 })),
  );
  await page.route(`${API}/b640/app-preferences`, (route) =>
    route.fulfill(data({ moneyCurrency: null, theme: null, linkedinImportProfile: true })),
  );
}

type Opener = (page: Page) => Promise<unknown>;
const at =
  (path: string, options: Options = {}): Opener =>
  async (page) => {
    await mock(page, options);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  };

const label = (russian: string): string =>
  RUSSIAN ? (russian.split('{')[0] ?? '').trim() : uiLabel(russian);

/** Открывает экран и нажимает кнопку или ссылку, которая что-то раскрывает. */
const thenClick =
  (path: string, options: Options, russian: string): Opener =>
  async (page) => {
    await at(path, options)(page);
    const name = label(russian);
    const target = page
      .getByRole('button', { name })
      .or(page.getByRole('link', { name }))
      .or(page.locator('summary', { hasText: name }));
    await target.first().click({ timeout: 20_000 });
  };

const NAMES = {
  rhythm: 'Настроить',
  bring: 'Добавить пост',
  addText: 'Добавить текст',
  rowMenu: 'Ещё действия: комментарий {text}',
} as const;

const wide = { feed: [feedPost(1), feedPost(2), feedPost(3)], queue: [queueItem(1), queueItem(2)] };

/** `[имя, как открыть, корень проверки]`: диалог переноса живёт вне кабинета, его читаем по `body`. */
const STATES: readonly (readonly [string, Opener, string?])[] = [
  ['profile', at(PROFILE)],
  [
    'profile-done',
    at(PROFILE, {
      profile: { kind: 'ready', sections: sections('2026-11-19T12:30:00.000Z'), rewriting: false },
    }),
  ],
  [
    'profile-empty',
    at(PROFILE, {
      profile: {
        kind: 'ready',
        sections: sections().map((section) => ({
          ...section,
          offer: null,
          places: section.places?.map((item) => ({ ...item, offer: null })),
        })),
        rewriting: false,
      },
    }),
  ],
  ['profile-no-import', at(PROFILE, { profile: { kind: 'no_import' } })],
  ['profile-app-off', at(PROFILE, { profile: { kind: 'no_import' }, app: true })],
  ['posts', at(POSTS, { drafts: POST_DRAFTS, feed: [] })],
  ['posts-empty', at(POSTS)],
  ['posts-error', at(POSTS, { failDrafts: true })],
  ['post-draft', at(`${POSTS}?post=d1`, { drafts: POST_DRAFTS })],
  ['post-queued', at(`${POSTS}?post=d3`, { drafts: POST_DRAFTS, queue: [queueItem(3)] })],
  ['post-published', at(`${POSTS}?post=d4`, { drafts: POST_DRAFTS })],
  ['new-post', at(`${POSTS}?view=new`, { strategy: STRATEGY })],
  ['strategy', at(`${POSTS}?view=strategy`, { strategy: STRATEGY })],
  ['strategy-empty', at(`${POSTS}?view=strategy`)],
  ['strategy-add-text', thenClick(`${POSTS}?view=strategy`, { strategy: STRATEGY }, NAMES.addText)],
  ['strategy-error', at(`${POSTS}?view=strategy`, { failStrategy: true })],
  ['comments', at(FEED, wide)],
  ['comments-empty', at(FEED)],
  ['comments-error', at(FEED, { failFeed: true })],
  ['comments-bring', thenClick(FEED, wide, NAMES.bring)],
  ['queue', at(`${FEED}?stage=queue`, wide)],
  ['queue-empty', at(`${FEED}?stage=queue`)],
  ['queue-rhythm', thenClick(`${FEED}?stage=queue`, wide, NAMES.rhythm)],
  ['queue-row-menu', thenClick(`${FEED}?stage=queue`, wide, NAMES.rowMenu)],
  ['sent', at(`${FEED}?stage=sent`, { ...wide, journal: journalEvents })],
  ['sent-empty', at(`${FEED}?stage=sent`)],
  ['sent-error', at(`${FEED}?stage=sent`, { failJournal: true })],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.ls-state')).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
}

test.describe('B845: LinkedIn на английском', () => {
  test.beforeEach(async ({ page }) => {
    if (!RUSSIAN) await speakEnglish(page);
  });

  for (const [name, open, root] of STATES) {
    test(`${name}: без русского текста, обрезки и прокрутки вбок`, async ({ page }, testInfo) => {
      await open(page);
      await settled(page);
      if (SHOTS) {
        await page.screenshot({
          path: `${SHOTS}/linkedin-${name}-${RUSSIAN ? 'ru' : 'en'}-${testInfo.project.name}.png`,
          fullPage: true,
        });
      }
      if (!RUSSIAN) await expectEnglish(page, root ?? ROOT);
    });
  }

  test('перенос комментария: диалог целиком по-английски', async ({ page }) => {
    test.skip(RUSSIAN, 'проверка английского');
    await thenClick(`${FEED}?stage=queue`, wide, NAMES.rowMenu)(page);
    await page.getByRole('menuitem', { name: label('Перенести') }).click();
    await expect(page.getByRole('dialog', { name: label('Перенести комментарий') })).toBeVisible();
    await expectEnglish(page, 'body');
  });
});
