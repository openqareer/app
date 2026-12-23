// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../../kit/testDom';
import { CoachApiError } from '../../../coach/apiClient';
import { SavedScreen } from './SavedScreen';
import { createTranslator, setTranslatorSource } from '../../../../../shared/i18n/t';

/** B845: подборку экран не читает — ни на пустом списке, ни с закладками. */
const pool = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('../../../coach/coachApi', () => ({ getMatchedVacancyPage: pool.read }));
const saved = vi.hoisted(() => ({ value: new Map<string, object>() }));
vi.mock('../vacancyLinks', () => ({
  isSaved: (application: unknown) => Boolean(application),
  useVacancyLinks: () => ({ byCluster: saved.value, loading: false, failed: false }),
}));
const card = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('../b640Api', () => ({ getVacancyRow: card.read }));
const own = vi.hoisted(() => ({ items: [] as Array<{ id: string }>, loaded: true }));
vi.mock('./useOwnVacancies', () => ({
  useOwnVacancies: () => ({ items: own.items, loaded: own.loaded, remove: async () => undefined }),
}));
const table = vi.hoisted(() => ({ currency: '', preferred: null as string | null }));
vi.mock('./TableBlock', () => ({
  TableBlock: ({ own: rows, currency }: { own?: React.ReactNode; currency?: { value: string } }) => {
    table.currency = currency?.value ?? '';
    return <>{rows}</>;
  },
}));
vi.mock('../../account/appPreferencesApi', () => ({ preferredMoneyCurrency: async () => table.preferred }));
vi.mock('./OwnRows', () => ({
  OwnRows: ({ items }: { items: Array<{ id: string }> }) => <>{items.map((row) => <i key={row.id}>{`своя:${row.id}`}</i>)}</>,
}));
vi.mock('./sortModel', async (original) => ({
  ...(await original<object>()),
  sortItems: (items: unknown) => items,
}));
vi.mock('../../../vacancies/useCurrencyRates', () => ({ useCurrencyRates: () => null }));
vi.mock('./useRowInteractions', () => ({ useRowInteractions: () => ({ hiddenIds: new Set() }) }));
vi.mock('../../kit', async (original) => ({
  ...(await original<object>()),
  Link: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
}));

let view: Mounted | null = null;
beforeEach(() => {
  card.read.mockImplementation(() => Promise.reject(new Error('offline')));
  pool.read.mockClear();
});
afterEach(() => {
  view?.unmount();
  saved.value = new Map();
  own.items = [];
  own.loaded = true;
  card.read.mockClear();
});

const row = (id: string, places: readonly string[] = []) => ({
  cluster: { id, places: places.map((vacancyId) => ({ vacancyId })) },
  explanation: {},
});

const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

function text(): string {
  view = mount(<SavedScreen />);
  return view.container.textContent ?? '';
}

const shown = () => view?.container.textContent ?? '';
const bookmarks = (...ids: string[]) => new Map(ids.map((id) => [id, {}]));
const later = () => new Promise<never>(() => undefined);

