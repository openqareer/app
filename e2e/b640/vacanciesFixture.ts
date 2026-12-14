import { expect, type Page } from '@playwright/test';
import type { VacanciesScreenState } from '../../src/features/vacancies/vacanciesScreenState';
import {
  mockSignedInCabinet,
  type MockSignedInCabinetOptions,
} from '../fixtures/mockSignedInCabinet';

/** Кабинет «Вакансий» с моками: общий для специй и сверки с макетами. */
export async function openCabinet(
  page: Page,
  path: string,
  options: {
    readonly hidden?: readonly unknown[];
    readonly total?: number;
    readonly own?: readonly unknown[];
    /** Отклики по подборке: номер строки → дата отклика (ГГГГ-ММ-ДД). */
    readonly applied?: Readonly<Record<number, string>>;
    readonly campaignRoles?: readonly string[];
    readonly roleFacets?: readonly { readonly role: string; readonly count: number }[];
    readonly titlesRu?: Readonly<Record<string, string>>;
    readonly skillGap?: number;
    /** Числа мест по всей выдаче: пока подборка читается, лист берёт их с сервера. */
    readonly places?: {
      readonly items: ReadonlyArray<readonly [string, number]>;
      readonly remote: number;
      readonly relocation?: number;
      readonly remoteFrom?: { readonly ru: number; readonly any: number };
    };
    readonly initialFilters?: VacanciesScreenState;
    readonly itemsMap?: MockSignedInCabinetOptions['vacancyItemsMap'];
    readonly savedNames?: MockSignedInCabinetOptions['savedVacancyNames'];
  } = {},
): Promise<void> {
  await mockSignedInCabinet(page, {
    cabinetB640: true,
    vacancyTotal: options.total ?? 45,
    ...(options.initialFilters ? { vacancyInitialFilters: options.initialFilters } : {}),
    ...(options.itemsMap ? { vacancyItemsMap: options.itemsMap } : {}),
    ...(options.savedNames ? { savedVacancyNames: options.savedNames } : {}),
    ...(options.campaignRoles ? { vacancyCampaignRoles: options.campaignRoles } : {}),
    ...(options.titlesRu ? { vacancyCampaignTitlesRu: options.titlesRu } : {}),
    ...(options.skillGap !== undefined ? { roleSkillGap: options.skillGap } : {}),
    vacancyFacets: {
      total: options.total ?? 45,
      regions: [],
      remote: 0,
      levels: [],
      roles: options.roleFacets ?? [{ role: 'Руководитель продукта', count: 12 }],
      sources: [],
      ...(options.places
        ? {
            filtered: {
              places: options.places.items.map(([location, count]) => ({ location, count })),
              remote: options.places.remote,
              relocation: options.places.relocation,
              remoteFrom: options.places.remoteFrom,
              formats: [],
              dates: [],
            },
          }
        : {}),
    } as never,
  });
  const applied = Object.entries(options.applied ?? {});
  if (applied.length > 0) {
    await page.route(/\/api\/v1\/candidate\/applications(\?.*)?$/u, (route) => {
      if (route.request().method() !== 'GET') return route.fallback();
      return route.fulfill({
        json: {
          data: applied.map(([index, day]) => ({
            id: `applied-fixture-${index}`,
            candidateId: 'candidate-fixture',
            clusterId: `cluster-${index}`,
            stage: 'applied',
            starred: false,
            archivePreviousStage: null,
            version: 1,
            appliedAt: `${day}T09:00:00.000Z`,
            vacancy: { title: 'Отклик', company: 'Компания', url: '', source: 'fixture' },
            stageChangedAt: `${day}T09:00:00.000Z`,
            createdAt: `${day}T09:00:00.000Z`,
            updatedAt: `${day}T09:00:00.000Z`,
          })),
        },
      });
    });
  }
  const hidden = options.hidden ?? [];
  await page.route('**/api/v1/candidate/b640/hidden-vacancies**', (route) =>
    route.fulfill({
      json: {
        data: hidden,
        meta: { total: hidden.length, offset: 0, limit: 20, nextOffset: null },
      },
    }),
  );
  await page.route('**/api/v1/candidate/vacancy-skips**', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 201, json: { data: { clusterId: 'x', reasonId: 'role-family' } } })
      : route.fulfill({ status: 200, json: { data: { ok: true } } }),
  );
  const own = options.own ?? [];
  await page.route('**/api/v1/candidate/b640/own-vacancies', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: { data: own, meta: { requestId: 'own' } } })
      : route.fallback(),
  );
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 15_000 });
}
