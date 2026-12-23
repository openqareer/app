import { mkdirSync } from 'node:fs';
import type {
  ProfilePackageDecision,
  ProfilePackageStatus,
  ProfilePackageView,
} from '../../shared/profilePackage';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';
import { expect, test, type Locator, type Page } from '../fixtures/test';

// B930: правки профиля из рассказа одним пакетом, макеты k11a–k11i на 1440 и 390.
const SHOTS = process.env.B640_SHOTS;
const STORY =
  'В «Финтех Лаб» мы раньше выпускали раз в две недели, сейчас раз в три дня, перевела всё на автотесты. За восемь месяцев наняла шестерых, все остались. Облако стало дешевле на 28 %. В «Сфере Платежи» у меня было 18 человек. Ещё сделали свой сервис сверки платежей: 1,2 млн операций в день, расхождения видно за пять минут. С публичными выступлениями у меня пока слабо';
const REPLY =
  'Главное в рассказе — скорость выпуска и экономия на облаке: с этого и начнём резюме. Сколько команд пользуются сервисом сверки?';
const LAB = 'Финтех Лаб';
const LINES: ProfilePackageView['lines'] = [
  {
    id: 'l1',
    kind: 'about',
    group: '',
    text: 'Руководитель разработки в платёжных системах, команды до 18 человек. Ускорила выпуск с двух недель до трёх дней и снизила расходы на облако на 28 %.',
    previous: 'Руководитель разработки в финтехе.',
  },
  {
    id: 'l2',
    kind: 'result',
    group: LAB,
    text: 'Сократила срок выпуска с двух недель до трёх дней, внедрив автотесты',
    previous: 'Релиз раз в 3 дня вместо 2 недель',
  },
  {
    id: 'l3',
    kind: 'result',
    group: LAB,
    text: 'Наняла 6 инженеров за 8 месяцев, вся группа осталась в команде',
  },
  { id: 'l4', kind: 'result', group: LAB, text: 'Снизила расходы на облако на 28 %' },
  { id: 'l5', kind: 'teamSize', group: 'Сфера Платежи', text: '18' },
  {
    id: 'l6',
    kind: 'project',
    group: 'Сервис сверки платежей',
    text: 'Обрабатывает 1,2 млн операций в день, находит расхождения за 5 минут',
  },
  { id: 'l7', kind: 'skill', group: '', text: 'Найм' },
  { id: 'l8', kind: 'skill', group: '', text: 'Автотесты' },
  { id: 'l9', kind: 'skill', group: '', text: 'Снижение расходов на облако' },
  { id: 'l10', kind: 'skill', group: '', text: 'Сверка платежей' },
];

interface Mocks {
  readonly status?: ProfilePackageStatus;
  readonly single?: boolean;
  readonly clarify?: string;
  readonly failApply?: boolean;
  /** Второй рассказ собирает прежние строки заново вместе с новой. */
  readonly retold?: boolean;
}

const RETOLD: ProfilePackageView['lines'] = [
  { id: 'n0', kind: 'result', group: LAB, text: 'Обучила двух тимлидов' },
  ...LINES.map((line, index) => ({
    ...line,
    id: `n${index + 1}`,
    ...(line.kind === 'result' ? { text: `${line.text}, пересказ` } : {}),
    continues: [`p1:${line.id}`],
  })),
];

const PAST_TITLE = 'Рассказ об опыте в «Финтех Лаб»';
const AFTER = [
  { id: 'u2', role: 'user', content: 'Команд одиннадцать, сервисом пользуются все' },
  {
    ...{ id: 'a2', role: 'assistant' },
    content: 'Одиннадцать команд — хороший масштаб. С него и начнём рассказ о сервисе на интервью.',
  },
].map((message) => ({ ...message, createdAt: '2026-11-13T12:04:00.000Z' }));

