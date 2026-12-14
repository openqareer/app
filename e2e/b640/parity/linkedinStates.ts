// Сверка: LinkedIn (макет linkedin.html v2). Данные повторяют макет: разделы, посты, очередь, журнал.
import type { Page, Route } from '@playwright/test';
import { mockSignedInCabinet } from '../../fixtures/mockSignedInCabinet';
import type { ParityState } from './states';
import * as M from './linkedinMockup';

const SETTLE_MS = 1000;
const PROFILE = '/app/profile/linkedin';
const POSTS = '/app/profile/linkedin/posts';
const FEED = '/app/profile/linkedin/feed';
const API = '**/api/v1/candidate';

const data = (value: unknown) => ({ json: { data: value } });
const pageOf = (items: readonly unknown[]) => ({
  items,
  total: items.length,
  offset: 0,
  limit: 20,
});

interface MockOptions {
  readonly feed?: readonly unknown[];
  readonly applied?: boolean;
  readonly draftLimit?: boolean;
  /** «Новый пост» макета берёт три темы стратегии, «Стратегия» — четыре. */
  readonly topics?: 3;
  /** «Ритм» макета: один комментарий в день по будням. */
  readonly rhythm?: typeof M.RHYTHM;
  readonly noImport?: boolean;
}

export async function mockLinkedin(page: Page, options: MockOptions = {}): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true, billing: { initialPlan: 'max' } });
  const reply = (url: string, value: unknown) =>
    page.route(`${API}${url}`, (route: Route) => route.fulfill(data(value)));
  await reply(
    '/b640/linkedin/profile',
    options.noImport ? { kind: 'no_import' } : M.profile(Boolean(options.applied)),
  );
  await reply('/b640/linkedin/rhythm', options.rhythm ?? M.RHYTHM);
  await reply('/b640/linkedin/queue?*', { ...pageOf(M.queue()), paused: false });
  await reply('/b640/linkedin/feed-posts?*', pageOf(options.feed ?? []));
  await reply('/b640/linkedin/journal*', M.JOURNAL);
  await reply('/linkedin/strategy', {
    ...M.STRATEGY,
    topics: options.topics
      ? M.STRATEGY.topics.filter((title) => title !== 'Учётные системы')
      : M.STRATEGY.topics,
  });
  await reply('/drafts/topics?*', M.TOPICS);
  await reply('/drafts?*', M.DRAFTS);
  await reply('/text-variants?*', { variants: [], remaining: 3 });
  if (options.draftLimit) {
    await page.route(`${API}/drafts`, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({
            status: 402,
            json: { error: { code: 'quota_exhausted', message: M.QUOTA, retryable: false } },
          })
        : route.fallback(),
    );
  }
}

async function openAt(page: Page, path: string, options: MockOptions = {}): Promise<void> {
  await mockLinkedin(page, options);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.locator('.page.li2').first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

async function openLimit(page: Page): Promise<void> {
  await openAt(page, `${POSTS}?view=new`, { draftLimit: true });
  await page.getByLabel('Своя тема').fill('Приёмка на складе');
  await page.getByRole('button', { name: 'Подготовить черновик' }).click();
  await page.getByRole('heading', { name: 'Темы для постов' }).waitFor({ timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

/** «Подключить» есть только в приложении: мост Tauri, запросы к API идут в обычный fetch. */
async function desktopBridge(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('openqareer_session_token', 'parity-desktop-session');
    Object.assign(window, {
      isTauri: true,
      __TAURI_INTERNALS__: {
        transformCallback: () => 0,
        invoke: async (command: string, args: { request: RequestInit & { url: string } }) => {
          if (command !== 'desktop_native_fetch') return null;
          const { url, method, headers, body } = args.request;
          const response = await fetch(url, { method, headers, ...(body ? { body } : {}) });
          return {
            status: response.status,
            ok: response.ok,
            headers: Object.fromEntries(response.headers.entries()),
            body: await response.text(),
          };
        },
      },
    });
  });
}

async function openNotConnected(page: Page): Promise<void> {
  await desktopBridge(page);
  await openAt(page, PROFILE, { noImport: true });
}

/** Лист закреплён у низа экрана, а положения меряются от страницы: эталон снят без прокрутки. */
async function atTop(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(SETTLE_MS);
}

async function openWish(page: Page): Promise<void> {
  await openAt(page, `${POSTS}?post=d1`);
  await page.getByRole('button', { name: /^Переписать с ИИ/ }).click();
  const pop = page.getByRole('dialog', { name: 'Что поменять' });
  await pop.getByRole('button', { name: 'Теплее' }).click();
  await pop.getByLabel('Своё пожелание').fill('Добавь, чего стоил переход');
  await atTop(page);
}

async function openRhythm(page: Page): Promise<void> {
  await openAt(page, `${FEED}?stage=queue`, {
    feed: M.FEED,
    rhythm: { ...M.RHYTHM, comments: { ...M.RHYTHM.comments, perDay: 1, days: M.WEEKDAYS } },
  });
  await page.getByRole('button', { name: 'Настроить', exact: true }).click();
  await page.getByRole('dialog', { name: 'Ритм публикации' }).waitFor({ timeout: 20_000 });
  await atTop(page);
}

const state = (id: string, open: (page: Page) => Promise<void>): ParityState => ({
  id: `linkedin#${id}`,
  root: 'main',
  open,
});

export const LINKEDIN_PARITY_STATES: readonly ParityState[] = [
  state('profil', (p) => openAt(p, PROFILE)),
  state('primeneno', (p) => openAt(p, PROFILE, { applied: true })),
  state('publikacii', (p) => openAt(p, POSTS)),
  state('strategiya', (p) => openAt(p, `${POSTS}?view=strategy`)),
  state('tema', (p) => openAt(p, `${POSTS}?view=new`, { topics: 3 })),
  state('posty', (p) => openAt(p, `${POSTS}?post=d1`)),
  state('posty-limit', openLimit),
  state('lenta', (p) => openAt(p, FEED, { feed: M.FEED })),
  state('net-postov', (p) => openAt(p, FEED)),
  state('ochered', (p) => openAt(p, `${FEED}?stage=queue`, { feed: M.FEED })),
  state('zhurnal', (p) => openAt(p, `${FEED}?stage=sent`, { feed: M.FEED })),
  state('ne-podklyuchen', openNotConnected),
  state('chto-pomenyat', openWish),
  state('ritm', openRhythm),
  // Окна «Применить в LinkedIn 4 раздела?» нет: платформа в LinkedIn не пишет, под ним тот же профиль.
  state('primenit-vse', (p) => openAt(p, PROFILE)),
];
