// Витрины «состояния» «Сегодня» (today.html#oshibki) и первого дня (today-start.html#oshibki-*):
// по фикстуре на состояние, карточки макета — в parts.json.
import type { Page, Route } from '@playwright/test';
import { openCareer } from '../careerFixture';
import { UNDELIVERED } from '../todayFixture';
import { openWideToday, wideDay, WIDE_QUEUE } from '../todayWideFixture';
import type { ParityState } from './states';
import { openStart, shown, skipGoal, upload } from './todayStartStates';

const API = '**/api/v1/candidate';
const PDF = 'src/features/workspace/fixtures/linkedin-owner-profile.pdf';
const DAY_MS = 86_400_000;

const never = (): undefined => undefined;
const fail = (route: Route) =>
  route.fulfill({ status: 500, json: { error: { code: 'internal', message: 'Сбой.' } } });

const interview = {
  ...UNDELIVERED,
  deliveryReceipt: null,
  stage: 'interview',
  vacancy: { ...UNDELIVERED.vacancy, company: 'Ладога Логистик' },
  interviewScheduledAt: [new Date(Date.now() - DAY_MS).toISOString()],
};

const undelivered = {
  ...UNDELIVERED,
  vacancy: { ...UNDELIVERED.vacancy, company: 'Сфера Софт' },
};

const queueOf = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    ...WIDE_QUEUE[1],
    applicationId: `app-${index}`,
  }));

const WORKPLACE = {
  id: 'w1',
  company: 'Норд Строй',
  title: 'Операционный директор',
  startDate: '2026-11-20',
  endDate: null,
  sourceExperienceId: null,
  status: 'active',
  isPrimary: true,
  createdAt: '2026-11-20T10:00:00.000Z',
  updatedAt: '2026-11-20T10:00:00.000Z',
};

const ADAPTATION = {
  workplaceId: 'w1',
  hasPlan: true,
  startDate: '2026-11-20',
  dayNumber: 12,
  stages: [],
  steps: [],
  probation: { endsOn: null, reviewer: null },
  firstMeeting: null,
  relocated: null,
  meetings: [{ what: 'Встреча с советом директоров', at: '2099-12-15T10:00' }],
};

async function workingRoutes(page: Page): Promise<void> {
  await page.route(`${API}/career-diary`, (route) =>
    route.fulfill({ json: { data: { primaryWorkplace: WORKPLACE } } }),
  );
  await page.route(`${API}/career-diary/goal-cards`, (route) =>
    route.fulfill({
      json: { data: { items: [{ title: 'Операционный директор' }], archived: [] } },
    }),
  );
  await page.route(`${API}/career-diary/workplaces/*/adaptation*`, (route) =>
    route.fulfill({ json: { data: ADAPTATION } }),
  );
}

async function wide(page: Page, mocks: Parameters<typeof openWideToday>[1], ready: string) {
  await openWideToday(page, mocks);
  await shown(page, ready);
}

const working = (ready: string) => (page: Page) =>
  wide(page, { status: 'working', routes: workingRoutes }, ready);

const todayState = (name: string, open: ParityState['open']): ParityState => ({
  id: `today#oshibki-${name}`,
  root: 'main',
  open,
});

const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).first().click();

const TODAY_STATES: readonly ParityState[] = [
  todayState('signal', (p) => wide(p, { status: 'looking', signal: 'started_search' }, '.td-calm')),
  todayState('otvet', async (p) => {
    await openWideToday(p, { status: 'looking', signal: 'started_search' });
    await click(p, 'Нет');
    await shown(p, '.td-toast');
  }),
  todayState('smenilsya', (p) =>
    wide(p, { status: 'looking', revert: true }, 'text=Вернуть прежний'),
  ),
  todayState('vozvrashchen', async (p) => {
    await openWideToday(p, { status: 'looking', revert: true });
    await click(p, 'Вернуть прежний');
    await shown(p, 'text=Статус возвращён');
  }),
  todayState('del-net', (p) => wide(p, { day: wideDay([]) }, 'text=На сегодня дел нет')),
  todayState('mnogo-del', (p) => wide(p, { day: wideDay(queueOf(20), 34) }, 'text=/из 34/')),
  todayState('vakansij-net', (p) =>
    wide(p, { cabinet: { vacancyTotal: 0 } }, 'text=Подходящих вакансий пока нет'),
  ),
  todayState('ne-doshel', (p) => wide(p, { responses: [undelivered] }, 'text=/не дошёл/')),
  todayState('posle-intervyu', (p) =>
    wide(p, { responses: [interview] }, 'text=/Как прошло интервью/'),
  ),
  todayState('offer', (p) =>
    wide(
      p,
      { responses: [{ ...interview, stage: 'offer', interviewScheduledAt: [] }] },
      'text=/прислала оффер/',
    ),
  ),
  todayState('den-plana', working('text=/День 12 из 90/')),
  todayState('vstrecha', working('text=Встреча с советом директоров')),
  todayState('rezultat', async (p) => {
    await openWideToday(p, { status: 'working', routes: workingRoutes });
    await p.locator('#td-result').fill('Запустили 2 склада под маркетплейсы за 6 недель');
    await shown(p, '#td-result');
  }),
  todayState('zagruzka', (p) =>
    wide(
      p,
      {
        routes: async (target) => {
          await target.route(`${API}/status/today`, never);
        },
      },
      'text=/Загружаем/',
    ),
  ),
  todayState('ne-zagruzilos', (p) =>
    wide(p, { statusFailures: 9 }, 'text=«Сегодня» не загрузилось.'),
  ),
];