async function openPackage(page: Page, mocks: Mocks = {}) {
  await mockSignedInCabinet(page, { cabinetB640: true });
  const at = '2026-11-13T12:02:00.000Z';
  const messages = [
    {
      id: 'u1',
      role: 'user',
      content: mocks.single ? 'В «Сфере Платежи» команда была 18 человек' : STORY,
      createdAt: at,
    },
    {
      id: 'a1',
      role: 'assistant',
      content: mocks.single
        ? '18 человек — уже уровень руководителя отдела, это стоит показать.'
        : REPLY,
      createdAt: at,
    },
  ];
  let kept: Record<string, { off?: boolean; text?: string }> = {};
  let status: ProfilePackageStatus = mocks.status ?? 'proposed';
  const calls: { action: string; body: unknown }[] = [];
  let told: string | null = null;
  let decided = false;
  const pack = () => ({
    id: told ? 'p2' : 'p1',
    messageId: told ?? 'u1',
    messageIds: told ? ['u1', told] : ['u1'],
    status,
    lines: (told ? RETOLD : status === 'preparing' ? [] : mocks.single ? [LINES[4]!] : LINES).map(
      (line) => (kept[line.id] ? { ...line, kept: kept[line.id] } : line),
    ),
    ...(mocks.clarify ? { clarify: mocks.clarify } : {}),
    ...(status === 'applied' ? { appliedCount: LINES.length } : {}),
  });
  const turns: unknown[] = [];
  await page.route('**/api/v1/coach/turn*', (route) => {
    const turn = route.request().postDataJSON();
    turns.push(turn);
    if (mocks.retold) {
      messages.push(
        { id: turn.messageId, role: 'user', content: turn.content, createdAt: at },
        { id: 'a2', role: 'assistant', content: 'Принято.', createdAt: at },
      );
      told = turn.messageId;
    }
    return route.fulfill({ json: { data: { message: 'Принято.', phase: 'discovery' } } });
  });
  await page.route('**/api/v1/candidate/consultant-history**', (route) => {
    const past = {
      id: 'c1',
      stage: 'profile',
      firstPhrase: PAST_TITLE,
      summary: null,
      openedAt: at,
    };
    const row = { ...past, closedAt: at, lastMessageAt: at, messageCount: 4 };
    const opened = new URL(route.request().url()).pathname.endsWith('/c1');
    // Нерешённая карточка стоит под последним рассказом, после решённой разговор ещё шёл.
    const later = status === 'proposed' && !decided ? [] : AFTER;
    const detail = { ...row, messages: [...messages, ...later], packages: [pack()] };
    return route.fulfill({ json: { data: opened ? detail : [row], meta: { nextCursor: null } } });
  });
  await page.route('**/api/v1/candidate/consultant/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    const action = /\/packages\/p[12]\/(\w+)$/u.exec(path)?.[1];
    if (!action) {
      return route.fulfill({
        json: {
          data: {
            ...{ id: 'c1', stage: 'profile', title: 'Рассказ', startedAt: at, closedAt: null },
            ...{ messages, replies: [], packages: [pack()] },
          },
        },
      });
    }
    if (action === 'draft') {
      // Выбор по строкам приходит целиком и возвращается с карточкой, как на сервере.
      const { excluded, edits } = route.request().postDataJSON() as ProfilePackageDecision;
      kept = Object.fromEntries([
        ...edits.map(({ id, text }) => [id, { text }] as const),
        ...excluded.map((id) => [id, { off: true }] as const),
      ]);
      return route.fulfill({ json: { data: pack() } });
    }
    decided = true;
    calls.push({ action, body: route.request().postDataJSON() });
    if (action === 'apply' && mocks.failApply && calls.length === 1) return route.abort();
    const next = {
      apply: 'applied',
      revert: 'reverted',
      restore: 'proposed',
      dismiss: 'dismissed',
    };
    status = next[action as keyof typeof next] as ProfilePackageStatus;
    return route.fulfill({ json: { data: pack() } });
  });
  await page.goto('/app/profile', { waitUntil: 'domcontentloaded' });
  const panel = await openPanel(page);
  return { panel, calls, turns };
}

