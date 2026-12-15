import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

// B864: согласие на шаги воронки в кабинете отдельное от публичного mt.
const SCRIPT = readFileSync(new URL('../public/assets/oq-analytics-6.js', import.meta.url), 'utf8');
const NOW = () => new Date().toISOString();

function run(path: string, saved: Record<string, unknown> | null, tauri = false) {
  const dom = new JSDOM('<!doctype html><body></body>', {
    url: `https://openqareer.com${path}`,
    runScripts: 'outside-only',
  });
  for (const [key, value] of Object.entries(saved ?? {})) {
    dom.window.localStorage.setItem(key, JSON.stringify(value));
  }
  if (tauri) (dom.window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
  dom.window.eval(SCRIPT);
  dom.window.dispatchEvent(new dom.window.Event('pointerdown'));
  return dom;
}
const scripts = (dom: JSDOM): string[] =>
  [...dom.window.document.querySelectorAll('script')].map((s) => s.src);
const buttons = (dom: JSDOM): string[] =>
  [...dom.window.document.querySelectorAll('.oq-consent button')].map((b) => b.textContent ?? '');
function openOptions(dom: JSDOM): void {
  const more = [...dom.window.document.querySelectorAll('.oq-consent button')].find(
    (b) => b.textContent === 'Другие варианты',
  ) as HTMLElement | undefined;
  if (more) more.click();
  else dom.window.document.querySelector<HTMLElement>('.oq-consent-more')?.click();
}
const stored = (dom: JSDOM) => dom.window.localStorage.getItem('oq-consent-cabinet');

describe('согласие на кабинет', () => {
  it.each(['/signup', '/login'])(
    'на %s спрашивает про кабинет: «Принять» и «Отказаться»',
    (path) => {
      const dom = run(path, null);
      expect(buttons(dom)).toEqual(['Принять', 'Отказаться']);
      expect(scripts(dom)).toEqual([]);
      expect(stored(dom)).toBeNull();
      dom.window.close();
    },
  );

  it('плашка кабинета: короткий текст, как у обычной, подробности только в политике', () => {
    const dom = run('/signup', null);
    const text = dom.window.document.querySelector('.oq-consent-text')?.textContent ?? '';
    expect(text).toBe(
      'Мы используем cookie для статистики.',
    );
    dom.window.close();
  });

  it('пока фокус в поле, плашка скрыта (клавиатура), после ухода фокуса возвращается; запас снизу снимается при закрытии', () => {
    const dom = run('/signup', null);
    const doc = dom.window.document;
    const input = doc.createElement('input');
    doc.body.appendChild(input);
    const banner = doc.querySelector<HTMLElement>('.oq-consent')!;
    expect(doc.body.style.paddingBottom).not.toBe('');
    input.focus();
    expect(banner.style.display).toBe('none');
    input.blur();
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(banner.style.display).toBe('');
        doc.querySelector<HTMLElement>('.oq-consent-accept')!.click();
        expect(doc.body.style.paddingBottom).toBe('');
        dom.window.close();
        resolve();
      }, 10);
    });
  });

  it('прежнее согласие mt кабинет не включает: плашка всё равно показана, счётчик не грузится', () => {
    const dom = run('/signup', {
      'oq-consent-analytics': { ym: true, mt: true, at: NOW() },
    });
    expect(buttons(dom)).toEqual(['Принять', 'Отказаться']);
    expect(scripts(dom).some((src) => src.includes('stats.openqareer.com'))).toBe(false);
    dom.window.close();
  });

  it('«Принять» и «Отказаться» сохраняют выбор версии 1 и закрывают плашку, скриптов нет', () => {
    for (const [index, mc] of [
      [0, true],
      [1, false],
    ] as const) {
      const dom = run('/login', null);
      (dom.window.document.querySelectorAll('.oq-consent button')[index] as HTMLElement).click();
      expect(JSON.parse(stored(dom) ?? '{}')).toMatchObject({ v: 1, mc });
      expect(dom.window.document.querySelector('.oq-consent')).toBeNull();
      expect(scripts(dom)).toEqual([]);
      dom.window.close();
    }
  });

  it('выбор уже сделан — плашки нет; устаревшая версия спрашивается заново', () => {
    const fresh = run('/signup', { 'oq-consent-cabinet': { v: 1, mc: true, at: NOW() } });
    expect(buttons(fresh)).toEqual([]);
    const old = run('/signup', { 'oq-consent-cabinet': { v: 0, mc: true, at: NOW() } });
    expect(buttons(old)).toEqual(['Принять', 'Отказаться']);
    fresh.window.close();
    old.window.close();
  });

  it.each(['/app', '/app/vacancies', '/admin'])('на %s плашки и скриптов нет', (path) => {
    const dom = run(path, null);
    expect(buttons(dom)).toEqual([]);
    expect(scripts(dom)).toEqual([]);
    dom.window.close();
  });

  it('в окне .app плашки и счётчика нет ни на входе, ни на публичных страницах', () => {
    for (const path of ['/signup', '/login', '/app']) {
      const dom = run(path, null, true);
      expect(buttons(dom)).toEqual([]);
      expect(scripts(dom)).toEqual([]);
      dom.window.close();
    }
  });

  it('переход внутри сайта на /signup показывает плашку, уход с входа убирает её', async () => {
    const dom = run('/app', null);
    expect(buttons(dom)).toEqual([]);
    dom.window.history.pushState({}, '', '/signup');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(buttons(dom)).toEqual(['Принять', 'Отказаться']);
    dom.window.history.pushState({}, '', '/app');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(buttons(dom)).toEqual([]);
    dom.window.close();
  });

  it('ответившему на общей плашке вторая не показывается сразу, только при следующей загрузке', async () => {
    const dom = run('/faq', null);
    (dom.window.document.querySelector('.oq-consent-accept') as HTMLElement).click();
    dom.window.history.pushState({}, '', '/signup');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(dom.window.document.querySelectorAll('.oq-consent')).toHaveLength(0);
    dom.window.close();
  });

  it('плашка кабинета помечена модификатором, ссылка на политику одна и без отдельной высоты', () => {
    const dom = run('/signup', null);
    const banner = dom.window.document.querySelector('.oq-consent');
    expect(banner?.classList.contains('oq-consent--cabinet')).toBe(true);
    expect(banner?.querySelectorAll('a.oq-consent-more')).toHaveLength(1);
    dom.window.close();
  });

  it('в «Другие варианты» без выбора по кабинету окно прежнее: два переключателя', () => {
    const dom = run('/faq', null);
    openOptions(dom);
    expect(dom.window.document.querySelectorAll('.oq-consent input')).toHaveLength(2);
    expect(stored(dom)).toBeNull();
    dom.window.close();
  });

  it('после выбора на входе в «Другие варианты» есть третий переключатель: отзыв меняет выбор', () => {
    const dom = run('/faq', { 'oq-consent-cabinet': { v: 1, mc: true, at: NOW() } });
    openOptions(dom);
    const boxes = [...dom.window.document.querySelectorAll<HTMLInputElement>('.oq-consent input')];
    expect(boxes).toHaveLength(3);
    expect(boxes[2].checked).toBe(true);
    expect(dom.window.document.querySelector('.oq-consent-option:last-of-type')?.textContent).toBe(
      'Статистика в кабинете',
    );
    boxes[2].checked = false;
    (dom.window.document.querySelector('.oq-consent-accept') as HTMLElement).click();
    expect(JSON.parse(stored(dom) ?? '{}')).toMatchObject({ v: 1, mc: false });
    dom.window.close();
  });

  it('«Принять» на публичной странице кабинет не включает', () => {
    const dom = run('/faq', null);
    (dom.window.document.querySelector('.oq-consent-accept') as HTMLElement).click();
    expect(stored(dom)).toBeNull();
    dom.window.close();
  });
});
