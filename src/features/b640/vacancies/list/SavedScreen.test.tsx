// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../../kit/testDom';
import { CoachApiError } from '../../../coach/apiClient';
import { SavedScreen } from './SavedScreen';

const pool = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('../../../vacancies/useMatchedPool', () => ({ useMatchedPool: () => pool.value }));
const saved = vi.hoisted(() => ({ value: new Map<string, object>() }));
vi.mock('../vacancyLinks', () => ({
  isSaved: (application: unknown) => Boolean(application),
  useVacancyLinks: () => ({ byCluster: saved.value, loading: false, failed: false }),
}));
const card = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('../b640Api', () => ({ getVacancyCard: card.read }));
const own = vi.hoisted(() => ({ items: [] as Array<{ id: string }>, loaded: true }));
vi.mock('./useOwnVacancies', () => ({
  useOwnVacancies: () => ({ items: own.items, loaded: own.loaded, remove: async () => undefined }),
}));
vi.mock('./TableBlock', () => ({ TableBlock: ({ own: rows }: { own?: React.ReactNode }) => <>{rows}</> }));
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
});
afterEach(() => {
  view?.unmount();
  saved.value = new Map();
  own.items = [];
  own.loaded = true;
  card.read.mockClear();
});

function text(reading: boolean): string {
  const row = { cluster: { id: 'c' } };
  pool.value = { matched: [row], loading: false, reading, failed: false, complete: !reading };
  view = mount(<SavedScreen />);
  return view.container.textContent ?? '';
}

describe('v06s «Сохранённые» (Д3)', () => {
  it('подборка дочитывается — ожидание, а не пусто', () => {
    expect(text(true)).not.toContain('Сохранённых вакансий нет');
  });
  it('дочитана — пусто', () => {
    expect(text(false)).toContain('Сохранённых вакансий нет');
  });
  it('найдены не все сохранённые — число не называется; все — называется', () => {
    saved.value = new Map([
      ['c', {}],
      ['d', {}],
    ]);
    expect(text(true)).not.toContain('сохранённая вакансия');
    view?.unmount();
    expect(text(false)).toContain('1 сохранённая вакансия');
    view?.unmount();
    saved.value = new Map([['c', {}]]);
    expect(text(true)).toContain('1 сохранённая вакансия');
  });
  it('сохранённая снята с площадки — остаётся строкой «Вакансия закрыта», число её считает', async () => {
    saved.value = new Map([
      ['c', {}],
      ['gone', { id: 'a1', vacancy: { title: 'IT Director', company: 'Career Passport' } }],
    ]);
    card.read.mockImplementation(() =>
      Promise.reject(
        new CoachApiError('снята', 'vacancy_gone', false, {}, { closedAt: '2026-12-01' }),
      ),
    );
    text(false);
    await vi.waitFor(() => expect(view?.container.textContent).toContain('Вакансия закрыта'));
    expect(view?.container.textContent).toContain('IT Director');
    expect(view?.container.textContent).toContain('2 сохранённые вакансии');
    expect(view?.container.textContent).not.toContain('Сохранённых вакансий нет');
  });
  it('B843: сохранённая своя вакансия — строкой таблицы, карточку подборки для неё не читаем', () => {
    saved.value = new Map([['own-1', { id: 'a1' }]]);
    own.items = [{ id: 'own-1' }, { id: 'own-2' }];
    const shown = text(false);
    expect(shown).toContain('своя:own-1');
    expect(shown).not.toContain('своя:own-2');
    expect(shown).toContain('1 сохранённая вакансия');
    expect(card.read).not.toHaveBeenCalled();
  });
  it('B843: свои вакансии ещё читаются — не «пусто»', () => {
    saved.value = new Map([['own-1', { id: 'a1' }]]);
    own.loaded = false;
    expect(text(false)).not.toContain('Сохранённых вакансий нет');
  });
});