describe('v06s «Сохранённые» (Д3)', () => {
  afterEach(() => expect(pool.read).not.toHaveBeenCalled());

  it('сохранённого нет — «пусто» сразу, ни одного запроса', () => {
    expect(text()).toContain('Сохранённых вакансий нет');
    expect(card.read).not.toHaveBeenCalled();
  });
  it('читает только сохранённые, каждую по её id', async () => {
    saved.value = bookmarks('c', 'd');
    card.read.mockImplementation((id: string) => Promise.resolve(row(id)));
    text();
    await flush();
    expect(card.read.mock.calls.map(([id]) => id)).toEqual(['c', 'd']);
    expect(shown()).toContain('2 сохранённые вакансии');
  });
  it('вакансии ещё читаются — ожидание, а не пусто', () => {
    saved.value = bookmarks('c');
    card.read.mockImplementation(later);
    expect(text()).not.toContain('Сохранённых вакансий нет');
    expect(shown()).toContain('Загружаем сохранённые вакансии');
  });
  it('прочитаны не все — число не называется; все — называется', async () => {
    saved.value = bookmarks('c', 'd');
    card.read.mockImplementation((id: string) => (id === 'c' ? Promise.resolve(row(id)) : later()));
    text();
    await flush();
    expect(shown()).not.toContain('сохранённая вакансия');
    view?.unmount();
    saved.value = bookmarks('c');
    text();
    await flush();
    expect(shown()).toContain('1 сохранённая вакансия');
  });
  it('два города одной вакансии — одна строка', async () => {
    saved.value = bookmarks('c', 'd');
    card.read.mockImplementation((id: string) => Promise.resolve(row(id, ['c', 'd'])));
    text();
    await flush();
    expect(shown()).toContain('1 сохранённая вакансия');
  });
  it('не прочиталось — ошибка с повтором, а не пусто; повтор читает только её', async () => {
    saved.value = bookmarks('c', 'd');
    card.read.mockImplementation((id: string) =>
      id === 'c' ? Promise.resolve(row(id)) : Promise.reject(new Error('offline')),
    );
    text();
    await flush();
    expect(shown()).toContain('Сохранённые вакансии не загрузились');
    expect(shown()).not.toContain('Сохранённых вакансий нет');
    card.read.mockClear();
    card.read.mockImplementation((id: string) => Promise.resolve(row(id)));
    click(view!.container.querySelector('.vl-err button'));
    await flush();
    expect(card.read.mock.calls.map(([id]) => id)).toEqual(['d']);
    expect(shown()).toContain('2 сохранённые вакансии');
  });
  it('вакансии нет в каталоге — строка остаётся закрытой, число её считает (B797)', async () => {
    saved.value = new Map([
      ['c', { id: 'a1', vacancy: { title: 'IT Director', company: 'Career Passport' } }],
    ]);
    card.read.mockImplementation(() =>
      Promise.reject(new CoachApiError('нет', 'vacancy_not_found', false, {}, {})),
    );
    text();
    await flush();
    expect(shown()).toContain('IT Director');
    expect(shown()).toContain('Career Passport · Вакансия закрыта');
    expect(shown()).toContain('1 сохранённая вакансия');
    expect(shown()).not.toContain('Сохранённые вакансии не загрузились');
    expect(shown()).not.toContain('Сохранённых вакансий нет');
  });
  it('сохранённых много — разом читаются шесть, остальные по мере ответов', async () => {
    const ids = Array.from({ length: 20 }, (_, index) => `v${index}`);
    saved.value = bookmarks(...ids);
    const answers: Array<() => void> = [];
    card.read.mockImplementation(
      (id: string) => new Promise((resolve) => answers.push(() => resolve(row(id)))),
    );
    text();
    await flush();
    expect(card.read).toHaveBeenCalledTimes(6);
    for (let answered = 1; answered <= ids.length; answered += 1) {
      await act(async () => answers[answered - 1]!());
      expect(card.read).toHaveBeenCalledTimes(Math.min(answered + 6, ids.length));
    }
    expect(card.read.mock.calls.map(([id]) => id)).toEqual(ids);
    expect(shown()).toContain('20 сохранённых вакансий');
  });
  it('снял закладку и отменил — прочитанное не читается заново', async () => {
    const root = createRoot(document.createElement('div'));
    const render = async (...ids: string[]) => {
      saved.value = bookmarks(...ids);
      await act(async () => root.render(<SavedScreen />));
    };
    card.read.mockImplementation((id: string) => Promise.resolve(row(id)));
    await render('c', 'd');
    await render('d');
    await render('c', 'd');
    await act(async () => root.unmount());
    expect(card.read.mock.calls.map(([id]) => id)).toEqual(['c', 'd']);
  });
  it('сохранённая снята с площадки — остаётся строкой «Вакансия закрыта», число её считает', async () => {
    saved.value = new Map([
      ['c', {}],
      ['gone', { id: 'a1', vacancy: { title: 'IT Director', company: 'Career Passport' } }],
    ]);
    card.read.mockImplementation((id: string) =>
      id === 'c'
        ? Promise.resolve(row(id))
        : Promise.reject(
            new CoachApiError('снята', 'vacancy_gone', false, {}, { closedAt: '2026-12-01' }),
          ),
    );
    text();
    await vi.waitFor(() => expect(shown()).toContain('Вакансия закрыта'));
    expect(shown()).toContain('IT Director');
    expect(shown()).toContain('2 сохранённые вакансии');
    expect(shown()).not.toContain('Сохранённых вакансий нет');
  });
  it('B843: сохранённая своя вакансия — строкой таблицы, по id из подборки её не читаем', () => {
    saved.value = new Map([['own-1', { id: 'a1' }]]);
    own.items = [{ id: 'own-1' }, { id: 'own-2' }];
    expect(text()).toContain('своя:own-1');
    expect(shown()).not.toContain('своя:own-2');
    expect(shown()).toContain('1 сохранённая вакансия');
    expect(card.read).not.toHaveBeenCalled();
  });
  it('B843: свои вакансии ещё читаются — не «пусто»', () => {
    saved.value = new Map([['own-1', { id: 'a1' }]]);
    own.loaded = false;
    expect(text()).not.toContain('Сохранённых вакансий нет');
  });
});

describe('B845: валюта «Сохранённых»', () => {
  afterEach(() => {
    setTranslatorSource(null);
    table.preferred = null;
  });
  const english = () => {
    const translator = createTranslator('en');
    setTranslatorSource(() => translator);
  };
  const open = async () => {
    saved.value = bookmarks('c');
    card.read.mockImplementation((id: string) => Promise.resolve(row(id)));
    text();
    await flush();
  };

  it('вне русского интерфейса не начинается с рублей', async () => {
    english();
    await open();
    expect(table.currency).toBe('USD');
  });

  it('берёт валюту из «Приложения»', async () => {
    english();
    table.preferred = 'EUR';
    await open();
    expect(table.currency).toBe('EUR');
  });

  it('по-русски по-прежнему рубли', async () => {
    await open();
    expect(table.currency).toBe('RUB');
  });
});
