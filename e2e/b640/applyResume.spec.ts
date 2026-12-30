import { installDesktopApiTestBridge } from '../../scripts/desktop-api-test-bridge.mjs';
import { installHhWindow } from './hhApplyFixture';
import { expect, test, type Page, type Route } from '../fixtures/test';
import { expectGates } from './gates';
import { mockResponses, siteDraft } from './responsesFixture';
import { openApplySheet, phone, expectApplyStep } from './applyPhone';
import { FULL } from './resumeDocumentFixture';

async function open(
  page: Page,
  document: object,
  edits = (route: Route) => route.fulfill({ json: { data: { edits: [], lang: 'ru' } } }),
) {
  await mockResponses(page, { applications: siteDraft() });
  await page.route('**/api/v1/candidate/b640/vacancies/*', (route) =>
    route.fulfill({
      status: 404,
      json: { error: { code: 'vacancy_not_found', message: 'Вакансия не найдена.' } },
    }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/resume-edits', edits);
  await page.route('**/api/v1/candidate/vacancies/*/letter-approvals/latest', (route) =>
    route.fulfill({ json: { data: { approval: null } } }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-resume', (route) =>
    route.fulfill({ json: { data: { ready: true, versionId: 'v-1' } } }),
  );
  await page.route('**/api/v1/candidate/resume/versions/v-1', (route) =>
    route.fulfill({
      json: {
        data: {
          version: { id: 'v-1', title: 'Head of Engineering', revision: 1, snapshot: { document } },
          currentMasterRevision: 'r',
        },
      },
    }),
  );
  await page.goto('/app/responses/a-draft/letter?step=resume', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('article', { name: 'Резюме' })).toBeVisible({ timeout: 15_000 });
}

test.describe('B785: шаг «Резюме» по макету o03', () => {
  test('лист, шаблон и скачивание PDF и DOCX', async ({ page }) => {
    const sent: Array<{ format: string; template: string; resume: Record<string, unknown> }> = [];
    await open(page, FULL);
    await page.route('**/api/v1/candidate/resume-builder/export', (route) => {
      sent.push(route.request().postDataJSON());
      return route.fulfill({ body: 'file', contentType: 'application/octet-stream' });
    });
    const sheet = page.getByRole('article', { name: 'Резюме' });
    await expect(sheet).toContainText('Руковожу платформой 8 лет');
    await expect(sheet).toContainText('Английский (C1)');
    await expect(sheet).toContainText('2021 — сейчас');
    await expectGates(page);
    const chosen = page.waitForRequest(
      (request) => request.method() === 'PUT' && request.url().endsWith('/resume-edits'),
    );
    await page.getByLabel('Шаблон резюме').selectOption('modern');
    expect((await chosen).postDataJSON()).toEqual({ action: 'template', template: 'modern' });
    await expect(sheet).toHaveClass(/cv-modern/u);
    for (const name of ['PDF', 'DOCX']) {
      await page.getByRole('button', { name: 'Скачать' }).click();
      const download = page.waitForEvent('download');
      await page.getByRole('menuitem', { name }).click();
      expect((await download).suggestedFilename()).toBe(`Марина Соколова.${name.toLowerCase()}`);
      await expect(page.getByRole('button', { name: 'Скачать' })).toBeEnabled();
    }
    expect(sent.map((item) => [item.format, item.template])).toEqual([
      ['pdf', 'modern'],
      ['docx', 'modern'],
    ]);
    expect(sent[0]?.resume).toMatchObject({ about: FULL.about, languages: 'Английский (C1)' });
  });

  test('одна страница отклика: превью листа и «Открыть» окном', async ({ page }) => {
    await open(page, FULL);
    await page.goto('/app/responses/a-draft/letter', { waitUntil: 'domcontentloaded' });
    const preview = page.locator('.ap-peek .cv-stage');
    await expect(preview).toBeVisible({ timeout: 15_000 });
    expect((await preview.boundingBox())?.height).toBeLessThanOrEqual(480);
    await page.getByRole('button', { name: 'Открыть', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Резюме' });
    await expect(dialog.getByRole('article', { name: 'Резюме' })).toBeVisible();
    await expect(dialog).toContainText('Английский');
  });

  test('меню закрывается по Esc, ошибка файла видна', async ({ page }) => {
    await open(page, FULL);
    await page.route('**/api/v1/candidate/resume-builder/export', (route) =>
      route.fulfill({ status: 500, json: { error: { message: 'Сборщик файла занят.' } } }),
    );
    const button = page.getByRole('button', { name: 'Скачать' });
    await button.click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem', { name: 'PDF' })).toBeHidden();
    await expect(button).toBeFocused();
    await button.click();
    await page.getByRole('menuitem', { name: 'PDF' }).click();
    await expect(page.getByText('Сборщик файла занят.')).toBeVisible();
  });

  test('правка отменяется, меняется и остаётся в списке; даты без конца', async ({ page }) => {
    const state = {
      cancelled: false,
      text: 'Перевела платформу на Kubernetes без остановки сервиса, 2024',
    };
    const edits = () => [{ id: '1:c', why: 'Kubernetes', ...state }];
    const sent: object[] = [];
    const handler = (route: Route) => {
      if (route.request().method() === 'PUT') {
        const body = route.request().postDataJSON();
        sent.push(body);
        if (body.action === 'text') state.text = body.text;
        else state.cancelled = body.action === 'cancel';
      }
      return route.fulfill({ json: { data: { edits: edits(), lang: 'ru' } } });
    };
    const gap = { ...FULL.experience[1]!, endDate: null };
    await open(page, { ...FULL, experience: [FULL.experience[0], gap] }, handler);
    // 390 (B843, макет g06): заголовок экрана — куда уходит отклик, «Резюме» названо листом.
    if (phone(page)) await expectApplyStep(page, 'Резюме');
    else await expect(page.getByRole('heading', { level: 1 })).toHaveText('Отклик');
    await expect(page.getByRole('heading', { name: '1 правка под эту вакансию' })).toBeVisible();
    await expect(page.getByText('Даты в «Сфера Платежи»')).toHaveCount(1);
    await page.getByText('Что изменено · 1').click();
    await expectGates(page);
    const list = page.getByRole('list', { name: 'Правки под вакансию' });
    await list.getByRole('button', { name: 'Отменить' }).click();
    await expect(page.getByText('Что изменено · 0')).toBeVisible();
    await list.getByRole('button', { name: 'Вернуть' }).click();
    await list.getByRole('button', { name: 'Изменить' }).click();
    await list.getByLabel('Текст правки').fill('Платформа на Kubernetes');
    await expectGates(page);
    await list.getByRole('button', { name: 'Сохранить' }).click();
    await expect(list).toContainText('Платформа на Kubernetes');
    await expect(page.getByRole('button', { name: 'Одобрить резюме' })).toBeEnabled();
    expect(sent).toHaveLength(3);
  });

  test('состав: убрать, вернуть, вытесненное видно сразу, нет места, вернуть как было', async ({
    page,
  }, info) => {
    const bullet = (id: string, text: string) => ({
      id: `experience:${id}`,
      section: 'experience',
      place: { id: 'e1', name: 'Финтех Лаб' },
      text,
    });
    const skill = (text: string) => ({ id: `skills:${text}`, section: 'skills', text });
    const project = {
      id: 'projects:p',
      section: 'projects',
      text: 'Запуск учебного центра',
      names: {
        profile: 'Учебный центр крупного банка',
        place: 'Академия «Сфера Платежи»',
        chosen: 'place',
      },
    };
    const team = bullet('team', 'Команда из 9 человек, 6 из них наняла сама');
    const release = bullet('release', 'Релиз раз в 3 дня вместо 2 недель');
    const checks = bullet('checks', 'Настроила автоматические проверки перед выпуском');
    const skills = ['Terraform', 'Kafka', 'Helm', 'Redis', 'Bash', 'Istio', 'Vault'].map(skill);
    const start = {
      changed: false,
      included: [team, release, project, skill('Go')],
      left: [checks, ...skills],
    };
    let composition: object = start;
    const sent: Array<{ action: string; id?: string; name?: string }> = [];
    await open(page, FULL, (route) => {
      if (route.request().method() === 'PUT') {
        const body = route.request().postDataJSON();
        sent.push(body);
        if (body.action === 'return' && body.id === 'skills:Kafka')
          return route.fulfill({
            status: 422,
            json: {
              error: {
                code: 'resume_full',
                message: 'Не помещается на две страницы. Сначала уберите другой пункт.',
              },
            },
          });
        if (body.action === 'reset') composition = start;
        if (body.action === 'return')
          composition = {
            changed: true,
            included: [
              team,
              checks,
              { ...project, names: { ...project.names, chosen: 'profile' } },
              skill('Go'),
            ],
            left: [{ ...release, displaced: true }, ...skills],
          };
      }
      return route.fulfill({ json: { data: { edits: [], lang: 'ru', composition } } });
    });
    const included = page.locator('.cv-c').first();
    const left = page.locator('.cv-c').nth(1);
    await expect(included).not.toHaveAttribute('open');
    await page.getByText('Состав резюме').click();
    await expect(included.getByRole('button', { name: 'Вернуть как было' })).toHaveCount(0);
    await included.getByRole('radio', { name: 'Учебный центр крупного банка' }).click();
    await expect
      .poll(() => sent.at(-1))
      .toEqual({ action: 'projectName', id: 'projects:p', name: 'profile' });
    await page.getByText('Не вошло · 8').click();
    await expect(left.getByRole('listitem')).toHaveCount(5);
    await left.getByRole('button', { name: 'Ещё 3' }).click();
    await expect(left.getByRole('listitem')).toHaveCount(8);
    await expectGates(page);
    await page.screenshot({ path: info.outputPath('sostav.png'), fullPage: true });
    await left.getByRole('button', { name: 'Вернуть: Kafka' }).click();
    await expect(left.getByRole('alert')).toHaveText(
      'Не помещается на две страницы. Сначала уберите другой пункт.',
    );
    await page.screenshot({ path: info.outputPath('net-mesta.png'), fullPage: true });
    await left.getByRole('button', { name: `Вернуть: ${checks.text}` }).click();
    await expect(left).toHaveAttribute('open');
    await expect(left.getByRole('listitem').first()).toContainText('Убрано, чтобы хватило места');
    await expect(left.getByRole('alert')).toHaveCount(0);
    await expectGates(page);
    await page.screenshot({ path: info.outputPath('ushlo.png'), fullPage: true });
    await included.getByRole('button', { name: 'Вернуть как было' }).click();
    await expect(included.getByRole('button', { name: 'Вернуть как было' })).toHaveCount(0);
    await expect(included).toContainText(release.text);
    expect(sent.at(-1)).toEqual({ action: 'reset' });
  });

  test('RU/EN: сбой оставляет язык, успех показывает английский лист', async ({ page }) => {
    let fails = true;
    let lang = 'ru';
    await open(page, FULL, (route) => {
      if (route.request().method() === 'PUT') {
        if (fails)
          return route.fulfill({
            status: 503,
            json: { error: { code: 'x', message: 'Перевод не собрался. Повторите.' } },
          });
        lang = route.request().postDataJSON().lang;
      }
      return route.fulfill({ json: { data: { edits: [], lang } } });
    });
    const group = page.getByRole('group', { name: 'Язык резюме' });
    const english = group.getByRole('button', { name: 'English' });
    await expect(group.getByRole('button', { name: 'Русский' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await english.click();
    await expect(page.getByText('Перевод не собрался')).toBeVisible();
    await expect(english).toHaveAttribute('aria-pressed', 'false');
    fails = false;
    await english.click();
    await expect(english).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Одобрить резюме' })).toBeEnabled();
    await expect(page.getByText('Перевод не собрался')).toBeHidden({ timeout: 15_000 });
    await expectGates(page);
  });

  test('«Одобрить резюме» видна без прокрутки и не закрывает лист', async ({ page }) => {
    await open(page, FULL);
    const button = page.getByRole('button', { name: 'Одобрить резюме' });
    await expect(button).toHaveCount(1);
    const size = page.viewportSize()!;
    if (size.width >= 768) {
      // v2: резюме стоит колонкой, одобрение — под листом, своей полосы нет.
      await expect(page.locator('.act-dock.is-auto')).toHaveCount(0);
      await button.scrollIntoViewIfNeeded();
      await expect(button).toBeInViewport();
      await page
        .getByRole('article', { name: 'Резюме' })
        .evaluate((node) => node.scrollIntoView(false));
      await page.mouse.wheel(0, 5_000);
      await expectGates(page);
    } else await expect(page.locator('.cv-dock')).toHaveCount(0);
    await button.click();
    await expect(page).toHaveURL(/letter/u);
    await expect(page.locator('.cv-dock')).toHaveCount(0);
  });
});

test.describe('отклик на hh.ru: шаг «Резюме»', () => {
  const SECTIONS = {
    title: 'Руководитель разработки',
    about: 'Руковожу платформой 8 лет.',
    skills: ['Go', 'PostgreSQL'],
    places: [
      {
        employer: 'Финтех Лаб',
        title: 'Руководитель',
        period: '2021 — н.в.',
        text: 'Вёл платформу.',
      },
    ],
  };
  const resumes = [
    { id: 'a', title: 'Руководитель разработки' },
    { id: 'c', title: 'CTO' },
  ];

  async function openHh(page: Page, data: object | null, review: object = { resumes: [] }) {
    const prepared: string[] = [];
    await mockResponses(page);
    // Вакансии в подборке уже нет: площадка — из снимка отклика.
    await page.route('**/api/v1/candidate/b640/vacancies/*', (route) =>
      route.fulfill({
        status: 404,
        json: { error: { code: 'vacancy_not_found', message: 'Вакансия не найдена.' } },
      }),
    );
    await page.route('**/api/v1/candidate/vacancies/*/letter-approvals/latest', (route) =>
      route.fulfill({ json: { data: { approval: null } } }),
    );
    await page.route('**/api/v1/candidate/vacancies/*/letter-resume', (route) => {
      prepared.push(route.request().url());
      return route.fulfill({ json: { data: { ready: false, versionId: null } } });
    });
    await page.route('**/api/v1/candidate/hh/resumes*', (route) =>
      route.fulfill({ json: { data } }),
    );
    await page.route('**/api/v1/candidate/hh/resumes/edits*', (route) =>
      route.fulfill({
        json: {
          data: {
            edits: [
              {
                id: 'skills',
                section: 'skills',
                was: 'Go, PostgreSQL',
                now: 'Go, PostgreSQL, Kotlin',
                added: ['Kotlin'],
              },
            ],
          },
        },
      }),
    );
    await page.route('**/api/v1/candidate/hh/resumes/review*', (route) =>
      route.fulfill({ json: { data: review } }),
    );
    await page.route('**/api/v1/candidate/hh/resumes/choice', (route) =>
      route.fulfill({
        json: {
          data: { resumes, selected: { id: 'c', title: 'CTO', text: '' }, readAt: 'x' },
        },
      }),
    );
    await page.goto('/app/responses/a-draft/letter?step=resume', { waitUntil: 'domcontentloaded' });
    return prepared;
  }

  test('выбор и содержимое резюме hh.ru вместо листа PDF', async ({ page }) => {
    const selected = { id: 'a', title: resumes[0]!.title, text: 'x', sections: SECTIONS };
    const prepared = await openHh(page, {
      resumes,
      selected,
      readAt: 'x',
      selectedCheckedAt: new Date().toISOString(),
    });
    const select = page.getByLabel('Резюме hh.ru');
    // v2: и на 390, и на 1440 выбор резюме hh.ru открывается через «Выбрать другое».
    await page.getByRole('button', { name: 'Выбрать другое' }).click({ timeout: 15_000 });
    await expect(select).toHaveValue('a', { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: '1 правка под эту вакансию' })).toBeVisible();
    await expect(page.getByText('Вёл платформу.')).toBeVisible();
    await expect(page.getByRole('article', { name: 'Резюме' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Скачать' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Применить' })).toHaveCount(0);
    expect(prepared).toEqual([]);
    await expectGates(page);
    const chosen = page.waitForRequest('**/hh/resumes/choice');
    await select.selectOption('c');
    expect((await chosen).postDataJSON()).toEqual({ vacancyId: 'cluster-a-draft', resumeId: 'c' });
    await expect(page.getByText('Резюме hh.ru не прочиталось')).toBeVisible();
    await expect(page.getByText('Вёл платформу.')).toHaveCount(0);
    await expectGates(page);
    await page.getByRole('button', { name: 'Одобрить резюме' }).click();
    // 390 (B843): одобренное резюме возвращает на страницу отклика, письмо — в своей строке.
    if (phone(page)) await openApplySheet(page, 'Письмо');
    const title = phone(page) ? 'Проверьте письмо' : 'Письмо';
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  });

  test('резюме hh.ru не читали — выбора нет, путь дальше к письму', async ({ page }) => {
    const prepared = await openHh(page, null);
    await expect(page.getByRole('button', { name: 'Одобрить резюме' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByLabel('Резюме hh.ru')).toHaveCount(0);
    expect(prepared).toEqual([]);
    await expectGates(page);
  });

  // B982: по копии старше получаса правки не предлагаются.
  const stale = {
    resumes,
    selected: { id: 'a', title: resumes[0]!.title, text: 'x', sections: SECTIONS },
    readAt: 'x',
  };

  test('B982: старая копия на сайте — строка про приложение, отклик идёт дальше', async ({
    page,
  }, info) => {
    await openHh(page, stale);
    await expect(page.getByText('Правки к резюме hh.ru готовит приложение OpenQareer')).toBeVisible(
      {
        timeout: 15_000,
      },
    );
    await expect(page.getByRole('link', { name: 'Открыть приложение' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Одобрить резюме' })).toBeEnabled();
    await expectGates(page);
    await page.screenshot({ path: info.outputPath('b982-site.png') });
  });

  test('B982: старая копия в приложении не перечиталась — «Повторить»', async ({ page }, info) => {
    await page.addInitScript(installDesktopApiTestBridge);
    await page.addInitScript(() => {
      localStorage.setItem('openqareer_session_token', 'desktop-e2e-session');
      Object.assign(window, { __TAURI_INTERNALS__: { invoke: async () => null } });
    });
    await openHh(page, stale);
    await expect(page.getByText('Не удалось открыть ваше резюме на hh.ru')).toBeVisible({
      timeout: 15_000,
    });
    // Рядом своё «Повторить» может быть у письма: берём кнопку этой строки.
    const line = page.getByRole('alert').filter({ hasText: 'Не удалось открыть ваше резюме' });
    await expect(line.getByRole('button', { name: 'Повторить' })).toBeVisible();
    await expectGates(page);
    await page.screenshot({ path: info.outputPath('b982-failed.png') });
  });

  // B982: ни одно не подставлено — человек выбирает сам; тупика нет ни на сайте, ни в приложении.
  const allHidden = resumes.map((item) => ({ ...item, hidden: true }));
  const hiddenOnly = { resumes: allHidden, selected: null, readAt: 'x' };

  test('B982: все резюме скрыты на hh.ru — выбор на сайте', async ({ page }, info) => {
    await openHh(page, hiddenOnly);
    const select = page.getByLabel('Резюме hh.ru');
    await expect(select).toHaveValue('', { timeout: 15_000 });
    await expect(select.locator('option')).toHaveText([
      'Не выбрано',
      'Руководитель разработки · Скрыто на hh.ru',
      'CTO · Скрыто на hh.ru',
    ]);
    const approve = page.getByRole('button', { name: 'Одобрить резюме' });
    await expect(approve).toBeDisabled();
    // 390: заголовок листа стоит один раз.
    await expect(
      page.getByRole('heading', { name: 'Резюме под эту вакансию', exact: true }),
    ).toHaveCount(1);
    await expectGates(page);
    await page.screenshot({ path: info.outputPath('b982-site.png') });
    await select.selectOption('c');
    await expect(approve).toBeEnabled();
  });

  test('B982: все резюме скрыты на hh.ru — выбор в приложении', async ({ page }, info) => {
    await installHhWindow(page, true, 2);
    await page.route('**/api/v1/candidate/hh/resumes', (route) =>
      route.fulfill({ json: { data: hiddenOnly } }),
    );
    await openHh(page, hiddenOnly);
    const pick = page.getByRole('button', { name: 'Выбрать резюме hh.ru' }).first();
    await expect(pick).toBeVisible({ timeout: 15_000 });
    await expectGates(page);
    await page.screenshot({ path: info.outputPath('b982-app.png') });
    await pick.click();
    const sheet = page.getByRole('dialog', { name: 'Каким резюме откликаться' });
    await expect(sheet.getByText('Скрыто на hh.ru')).toHaveCount(2, { timeout: 15_000 });
    await expect(sheet.getByRole('button', { name: 'Продолжить' })).toBeDisabled();
    await expectGates(page);
    await page.screenshot({ path: info.outputPath('b982-app-list.png') });
  });

  for (const [name, copy, expected] of [
    ['offer', null, 'Создать резюме под вакансию'],
    [
      'unfinished',
      { sourceId: 'c', knownIds: ['c'], copyId: 'a', stage: 'hidden' },
      'Продолжить создание',
    ],
    ['ready', { sourceId: 'c', knownIds: ['c'], copyId: 'a', stage: 'ready' }, 'Одобрить резюме'],
  ] as const) {
    test(`B787: резюме под вакансию в приложении — ${name}`, async ({ page }, info) => {
      await page.addInitScript(installDesktopApiTestBridge);
      await page.addInitScript(() => {
        localStorage.setItem('openqareer_session_token', 'desktop-e2e-session');
        Object.assign(window, { __TAURI_INTERNALS__: { invoke: async () => null } });
      });
      const review = {
        resumes: [
          {
            resumeId: 'a',
            title: 'x',
            status: copy ? 'fits' : 'gaps',
            matched: [],
            missing: copy ? [] : ['Kotlin', 'Kubernetes'],
          },
        ],
      };
      const selected = { id: 'a', title: resumes[0]!.title, text: 'x', sections: SECTIONS };
      const fresh = { readAt: 'x', selectedCheckedAt: new Date().toISOString() };
      await openHh(page, { resumes, selected, ...fresh, ...(copy ? { copy } : {}) }, review);
      await expect(page.getByRole('button', { name: expected })).toBeVisible({ timeout: 15_000 });
      if (name === 'offer') {
        await expect(page.getByText('Не хватает: Kotlin, Kubernetes')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Применить все на hh.ru' })).toHaveCount(0);
      }
      await expectGates(page);
      await page.screenshot({ path: info.outputPath(`b787-${name}.png`), fullPage: true });
    });
  }
});
