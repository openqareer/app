// Фикстура карточки компании для сверки: данные те же, что в companies.spec.ts (там они не экспортируются).
import type { Page } from '@playwright/test';
import { mockSignedInCabinet } from '../../fixtures/mockSignedInCabinet';

export const COMPANY_KEY = 'a1b2c3d4e5f6a1b2c3d4e5f6';

const company = {
  key: COMPANY_KEY,
  name: 'Ладога Логистик',
  location: 'Москва',
  industry: 'Склады и доставка для маркетплейсов',
  vacancyCount: 2,
  contactsCount: 3,
  contactsImportedAt: '2026-11-10T09:00:00.000Z',
  want: true,
  nextStep: null,
  hasRecruiter: true,
  recruiterSearchStatus: 'idle',
  sources: [{ name: 'hh.ru', observedAt: '2026-11-10T09:00:00.000Z' }],
  vacancies: [],
  recruiters: [],
  relocation: null,
};

const vacancy = (
  id: string,
  title: string,
  [from, to]: readonly [number, number],
  extra: { percent?: number; total?: number; day: string; hybrid: boolean },
) => ({
  cluster: {
    id,
    canonicalTitle: title,
    canonicalCompany: 'Ладога Логистик',
    canonicalLocation: 'Москва',
    isRemote: false,
    workFormat: extra.hybrid ? 'hybrid' : 'office',
    salary: { from, to, currency: 'RUR' },
    skills: [],
    descriptionSummary: '',
    primaryUrl: '',
    sources: [],
    firstObservedAt: `${extra.day}T09:00:00.000Z`,
    lastSeenAt: `${extra.day}T09:00:00.000Z`,
    status: 'active',
    vacanciesCount: 1,
  },
  explanation: {
    clusterId: id,
    roleMatch: 'target',
    matchingPoints: [],
    missingPoints: [],
    summary: '',
    calculatedAt: '',
    ...(extra.percent
      ? {
          fitView: {
            state: 'ready',
            result: {
              status: 'assessed',
              dataState: 'known',
              coveragePercent: extra.percent,
              coverage: { total: extra.total ?? 5 },
            },
          },
        }
      : {}),
  },
});

const person = (id: string, circle: 1 | 2 | 3, fields: Record<string, unknown>) => ({
  id,
  circle,
  name: null,
  roleTitle: null,
  evidence: null,
  vacancyId: 'cluster-0',
  platformMember: false,
  message: null,
  ...fields,
});

const PEOPLE = [
  person('p1', 1, {
    name: 'Денис Лавров',
    roleTitle: 'Руководитель складов',
    evidence: 'работали вместе в «Норд Строй» 2017–2020',
    nextStep: 'write_known_contact',
    message: { kind: 'known_contact', target: { contactId: 'c-denis' } },
  }),
  person('p2', 1, {
    name: 'Ирина Кольцова',
    roleTitle: 'HR-директор',
    evidence: 'знакомы по контактам LinkedIn',
    nextStep: 'write_known_contact',
    message: { kind: 'known_contact', target: { contactId: 'c-irina' } },
  }),
  person('p3', 2, {
    name: null,
    roleTitle: null,
    evidence: 'Имя скрыто · знакомый Дениса Лаврова',
    platformMember: true,
    nextStep: 'ask_for_introduction',
  }),
  person('p4', 3, {
    name: 'Ольга Савина',
    roleTitle: 'Рекрутер вакансии руководителя проектного офиса',
    evidence: null,
    nextStep: 'cold_application',
    message: { kind: 'recruiter', target: { recruiterId: 'r-olga', vacancyId: 'cluster-0' } },
  }),
];

/** Вход в кабинет и заглушки API карточки компании (карточка + люди компании). */
export async function mockCompanyCard(page: Page): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true });
  await page.route(`**/api/v1/candidate/b640/companies/${COMPANY_KEY}/people?*`, (route) =>
    route.fulfill({ json: { data: { items: PEOPLE, total: 3, offset: 0, nextOffset: null } } }),
  );
  await page.route(`**/api/v1/candidate/b640/companies/${COMPANY_KEY}?*`, (route) =>
    route.fulfill({
      json: {
        data: {
          company,
          site: null,
          roleVacancies: [
            vacancy('cluster-0', 'Руководитель проектного офиса', [260000, 300000], {
              percent: 86,
              total: 7,
              day: '2026-11-27',
              hybrid: true,
            }),
            vacancy('cluster-1', 'Руководитель проектов запуска складов', [200000, 240000], {
              percent: 75,
              total: 8,
              day: '2026-11-23',
              hybrid: false,
            }),
          ],
          roleTotal: 2,
          roleNextOffset: null,
          otherVacancies: [],
          otherTotal: 0,
          applications: {},
        },
      },
    }),
  );
  await page.route('**/api/v1/candidate/b640/contact-messages', (route) =>
    route.fulfill({
      json: {
        data: {
          id: 'm-denis',
          kind: 'known_contact',
          text: 'Денис, привет! Вижу у вас в «Ладога Логистик» вакансию руководителя проектного офиса. Восемь лет веду проектный офис в «Норд Строй». Расскажешь, кто нанимает и что для них важно?',
          recipient: { name: 'Денис Лавров', linkedinUrl: null },
          createdAt: '2026-11-28T09:00:00.000Z',
        },
      },
    }),
  );
  await page.route('**/api/v1/candidate/text-variants?*', (route) =>
    route.fulfill({ json: { data: { variants: [], remaining: 3 } } }),
  );
  await page.route('**/api/v1/candidate/companies/*/want', (route) =>
    route.fulfill({ json: { data: { ok: true } } }),
  );
}
