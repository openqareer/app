// Сверка: today-start (макет v2). Моки повторяют e2e/b640/today-start.spec.ts.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { mockSignedInCabinet } from '../../fixtures/mockSignedInCabinet';
import type { ParityState } from './states';

const API = '**/api/v1/candidate';
const SETTLE_MS = 900;

const place = (title: string, employer: string, startDate: string, endDate?: string) => ({
  title,
  employer,
  startDate,
  endDate,
  current: endDate === undefined,
});

/** Черновик из макета: три места, двенадцать навыков, Москва. */
const READ_DRAFT = {
  experience: [
    place('Проектный офис', 'Норд Строй', '2018-12-01'),
    place('Закупки', 'Сфера Ритейл', '2011-12-01', '2018-11-01'),
    place('Снабжение', 'Ладога Логистик', '2008-01-01', '2011-11-01'),
  ],
  skills: [
    'Управление проектами',
    'Учётные системы',
    'Закупки',
    ...Array.from({ length: 9 }, (_, index) => `Навык ${index + 1}`),
  ].map((name) => ({ name })),
  candidate: { contact: { location: 'Москва' } },
  education: [],
  languages: [],
};

export async function openStart(page: Page): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true });
  await page.route(`${API}/status/today`, (route) =>
    route.fulfill({
      json: {
        data: {
          today: {
            status: 'job_search',
            title: 'Ищу работу',
            chosen: false,
            since: null,
            modules: [{ key: 'next_action', title: 'Следующее действие' }],
            revert: null,
          },
        },
      },
    }),
  );
  await page.goto('/app/today', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-b640-start] .st-next h2').waitFor({ timeout: 20_000 });
}

export async function skipGoal(page: Page): Promise<void> {
  await openStart(page);
  await page
    .getByRole('button', { name: /^(?:Пропустить|Skip|Überspringen|Omitir|Passer|Pular)$/u })
    .click();
  await page
    .getByRole('button', {
      name: /^(?:Загрузить резюме|Upload resume|Lebenslauf hochladen|Subir currículum|Importer un CV|Enviar currículo)$/u,
    })
    .waitFor({ timeout: 8000 });
}

/** Файл загружен: разбор либо ещё идёт (`pending`), либо уже готов. */
export async function upload(page: Page, pending: boolean): Promise<void> {
  const draft = pending ? { experience: [{}, {}, {}], skills: [], candidate: {} } : READ_DRAFT;
  // Маршруты ставятся после общего мока: иначе он их перекрывает.
  await skipGoal(page);
  let imported = false;
  await page.route(`${API}/resume`, (route) =>
    route.fulfill({ json: { data: { draft: imported ? draft : null } } }),
  );
  await page.route(`${API}/resume/import`, (route) => {
    imported = true;
    return route.fulfill({
      json: {
        data: {
          refinement: pending ? 'pending' : 'done',
          factCount: 3,
          structuredBy: 'rules',
          resume: { draft },
        },
      },
    });
  });
  await page.route(`${API}/resume/import/refinement`, (route) =>
    route.fulfill({ json: { data: { status: 'pending' } } }),
  );
  await page.route(`${API}/role-hypotheses**`, (route) =>
    route.fulfill({ json: { data: [{}, {}, {}] } }),
  );
  await page.locator('input[type="file"]').setInputFiles({
    name: 'resume.pdf',
    mimeType: 'application/pdf',
    buffer: readFileSync('src/features/workspace/fixtures/linkedin-owner-profile.pdf'),
  });
}

export async function shown(page: Page, ready: string): Promise<void> {
  await page.locator(ready).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

export const TODAY_START_PARITY_STATES: readonly ParityState[] = [
  {
    id: 'today#chto-ishchete',
    root: 'main',
    open: async (p) => {
      await openStart(p);
      await shown(p, '.st-choice');
    },
  },
  {
    id: 'today#vash-opyt',
    root: 'main',
    open: async (p) => {
      await skipGoal(p);
      await shown(p, '.st-drop');
    },
  },
  {
    id: 'today#razbor-idet',
    root: 'main',
    open: async (p) => {
      await upload(p, true);
      await shown(p, 'text=Где вы ищете работу?');
    },
  },
  {
    id: 'today#opyt-gotov',
    root: 'main',
    open: async (p) => {
      await upload(p, false);
      await shown(p, '.st-done .st-tags, .st-done .st-tiles');
    },
  },
];
