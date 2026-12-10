import type { CareerOptions } from '../careerFixture';
import { observed } from '../careerFixture';

/** Состояния «Карьеры» по набору макета career.html (g10, g11, e02, g10r, w3k) для сверки. */
const W = (min: number, max: number) => ({ min: min * 1000, max: max * 1000, sampleSize: 30 });

export const MOCK_ROLES = [
  observed('m1', 'Руководитель проектного офиса', 64, W(220, 300), ['Управление командой']),
  observed('m2', 'Операционный директор', 52, W(300, 450), ['Бюджет']),
  observed('m3', 'Руководитель цепочки поставок', 40, W(200, 280), ['Логистика']),
  observed('m4', 'Руководитель отдела закупок', 36, W(180, 260), ['Закупки']),
  observed('m5', 'Директор по трансформации', 22, W(280, 380), ['Управление командой']),
  observed('m6', 'Руководитель проектов в продуктовой компании', 41, W(220, 280), [
    'Управление командой',
    'Бюджет',
  ]),
  observed('m7', 'Директор по логистике', 18, W(250, 350), ['Логистика']),
  observed('m8', 'Коммерческий директор', 15, W(300, 420), ['Бюджет']),
  observed('m9', 'Руководитель направления', 12, W(200, 300), ['Управление командой']),
] as const;

const OWN = ['Руководитель проектного офиса', 'Операционный директор'];

/** g10: «Ваши роли» — две выбранные роли, список по опыту. */
export const ROL_VYBRANA: CareerOptions = { searchRoles: OWN, roleRows: MOCK_ROLES };
/** g11: выбор ролей — три карточки, две отмечены. */
export const ROL_NE_VYBRANA: CareerOptions = {
  status: 'choosing_role',
  searchRoles: OWN,
  roleRows: MOCK_ROLES,
};
/** e02: опыта и роли нет. */
export const PUSTO: CareerOptions = { searchRoles: [], roleRows: [] };

const AT = '2026-11-10T09:00:00.000Z';
export const SMENA: CareerOptions = {
  status: 'changing_profession',
  income: 240_000,
  roleRows: MOCK_ROLES,
  professionPath: {
    state: 'ready',
    target: 'Продакт-менеджер',
    forms: { toBecome: 'продакт-менеджеры', genitive: 'продакта', instrumental: 'продактом' },
    sampleSize: 118,
    observedAt: AT,
    requirements: [
      { name: 'Управление командой', vacancies: 60, inProfile: true },
      { name: 'Бюджет', vacancies: 44, inProfile: true },
      { name: 'Roadmap', vacancies: 40, inProfile: true },
      { name: 'Аналитика', vacancies: 38, inProfile: true },
      { name: 'Исследования пользователей', vacancies: 82, inProfile: false },
      { name: 'Метрики продукта', vacancies: 74, inProfile: false },
      { name: 'A/B-тесты', vacancies: 30, inProfile: false },
      { name: 'Go-to-market', vacancies: 28, inProfile: false },
      { name: 'Backlog', vacancies: 26, inProfile: false },
    ],
    wage: { state: 'ready', min: 250_000, max: 350_000, sampleSize: 24, observedAt: AT },
    responses: { sent: 2, invited: 0 },
    lowerIncome: 'depends',
  },
};

const PLACE = { company: 'Норд Строй', title: 'Операционный директор' };
export const ROST: CareerOptions = {
  status: 'working',
  income: 240_000,
  growth: {
    state: 'ready',
    ...PLACE,
    goal: {
      kind: 'promotion',
      chosenAt: '2026-12-01T09:00:00.000Z',
      targetRole: 'Операционный директор',
    },
    steps: [
      {
        title: 'Отчётность проектов для совета директоров',
        sub: 'Запись в «Дневнике» 20 ноября',
        state: 'done',
        source: 'Дневник',
      },
      {
        title: 'Взять бюджет склада под своё управление',
        sub: 'В плане на 90 дней, до 15 января',
        state: 'now',
        source: 'План',
      },
      {
        title: 'Разговор о повышении с руководителем',
        sub: 'После проверки 30-го дня',
        state: 'next',
        source: 'План',
      },
      {
        title: 'Опыт с P&L подразделения',
        sub: 'Есть в 64 из 120 вакансий операционного директора',
        state: 'next',
        source: 'Вакансии',
      },
    ],
    arguments: [
      {
        id: 'e1',
        text: 'Сдали 3 склада на месяц раньше срока',
        date: '2026-09-12',
        weekStart: '2026-09-07',
        source: 'Дневник, 12 сентября',
      },
      {
        id: 'e2',
        text: 'Сократили закупочный цикл с 21 до 14 дней',
        date: '2026-06-03',
        weekStart: '2026-06-01',
        source: 'Дневник, 3 июня',
      },
    ],
    wage: { state: 'ready', min: 300_000, max: 450_000, sampleSize: 31, observedAt: AT },
  },
};
