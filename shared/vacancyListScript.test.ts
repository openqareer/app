// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const SCRIPT = readFileSync(join(process.cwd(), 'public/assets/oq-vacancy-list-5.js'), 'utf8');

const row = (title: string): string => `<tr><td class="c1"><a href="#">${title}</a></td></tr>`;
const more = (href: string): string =>
  `<div class="more"><a class="ps-btn" data-more href="${href}">Показать ещё</a></div>`;
const page = (rows: string, next?: string): string =>
  `<div class="jl" data-jobs data-t-loading="Загружаем…" data-t-more="Показать ещё" data-t-empty="Пусто" data-t-none="Не нашлось" ` +
  `data-t-fail="Не удалось" data-t-retry="Повторить">` +
  `<table class="jt"><tbody>${rows}</tbody></table></div>${next ? more(next) : ''}`;

const answers = new Map<string, string>();
/** Отказ или остаток поисков в минуту для отдельных адресов. */
const limits = new Map<string, { status?: number; left?: string }>();
const fetchMock = vi.fn(async (href: string) => {
  const { status = 200, left = null } = limits.get(href) ?? {};
  const text = async () => answers.get(href) ?? '';
  return { ok: status === 200, status, headers: { get: () => left }, text };
});

const titles = (): (string | null)[] =>
  [...document.querySelectorAll('tbody tr a')].map((a) => a.textContent);
