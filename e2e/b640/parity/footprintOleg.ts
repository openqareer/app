import type { Page } from '@playwright/test';
import { fid, openFootprint } from '../footprintFixture';

/** Данные макетов profile-web.html и profile-finding.html (Олег Смирнов) поверх фикстуры следа. */
const API = '**/api/v1';
const AT = '2026-11-28T09:00:00.000Z';

type Level = 'high' | 'important' | 'low' | 'useful';
const LABEL: Record<Level, string> = {
  high: 'высокий риск',
  important: 'важно',
  low: 'низкий риск',
  useful: 'полезно',
};

function item(
  n: number,
  category: string,
  level: Level,
  title: string,
  detail: string,
  action: [string, string] | null,
  extra: Record<string, unknown> = {},
) {
  return {
    id: fid(n),
    category,
    level,
    levelLabel: LABEL[level],
    title,
    detail,
    url: `https://example.org/${n}`,
    observedAt: AT,
    resolved: false,
    action: action ? { kind: action[0], label: action[1] } : null,
    findingId: fid(n),
    mismatch: null,
    ...extra,
  };
}

const ITEMS = [
  item(
    1,
    'personal_data',
    'high',
    'Почта на двух старых сервисах',
    'Книжный клуб, 2021 · сервис доставки, 2023',
    ['close_account', 'Закрыть аккаунты'],
    {
      seen: 'Ваша почта, имя и город. Сервис доставки показывает адрес заказа',
      levelReason:
        'по почте находят ваш адрес. Работодатель, который ищет вас по почте, увидит эти страницы первыми',
    },
  ),
  item(
    2,
    'stale_profile',
    'important',
    'Старая анкета на сайте вакансий',
    'Сайт знакомств, имя другое',
    ['check_now', 'Проверить'],
    { removal: { requestedAt: AT } },
  ),
  item(
    3,
    'resume_mismatch',
    'low',
    'Должность на сайте конференции',
    '2022 · «менеджер проектов», в резюме руководитель проектного офиса',
    ['ask_to_fix', 'Попросить исправить'],
    {
      mismatch: {
        field: 'Должность',
        profileValue: 'руководитель проектного офиса',
        foundValue: 'менеджер проектов',
      },
    },
  ),
  item(
    4,
    'useful_evidence',
    'useful',
    'Статья о запуске учётной системы',
    'Отраслевой журнал, 2023',
    ['add_to_profile', 'В профиль'],
  ),
  item(5, 'useful_evidence', 'useful', 'Выступление на форуме закупщиков', 'Видео, 2019', null, {
    resolved: true,
  }),
];

const CATEGORIES = [
  ['personal_data', 'Личные данные', 1, 'high'],
  ['needs_check', 'Фото', 1, 'important'],
  ['resume_mismatch', 'Расхождения', 1, 'low'],
  ['useful_evidence', 'Полезные доказательства', 2, 'useful'],
  ['stale_profile', 'Устаревшие профили', 0, null],
] as const;

const NETWORKS = [
  { network: 'instagram', label: 'Instagram', state: 'found', url: 'https://instagram.com/o' },
  { network: 'youtube', label: 'YouTube', state: 'check_yourself', url: 'https://youtube.com/@o' },
  { network: 'tiktok', label: 'TikTok', state: 'not_found', url: null },
  { network: 'reddit', label: 'Reddit', state: 'not_checked', url: null },
].map((entry) => ({ ...entry, reason: null, checkedAt: null }));

const SUMMARY = {
  state: 'ready',
  checkedAt: '2026-11-11T09:00:00.000Z',
  total: 5,
  toRemove: 2,
  headline: 'Нашли 5 упоминаний. 2 стоит убрать до откликов',
  categories: CATEGORIES.map(([id, title, count, level]) => ({
    id,
    title,
    count,
    level,
    levelLabel: level ? LABEL[level] : null,
    where: '',
  })),
  items: ITEMS,
  hidden: [
    {
      findingId: fid(6),
      title: 'Старый профиль на Мой Круг',
      hiddenAt: '2026-11-25T09:00:00.000Z',
    },
  ],
  networks: NETWORKS,
};

const LINKS = ['https://vc.ru/u/oleg-smirnov', 'https://t.me/smirnov_pmo'];
const PLAN = [
  { id: '1', adapterId: 'exa', kind: 'name', preview: 'Имя и фамилия: Олег Смирнов' },
  { id: '2', adapterId: 'hibp', kind: 'email', preview: 'Почта o***@mail.ru' },
  { id: '3', adapterId: 'hibp', kind: 'work_context', preview: 'Телефон' },
  ...LINKS.map((profileLink, index) => ({
    id: `l${index}`,
    adapterId: 'sherlock',
    kind: 'profile_url',
    preview: `Ссылка ${profileLink}`,
    profileLink,
  })),
].map((entry) => ({ ...entry, selectedByDefault: true, available: true }));

const AUDIT = {
  id: 'a1',
  candidateId: 'c1',
  state: 'completed',
  selectedQueryIds: PLAN.map((entry) => entry.id),
  adapterStatuses: ['exa', 'hibp', 'sherlock', 'maigret', 'wayback'].map((adapterId, index) => ({
    adapterId,
    sourcesChecked: 1,
    findingsCount: 0,
    state: index === 4 ? 'pending' : 'checked',
  })),
  findings: [],
  ownershipConfirmedAt: '2026-11-10T09:00:00.000Z',
  startedAt: '2026-11-10T09:00:00.000Z',
};

export async function openOlegFootprint(page: Page, path: string): Promise<void> {
  await openFootprint(page, '/app/profile', 'ready');
  await page.route(`${API}/candidate/footprint/plan`, (route) =>
    route.fulfill({
      json: {
        data: {
          plan: PLAN,
          sourceAvailability: {},
          consent: { approved: true, granted: true, versionId: 'digital_footprint-v1.1' },
          audit: AUDIT,
        },
      },
    }),
  );
  await page.route(`${API}/candidate/footprint/risks`, (route) =>
    route.fulfill({ json: { data: SUMMARY } }),
  );
  await page.goto(path, { waitUntil: 'domcontentloaded' });
}

export const OLEG_FINDING_ID = fid(1);
