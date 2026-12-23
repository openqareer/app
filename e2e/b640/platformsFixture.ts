import type { Page } from '../fixtures/test';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';

const API = '**/api/v1/candidate';
const AT = '2026-11-12T09:00:00.000Z';
const failure = {
  status: 500,
  json: { error: { code: 'internal', message: 'x', retryable: false } },
};

const hhConnection = (connected: boolean) =>
  connected
    ? {
        platform: 'hh',
        available: true,
        capabilities: ['resume_read'],
        importsCareerHistory: true,
        status: 'connected',
        accessMode: 'native_session_snapshot',
        connectedAt: '2026-11-01T09:00:00.000Z',
        lastImportedAt: '2026-11-03T09:40:00.000Z',
        factCount: 12,
      }
    : {
        platform: 'hh',
        available: true,
        capabilities: [],
        importsCareerHistory: true,
        status: 'disconnected',
      };

const hhRaise = (connected: boolean) => ({
  connected,
  resumeId: connected ? 'cv-1' : null,
  resumes: connected
    ? [
        { id: 'cv-1', title: 'Руководитель разработки', updatedLabel: 'обновлено 3 ноября' },
        { id: 'cv-2', title: 'Ведущий разработчик Go', updatedLabel: 'обновлено в 2023' },
      ]
    : [],
  enabled: true,
  everyHours: 4,
  raisedToday: 1,
  lastRaisedAt: '2026-11-19T06:40:00.000Z',
  nextRaiseAt: '2099-11-19T10:40:00.000Z',
  lastResult: { status: 'ok', reason: null, at: '2026-11-19T06:40:00.000Z' },
  pausedUntil: null,
  pauseReason: null,
  pending: false,
});

/** hh.ru: подключён (поднятие, резюме, цифры) или нет (на сайте — «Работает в приложении»). */
export async function mockHh(page: Page, connected: boolean): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true, billing: { initialPlan: 'max' } });
  await page.route(`${API}/connections`, (route) =>
    route.fulfill({ json: { data: [hhConnection(connected)] } }),
  );
  await page.route(`${API}/b640/hh/raise`, (route) =>
    route.fulfill({ json: { data: hhRaise(connected) } }),
  );
  await page.route(`${API}/actions/usage`, (route) =>
    route.fulfill({
      json: {
        data: {
          usage: { hhBoostsCount: 1, lastHhBoostAt: '2026-11-16T09:40:00.000Z' },
          timezone: 'Europe/Moscow',
          resetAt: '2026-11-17T00:00:00.000Z',
          killSwitchActive: false,
          limits: {},
        },
      },
    }),
  );
}

const PEOPLE = [
  [
    'Анна Ветрова',
    'руководитель найма',
    'Гринкод',
    'знакомы через Игоря Шаталова',
    'intro',
    'none',
  ],
  ['Павел Ким', 'CTO', 'Гринкод', 'ответил на ваш комментарий 10.11', 'direct', 'replied'],
  ['Елена Сафина', 'HR-партнёр', 'Вектор Банк', null, 'none', 'none'],
  ['Дмитрий Лаптев', 'технический рекрутер', 'Вектор Банк', 'работали вместе', 'direct', 'written'],
] as const;

const FACETS = {
  companies: [
    { name: 'Гринкод', count: 900 },
    { name: 'Вектор Банк', count: 300 },
  ],
  link: { direct: 600, intro: 600, none: 300 },
  status: { none: 1300, written: 100, replied: 100 },
};

export type ContactsMode = 'list' | 'empty' | 'error';

/** Контакты (a02): список из 1 500 человек, пустой список или сбой чтения; черновик письма под именем. */
export async function mockContacts(page: Page, mode: ContactsMode): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true });
  await page.route(`${API}/b640/contact-messages`, (route) =>
    route.fulfill({
      json: {
        data: {
          id: 'm1',
          kind: 'ask_introduction',
          text: 'Анна, добрый день! Хотел попросить о небольшой помощи.',
          recipient: { name: 'Анна Ветрова', linkedinUrl: null },
          createdAt: AT,
        },
      },
    }),
  );
  await page.route(`${API}/b640/contacts**`, (route) => {
    if (mode === 'error') return route.fulfill(failure);
    const total = mode === 'empty' ? 0 : 1500;
    const items = PEOPLE.map(
      ([fullName, roleTitle, companyName, linkNote, link, state], index) => ({
        id: `c${index}`,
        fullName,
        roleTitle,
        companyName,
        link,
        linkNote,
        status: { state, at: state === 'none' ? null : '2026-11-10T09:00:00.000Z' },
        inSelection: true,
      }),
    ).slice(0, total);
    return route.fulfill({
      json: {
        data: {
          items,
          total,
          offset: 0,
          nextOffset: total > items.length ? items.length : null,
          facets: FACETS,
          linkedinImport:
            mode === 'empty'
              ? { state: 'none', importedAt: null, importedCount: 0 }
              : { state: 'imported', importedAt: AT, importedCount: total },
        },
      },
    });
  });
}

const journalEvent = (index: number) =>
  index === 0
    ? {
        id: 'reply:pavel',
        kind: 'replied',
        at: '2026-11-18T13:05:00.000Z',
        text: null,
        url: null,
        contact: { id: 'pavel', name: 'Павел Ким' },
      }
    : {
        id: `queue:q${index}`,
        kind: (['post_published', 'comment_published', 'removed'] as const)[index % 3],
        at: `2026-11-${String(18 - index).padStart(2, '0')}T07:00:00.000Z`,
        text: ['Платёжная очередь без потерь на пиках', 'Как мы ушли от ночных релизов'][index % 2],
        url: null,
        contact: null,
      };

export type JournalMode = 'list' | 'empty' | 'error';

/** Журнал LinkedIn (a05c): события с ответом контакта, пустой журнал или сбой чтения. */
export async function mockJournal(page: Page, mode: JournalMode): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true, billing: { initialPlan: 'max' } });
  await page.route(`${API}/b640/linkedin/journal?*`, (route) => {
    if (mode === 'error') return route.fulfill(failure);
    const events =
      mode === 'empty' ? [] : Array.from({ length: 7 }, (_, index) => journalEvent(index));
    return route.fulfill({
      json: {
        data: {
          events,
          total: events.length,
          offset: 0,
          limit: 20,
          month: { month: '2026-11-01', posts: 1, comments: 4, replies: 2 },
        },
      },
    });
  });
}
