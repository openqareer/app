// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const SCRIPT = readFileSync(join(process.cwd(), 'public/assets/oq-vacancy-list-3.js'), 'utf8');

const row = (title: string): string => `<tr><td class="c1"><a href="#">${title}</a></td></tr>`;
const more = (href: string): string =>
  `<div class="more"><a class="ps-btn" data-more href="${href}">Показать ещё</a></div>`;
const page = (rows: string, next?: string): string =>
  `<div class="jl" data-jobs data-t-loading="Загружаем…" data-t-more="Показать ещё" data-t-empty="Пусто" ` +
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

  it('после шести пустых кусков остаётся «Показать ещё»', async () => {
    chunks(8, 0);
    titled(page('', '/1'));
    await wait(20);
    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(link()).toBe('/7');
    expect(document.querySelector('[role=status]')).toBeNull();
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

  it.each([
    ['страница набрана', 24, '?title=a'],
    ['названия в адресе нет', 3, '?format=remote'],
  ])('не догружает, когда %s', async (_name, count, search) => {
    titled(page(rows(count), '/1'), search);
    await wait(20);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