const file = (name: string, mimeType: string, buffer: Buffer) => ({ name, mimeType, buffer });

/** Файл, который не берут ещё до чтения: ошибка под кнопкой загрузки. */
async function refused(page: Page, payload: ReturnType<typeof file>, text: RegExp) {
  await skipGoal(page);
  await page.locator('input[type="file"]').setInputFiles(payload);
  await shown(page, `text=${text}`);
}

async function importAnswer(page: Page, answer: (route: Route) => unknown): Promise<void> {
  await skipGoal(page);
  await page.route(`${API}/resume`, (route) => route.fulfill({ json: { data: { draft: null } } }));
  await page.route(`${API}/resume/import`, (route) => answer(route) as Promise<void>);
  await page.locator('input[type="file"]').setInputFiles(PDF);
}

const OPYTA_STATES: readonly ParityState[] = [
  todayState('opyta-tip-fajla', (p) =>
    refused(p, file('resume.txt', 'text/plain', Buffer.from('x')), /PDF или DOCX\./),
  ),
  todayState('opyta-razmer', (p) =>
    refused(
      p,
      file('resume.pdf', 'application/pdf', Buffer.alloc(11 * 1024 * 1024)),
      /больше 10 МБ/,
    ),
  ),
  todayState('opyta-zamenit', async (p) => {
    await skipGoal(p);
    await p.locator('input[type="file"]').setInputFiles(PDF);
    await shown(p, '[role="dialog"]');
  }),
  todayState('opyta-ploshchadka', async (p) => {
    await openStart(p);
    await p.goto('/app/profile/sources', { waitUntil: 'domcontentloaded' });
    await shown(p, '[data-b640-node="p04"]');
  }),
];

const RAZBOR_STATES: readonly ParityState[] = [
  todayState('razbora-itog', async (p) => {
    await upload(p, false);
    await p.goto('/app/today', { waitUntil: 'domcontentloaded' });
    await shown(p, 'text=/Резюме прочитано|Проверить факты/');
  }),
  todayState('razbora-skryt', async (p) => {
    await upload(p, false);
    await shown(p, '.st-done');
  }),
  todayState('razbora-ne-prochitalos', async (p) => {
    await importAnswer(p, (route) => fail(route));
    await shown(p, 'role=alert');
  }),
  todayState('razbora-chastichno', async (p) => {
    await upload(p, false);
    await shown(p, '.st-done');
  }),
  todayState('razbora-dolgo', async (p) => {
    await upload(p, true);
    await shown(p, 'text=Где вы ищете работу?');
  }),
];

async function rolesScreen(page: Page, path = '/app/career/roles'): Promise<void> {
  await openCareer(page, path, { noRoles: true, searchRoles: [] });
}

async function ownRole(page: Page, value: string): Promise<void> {
  await rolesScreen(page);
  await click(page, 'Назвать роль');
  await page.getByRole('textbox').first().fill(value);
}

const ROLE_STATES: readonly ParityState[] = [
  todayState('rolej-svoya', async (p) => {
    await ownRole(p, 'Директор по развитию складской сети');
    await shown(p, '.cc-edit');
  }),
  todayState('rolej-korotko', async (p) => {
    await ownRole(p, 'Д');
    await shown(p, '.cc-edit');
  }),
  todayState('rolej-dobavlena', async (p) => {
    await ownRole(p, 'Директор по развитию складской сети');
    await click(p, 'Добавить роль');
    await shown(p, 'text=/добавлена в поиск/');
  }),
  todayState('rolej-ne-sohranilis', async (p) => {
    await openCareer(p, '/app/career/roles?pick=1', {});
    await p.route(`${API}/campaign`, (route) =>
      route.request().method() === 'GET' ? route.fallback() : fail(route),
    );
    await p.getByRole('dialog').getByRole('checkbox').first().click();
    await p
      .getByRole('dialog')
      .getByRole('button', { name: /Сохранить|Выбрать/ })
      .click();
    await shown(p, 'text=/не сохранились/');
  }),
  todayState('rolej-podbor', async (p) => {
    await openCareer(p, '/app/career/roles', {});
    await p.route(`${API}/campaign`, never);
    await p.goto('/app/career/roles?pick=1', { waitUntil: 'domcontentloaded' });
    await shown(p, '.rs-dlg');
  }),
  todayState('rolej-ne-zagruzilis', async (p) => {
    await openCareer(p, '/app/career/roles', {});
    await p.route(`${API}/campaign`, fail);
    await p.goto('/app/career/roles?pick=1', { waitUntil: 'domcontentloaded' });
    await shown(p, 'text=/Не удалось загрузить роли/');
  }),
];

export const TODAY_ERROR_PARITY_STATES: readonly ParityState[] = [
  ...TODAY_STATES,
  ...OPYTA_STATES,
  ...RAZBOR_STATES,
  ...ROLE_STATES,
];