async function openPanel(page: Page): Promise<Locator> {
  await page
    .getByRole('button', { name: /консультант/iu })
    .or(page.getByRole('link', { name: /консультант/iu }))
    .filter({ visible: true })
    .first()
    .click({ timeout: 20_000 });
  const panel = page.locator('.b640 aside.panel-col');
  await expect(panel.locator('.msg.bot').last()).toBeVisible({ timeout: 20_000 });
  return panel;
}

async function shot(page: Page, name: string) {
  const [panelWide, chatWide] = await page.evaluate(() => {
    const chat = document.querySelector('.panel-col .chat');
    return [
      document.documentElement.scrollWidth - window.innerWidth,
      chat ? chat.scrollWidth - chat.clientWidth : 0,
    ];
  });
  expect([panelWide, chatWide]).toEqual([0, 0]);
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize()!.width}.png` });
}

test('k11a: пакет готовится', async ({ page }) => {
  const { panel } = await openPackage(page, { status: 'preparing' });
  await expect(panel.locator('.pk[aria-busy="true"]')).toContainText('Готовлю правки профиля');
  await shot(page, 'k11a-gotovitsya');
});

test('k11b, k11e, k11g: внести, отменить, вернуть', async ({ page }) => {
  const { panel, calls, turns } = await openPackage(page);
  const card = panel.locator('.pk');
  await expect(card.getByRole('heading', { level: 3 })).toHaveText('Правки профиля · 10');
  // Число и знак процента, число и единица стоят на одной строке.
  await expect(card).toContainText('28\u00a0%');
  await expect(card).toContainText('5\u00a0минут');
  const acts = await card.locator('.pk-acts .btn').first().boundingBox();
  const form = await panel.locator('form.compose').boundingBox();
  expect(form!.y - (acts!.y + acts!.height)).toBeGreaterThanOrEqual(12);
  await shot(page, 'k11b-gotov');

  await card.getByRole('button', { name: 'Внести в профиль' }).click();
  await expect(panel.locator('.pk-done')).toContainText('Внесено: 10');
  await expect(panel.locator('.pk-done').getByRole('link', { name: 'В профиль' })).toBeVisible();
  await shot(page, 'k11e-vneseno');
  await panel.getByRole('button', { name: 'Отменить' }).click();
  await expect(panel.locator('.pk-done')).toContainText('Правки отменены');
  await shot(page, 'k11g-otmeneno');
  await panel.getByRole('button', { name: 'Вернуть', exact: true }).click();
  await expect(card.getByRole('button', { name: 'Внести в профиль' })).toBeVisible();
  expect(calls.map(({ action }) => action)).toEqual(['apply', 'revert', 'restore']);

  // Отметка пакета уходит с каждым вопросом.
  const field = panel.getByLabel('Ваш вопрос ИИ-консультанту');
  await field.fill('Ещё я обучила двоих');
  await field.press('Enter');
  await expect.poll(() => turns).toMatchObject([{ profilePackage: true }]);
});

test('k11c, k11d: строка правится на месте, исключается, навык выключается', async ({ page }) => {
  const { panel, calls } = await openPackage(page);
  await panel.getByRole('button', { name: /Исправить: Сократила/u }).click();
  await expect(panel.getByLabel('Текст правки')).toBeFocused();
  const save = await panel.getByRole('button', { name: 'Сохранить' }).boundingBox();
  const bar = await panel.locator('.pk-acts').boundingBox();
  expect(save!.y + save!.height).toBeLessThanOrEqual(bar!.y);
  await shot(page, 'k11c-pravka-stroki');
  await panel.getByLabel('Текст правки').fill('Сократила срок выпуска до трёх дней');
  await panel.getByRole('button', { name: 'Сохранить' }).click();
  await panel
    .getByRole('checkbox', { name: /Снизила расходы на облако/u })
    .last()
    .uncheck();
  await expect(panel.locator('.pk h3')).toHaveText('Правки профиля · 9');
  await panel.locator('.pk-i.is-off').evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await shot(page, 'k11d-stroka-isklyuchena');
  const skill = panel.getByRole('button', { name: 'Найм' });
  await skill.click();
  await expect(skill).toHaveAttribute('aria-pressed', 'false');
  await expect(skill).toHaveCSS('border-style', 'dashed');
  await expect(skill).toHaveCSS('text-decoration-line', 'line-through');
  await shot(page, 'k11d2-navyk-vyklyuchen');
  await panel.getByRole('button', { name: 'Внести в профиль' }).click();
  await expect
    .poll(() => calls)
    .toEqual([
      {
        action: 'apply',
        body: {
          excluded: ['l4', 'l7'],
          edits: [{ id: 'l2', text: 'Сократила срок выпуска до трёх дней' }],
        },
      },
    ]);
});

test('решения по карточке переживают перезагрузку', async ({ page }) => {
  const { panel, calls } = await openPackage(page);
  await panel.getByRole('button', { name: /Исправить: Сократила/u }).click();
  await panel.getByLabel('Текст правки').fill('Сократила срок выпуска до трёх дней');
  await panel.getByRole('button', { name: 'Сохранить' }).click();
  const saved = page.waitForResponse((response) => response.url().endsWith('/draft'));
  await panel.getByRole('button', { name: 'Найм' }).click();
  await saved;
  await page.reload({ waitUntil: 'domcontentloaded' });
  // Панель может открыться сама: её состояние живёт в адресе.
  const again = (await page.locator('.b640 aside.panel-col .pk').isVisible())
    ? page.locator('.b640 aside.panel-col')
    : await openPanel(page);
  await expect(again.locator('.pk h3')).toHaveText('Правки профиля · 9');
  await expect(again.getByRole('button', { name: 'Найм' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await again.getByRole('button', { name: 'Внести в профиль' }).click();
  await expect
    .poll(() => calls)
    .toEqual([
      {
        action: 'apply',
        body: {
          excluded: ['l7'],
          edits: [{ id: 'l2', text: 'Сократила срок выпуска до трёх дней' }],
        },
      },
    ]);
});

test('второй рассказ: выключенное и поправленное остаётся, новое включено', async ({ page }) => {
  const { panel, calls } = await openPackage(page, { retold: true });
  await panel.getByRole('button', { name: /Исправить: Сократила/u }).click();
  await panel.getByLabel('Текст правки').fill('Сократила срок выпуска до трёх дней');
  await panel.getByRole('button', { name: 'Сохранить' }).click();
  await panel
    .getByRole('checkbox', { name: /Снизила расходы на облако/u })
    .last()
    .uncheck();
  await panel.getByRole('button', { name: 'Найм' }).click();
  const field = panel.getByLabel('Ваш вопрос ИИ-консультанту');
  await field.fill('Ещё я обучила двух тимлидов');
  await field.press('Enter');

  await expect(panel.locator('.pk h3')).toHaveText('Правки профиля · 9');
  await expect(panel.locator('.pk')).toHaveCount(1);
  await expect(panel.getByRole('checkbox', { name: 'Обучила двух тимлидов' })).toBeChecked();
  await expect(
    panel.getByRole('checkbox', { name: 'Сократила срок выпуска до трёх дней' }),
  ).toBeChecked();
  await expect(
    panel.getByRole('checkbox', { name: /Снизила расходы на облако.*пересказ/u }),
  ).not.toBeChecked();
  await expect(panel.getByRole('button', { name: 'Найм' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await panel.getByRole('button', { name: 'Внести в профиль' }).click();
  await expect
    .poll(() => calls)
    .toEqual([
      {
        action: 'apply',
        body: {
          excluded: ['n4', 'n7'],
          edits: [{ id: 'n2', text: 'Сократила срок выпуска до трёх дней' }],
        },
      },
    ]);
});

test('k11f: не внеслось — повтор на месте', async ({ page }) => {
  const { panel } = await openPackage(page, { failApply: true });
  await panel.getByRole('button', { name: 'Внести в профиль' }).click();
  const error = panel.locator('.pk [role="alert"]');
  await expect(error).toContainText('Не внеслось');
  await error.scrollIntoViewIfNeeded();
  await panel.locator('.chat').evaluate((node) => (node.scrollTop = node.scrollHeight));
  await shot(page, 'k11f-oshibka');
  await error.getByRole('button', { name: 'Повторить' }).click();
  await expect(panel.locator('.pk-done')).toContainText('Внесено: 10');
});

test('k11h: один факт; вопрос о сроке стоит строкой ответа', async ({ page }) => {
  const { panel } = await openPackage(page, { single: true });
  await expect(panel.locator('.pk h3')).toHaveText('Правка профиля');
  await shot(page, 'k11h-odin-fakt');
});

test('вопрос о сроке — строка в ответе консультанта', async ({ page }) => {
  const clarify = '«За два года» больше, чем длится «Финтех Лаб» по датам. Как правильно?';
  const { panel } = await openPackage(page, { clarify });
  await expect(panel.locator('.msg.bot').last()).toContainText('Как правильно?');
  await panel
    .locator('.msg.bot')
    .last()
    .evaluate((node) => node.scrollIntoView({ block: 'start' }));
  await shot(page, 'k11j-vopros-o-sroke');
});

test('k11i: пакет — одна строка «Истории» с отменой', async ({ page }) => {
  await mockSignedInCabinet(page, { cabinetB640: true });
  const entry = (over: object) => ({
    ...{ id: 'h1', actor: 'consultant', section: 'package', kind: 'value', itemId: null },
    ...{ label: 'Рассказ об опыте', previousText: '', appliedText: '10 правок' },
    ...{ createdAt: '2026-11-13T12:05:00.000Z', revertedAt: null, revertable: true },
    ...over,
  });
  const packageLines = LINES.map(({ kind, group, text }) => ({ kind, group, text }));
  await page.route('**/api/v1/candidate/profile/history?**', (route) =>
    route.fulfill({
      json: {
        data: {
          entries: [
            entry({ packageLines }),
            entry({
              ...{ id: 'h2', section: 'skills', label: 'Kubernetes', appliedText: 'Kubernetes' },
              createdAt: '2026-11-12T12:05:00.000Z',
            }),
          ],
          ...{ total: 2, page: 0, pageSize: 20, counts: { edits: 2, actions: 0 } },
        },
      },
    }),
  );
  await page.goto('/app/profile/history', { waitUntil: 'domcontentloaded' });
  const row = page.locator('.hx-w-ed').first();
  await expect(row).toContainText('Рассказ об опыте · 10 правок', { timeout: 20_000 });
  await expect(row.locator('.hx-pack li')).toHaveText([
    'О себе · новый текст',
    'Финтех Лаб · 3\u00a0результата',
    'Сфера Платежи · команда 18\u00a0человек',
    'Проекты · Сервис сверки платежей',
    'Навыки · Найм, Автотесты, Снижение расходов на облако, Сверка платежей',
  ]);
  await expect(row.getByRole('button', { name: /Отменить/u })).toBeVisible();
  await shot(page, 'k11i-istoriya');
});

/** Пары кусков текста, которые лежат друг на друге: у сжатой в ноль колонки заголовок накрывает список. */
const overlaps = (row: Locator) =>
  row.evaluate((node) => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const pieces: { text: string; rects: DOMRect[] }[] = [];
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent?.trim();
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      const rects = [...range.getClientRects()].filter(({ width }) => width > 1);
      if (text && rects.length > 0) pieces.push({ text, rects });
    }
    const crosses = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4;
    return pieces.flatMap((one, index) =>
      pieces
        .slice(index + 1)
        .filter((two) => one.rects.some((a) => two.rects.some((b) => crosses(a, b))))
        .map((two) => `${one.text} × ${two.text}`),
    );
  });

for (const width of [768, 1024, 1176]) {
  test(`«История» на ${width}: текст карточки не налезает на список`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'ширину задаёт сам тест');
    await page.setViewportSize({ width, height: 900 });
    await mockSignedInCabinet(page, { cabinetB640: true });
    // Длинный перечень навыков: он и отнимал ширину у заголовка.
    const skills = ['Управление продуктом', 'Непрерывная поставка', 'Разработка через тесты'];
    const packageLines = [
      ...LINES.map(({ kind, group, text }) => ({ kind, group, text })),
      ...[...skills, 'Продуктовая аналитика', 'Защита персональных данных'].map((text) => ({
        ...{ kind: 'skill', group: '', text },
      })),
    ];
    const entry = (id: string, over: object) => ({
      ...{ id, actor: 'consultant', section: 'package', kind: 'value', itemId: null },
      ...{ label: 'Рассказ об опыте', previousText: '', appliedText: '23 правки' },
      ...{ createdAt: '2026-11-13T12:05:00.000Z', revertedAt: null, revertable: false },
      ...over,
    });
    const undone = { revertedAt: '2026-11-13T12:10:00.000Z' };
    const entries = [
      entry('applied', { packageLines, revertable: true }),
      entry('undone', { packageLines, ...undone }),
      entry('bare', { packageLines: [], revertable: true }),
      entry('bare-undone', { packageLines: [], ...undone }),
    ];
    await page.route('**/api/v1/candidate/profile/history?**', (route) =>
      route.fulfill({
        json: {
          data: {
            ...{ entries, total: entries.length, page: 0, pageSize: 20 },
            counts: { edits: entries.length, actions: 0 },
          },
        },
      }),
    );
    await page.goto('/app/profile/history', { waitUntil: 'domcontentloaded' });
    const rows = page.locator('.hx-row, .hx-w-ed');
    await expect(rows).toHaveCount(entries.length, { timeout: 20_000 });
    await shot(page, `istoriya-${width}`);
    for (const row of await rows.all()) {
      const title = row.getByText(/Рассказ об опыте/u).first();
      await expect(title).toBeVisible();
      expect((await title.boundingBox())!.width).toBeGreaterThan(150);
      expect(await overlaps(row)).toEqual([]);
    }
  });
}

/** Прошлый разговор из «Всех разговоров», макеты k12a–k12c. */
async function openPast(page: Page, mocks: Mocks) {
  const { calls } = await openPackage(page, mocks);
  const panel = page.locator('.b640 aside.panel-col');
  await panel.locator('.ph-back').click();
  await panel.getByRole('link', { name: PAST_TITLE }).click();
  await expect(panel.locator('.conv-foot .btn')).toHaveText('Продолжить разговор');
  return { panel, calls };
}

test('k12a, k12b: внесённое в прошлом разговоре отменяется и возвращается', async ({ page }) => {
  const { panel, calls } = await openPast(page, { status: 'applied' });
  const done = panel.locator('.pk-done');
  await expect(done).toContainText('Внесено: 10');
  await expect(done.getByRole('link', { name: 'В профиль' })).toBeInViewport();
  await shot(page, 'k12a-vneseno-proshlyj');
  await done.getByRole('button', { name: 'Отменить' }).click();
  await expect(done).toContainText('Правки отменены');
  await expect(done).toBeInViewport();
  await shot(page, 'k12b-otmeneno-proshlyj');
  await done.getByRole('button', { name: 'Вернуть' }).click();
  await expect(panel.locator('.pk h3')).toHaveText('Правки профиля · 10');
  await expect(panel.locator('.pk h3')).toBeInViewport();
  await expect(panel.locator('.conv-foot .btn')).toBeVisible();
  expect(calls.map(({ action }) => action)).toEqual(['revert', 'restore']);
});

test('k12c: нерешённая карточка прошлого разговора вносится там же', async ({ page }) => {
  const { panel, calls } = await openPast(page, {});
  await expect(panel.locator('.pk h3')).toBeInViewport();
  const acts = await panel.locator('.pk-acts .btn').first().boundingBox();
  const more = await panel.locator('.conv-foot .btn').boundingBox();
  expect(more!.y - (acts!.y + acts!.height)).toBeGreaterThanOrEqual(8);
  await shot(page, 'k12c-ne-resheno-proshlyj');
  await panel.getByRole('button', { name: 'Найм' }).click();
  await panel.getByRole('button', { name: 'Внести в профиль' }).click();
  await expect(panel.locator('.pk-done')).toBeInViewport();
  expect(calls).toEqual([{ action: 'apply', body: { excluded: ['l7'], edits: [] } }]);
});
