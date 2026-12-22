// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const SCRIPT = readFileSync(join(process.cwd(), 'public/assets/oq-vacancy-list-2.js'), 'utf8');

const row = (title: string): string => `<tr><td class="c1"><a href="#">${title}</a></td></tr>`;
const more = (href: string): string =>
  `<div class="more"><a class="ps-btn" data-more href="${href}">Показать ещё</a></div>`;
const page = (rows: string, next?: string): string =>
  `<div class="jl" data-jobs data-t-more="Показать ещё" data-t-fail="Не удалось" data-t-retry="Повторить">` +
  `<table class="jt"><tbody>${rows}</tbody></table></div>${next ? more(next) : ''}`;

const answers = new Map<string, string>();
const fetchMock = vi.fn(async (href: string) => ({
  ok: true,
  text: async () => answers.get(href) ?? '',
}));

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

describe('B928: «Показать ещё» на списке вакансий', () => {
  beforeAll(() => vi.stubGlobal('fetch', fetchMock));
  afterEach(() => {
    answers.clear();
    fetchMock.mockClear();
    for (const [type, listener] of listeners.splice(0))
      document.removeEventListener(type, listener);
    vi.restoreAllMocks();
  });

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