const press = (): void => document.querySelector<HTMLAnchorElement>('[data-more]')!.click();
const settle = async (): Promise<void> => {
  for (let i = 0; i < 20; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

const listeners: [string, EventListenerOrEventListenerObject][] = [];
const listen = document.addEventListener.bind(document);

/** Скрипт читает разметку при запуске: ставим первую страницу и запускаем его заново. */
function open(html: string): void {
  document.body.innerHTML = html;
  vi.spyOn(document, 'addEventListener').mockImplementation((type, listener) => {
    listeners.push([type, listener]);
    listen(type, listener);
  });
  new Function(SCRIPT)();
}

beforeAll(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  answers.clear();
  limits.clear();
  fetchMock.mockClear();
  for (const [type, listener] of listeners.splice(0)) document.removeEventListener(type, listener);
  vi.restoreAllMocks();
  window.history.replaceState({}, '', '/');
});

describe('B928: «Показать ещё» на списке вакансий', () => {
  it('страница с вакансиями сама ничего не догружает', async () => {
    open(page(row('Первая'), '/a'));
    await settle();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('пустой кусок под фильтром пропускается сам, без ошибки', async () => {
    open(page(row('Первая'), '/a'));
    answers.set('/a', page('', '/b'));
    answers.set('/b', page(row('Вторая'), '/c'));
    press();
    await settle();
    expect(titles()).toEqual(['Первая', 'Вторая']);
    expect(document.querySelector('.er')).toBeNull();
    expect(document.querySelector('[data-more]')!.getAttribute('href')).toBe('/c');
  });

  it('конец списка после пустого куска убирает кнопку, а не показывает ошибку', async () => {
    open(page(row('Первая'), '/a'));
    answers.set('/a', page(''));
    press();
    await settle();
    expect(titles()).toEqual(['Первая']);
    expect(document.querySelector('.er')).toBeNull();
    expect(document.querySelector<HTMLElement>('.more')!.hidden).toBe(true);
  });

  it('длинная пустота не крутит запросы без конца: после пяти кусков кнопка остаётся', async () => {
    open(page(row('Первая'), '/0'));
    for (let i = 0; i < 12; i += 1) answers.set(`/${i}`, page('', `/${i + 1}`));
    press();
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(document.querySelector('[data-more]')!.getAttribute('href')).toBe('/5');
    expect(document.querySelector('.er')).toBeNull();
  });

  it('пустая первая страница под фильтром ищет дальше сама и не уводит фокус', async () => {
    answers.set('/a', page(row('Вторая')));
    open(page('', '/a'));
    await settle();
    expect(titles()).toEqual(['Вторая']);
    expect(document.activeElement).toBe(document.body);
  });
});

describe('B918: короткий первый экран при ?title=', () => {
  const PAUSE = 300;
  const rows = (count: number): string => row('job').repeat(count);
  /** Куски `/1`, `/2`… по порядку; у каждого своё продолжение, пока список не кончился. */
  const chunks = (count: number, each: number, last = false): void => {
    for (let i = 1; i <= count; i += 1)
      answers.set(`/${i}`, page(rows(each), last && i === count ? undefined : `/${i + 1}`));
  };
  const wait = (steps = 1) => vi.advanceTimersByTimeAsync(PAUSE * steps);
  const titled = (html: string, search = '?title=a'): void => {
    window.history.replaceState({}, '', search);
    open(html);
  };
  const link = () => document.querySelector('[data-more]')?.getAttribute('href') ?? null;
  const busy = () => document.querySelector('.more button[disabled]')?.textContent ?? null;

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('догружает куски по одному с паузой, пока не наберётся страница', async () => {
    chunks(6, 8);
    titled(page(rows(3), '/1'));
    expect(busy()).toBe('Загружаем…');
    expect(fetchMock).not.toHaveBeenCalled();
    await wait();
    expect(fetchMock.mock.calls.map(([href]) => href)).toEqual(['/1']);
    await vi.advanceTimersByTimeAsync(PAUSE - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await wait(10);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(titles()).toHaveLength(27);
    expect(link()).toBe('/4');
    expect(document.querySelector('.skr')).toBeNull();
  });

  const status = () => document.querySelector('[role=status]')?.textContent ?? null;
  const table = () => document.querySelector<HTMLElement>('[data-jobs]')!;

  it('пока вакансий нет, читает дальше шести кусков, пока не найдёт', async () => {
    chunks(8, 0);
    answers.set('/9', page(rows(2), '/10'));
    titled(page('', '/1'));
    await wait(30);
    expect(titles()).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(9);
    expect(link()).toBe('/10');
    expect(status()).toBeNull();
  });

  it('за двенадцать пустых кусков не нашлось: говорит это и оставляет «Показать ещё»', async () => {
    chunks(20, 0);
    titled(page('', '/1'));
    await wait(30);
    expect(fetchMock).toHaveBeenCalledTimes(12);
    expect(status()).toBe('Не нашлось');
    expect(table().hidden).toBe(true);
    expect(link()).toBe('/13');
  });

  it('пустые куски читает и тогда, когда поисков в минуту осталось мало', async () => {
    chunks(3, 0);
    answers.set('/4', page(rows(1)));
    for (let i = 1; i <= 3; i += 1) limits.set(`/${i}`, { left: '3' });
    titled(page('', '/1'));
    await wait(30);
    expect(titles()).toHaveLength(1);
  });

  it('нажатие после «не нашлось» убирает плашку и показывает вакансии', async () => {
    chunks(12, 0);
    answers.set('/13', page(rows(2)));
    titled(page('', '/1'));
    await wait(30);
    press();
    await wait(1);
    expect(titles()).toHaveLength(2);
    expect(status()).toBeNull();
    expect(table().hidden).toBe(false);
  });

  it('отказ по частоте на пустой странице: ошибка с «Повторить», а не пустая таблица', async () => {
    limits.set('/1', { status: 429 });
    titled(page('', '/1'));
    await wait(20);
    expect(document.querySelector('[role=alert]')!.textContent).toContain('Не удалось');
    expect(table().hidden).toBe(true);
    // Атрибут hidden стили перебивают: занятой кнопки в блоке не должно остаться вовсе.
    expect(busy()).toBeNull();
  });

  it('список кончился, а вакансий нет: говорит об этом вместо пустой таблицы', async () => {
    chunks(2, 0, true);
    titled(page('', '/1'));
    await wait(20);
    expect(link()).toBeNull();
    expect(document.querySelector<HTMLElement>('[data-jobs]')!.hidden).toBe(true);
    expect(document.querySelector('[role=status]')!.textContent).toBe('Пусто');
  });

  it('оставляет поиски про запас: дальше по нажатию', async () => {
    chunks(2, 2);
    limits.set('/1', { left: '6' });
    titled(page('', '/1'));
    await wait(20);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(link()).toBe('/2');
  });

  it('отказ по частоте не показывает ошибку: остаётся «Показать ещё»', async () => {
    limits.set('/1', { status: 429 });
    titled(page(rows(1), '/1'));
    await wait(20);
    expect(link()).toBe('/1');
    expect(titles()).toHaveLength(1);
    expect(document.querySelector('[role=alert]')).toBeNull();
  });

  /** Список другого языка под фильтром: сервер помечает его `data-fill-empty`. */
  const marked = (html: string): string => html.replace('data-jobs ', 'data-jobs data-fill-empty ');

  it('фильтр на другом языке: дочитывает до первых вакансий и дальше по нажатию', async () => {
    chunks(2, 0);
    answers.set('/3', page(rows(2), '/4'));
    titled(marked(page('', '/1')), '?company=a');
    await wait(30);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(titles()).toHaveLength(2);
    expect(link()).toBe('/4');
  });

  it('фильтр на другом языке: ничего не нашлось — фраза без «Показать ещё»', async () => {
    chunks(20, 0);
    titled(marked(page('', '/1')), '?salary=9000');
    await wait(30);
    expect(fetchMock).toHaveBeenCalledTimes(12);
    expect(status()).toBe('Не нашлось');
    expect(table().hidden).toBe(true);
    expect(link()).toBeNull();
  });

  it.each([
    ['страница набрана', 24, '?title=a'],
    ['названия в адресе нет', 3, '?format=remote'],
  ])('не догружает, когда %s', async (_name, count, search) => {
    titled(page(rows(count), '/1'), search);
    await wait(20);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
