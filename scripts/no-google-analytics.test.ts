import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { LEGAL_CONTENT } from '../src/features/legal/legalContent';

// B855: Google Analytics убран (ч. 5 ст. 18 152-ФЗ). Яндекс Метрика остаётся.
const GA =
  /googletagmanager|google-analytics|analytics\.google|gtag|G-WHV17PST41|Google Analytics/iu;
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const SCRIPTS = [2, 3, 4, 5].map((n) => `public/assets/oq-analytics-${n}.js`);

function run(file: string, saved: Record<string, unknown> | null) {
  const dom = new JSDOM('<!doctype html><body></body>', {
    url: 'https://openqareer.com/faq',
    runScripts: 'outside-only',
  });
  if (saved) {
    dom.window.localStorage.setItem(
      'oq-consent-analytics',
      JSON.stringify({ ...saved, at: new Date().toISOString() }),
    );
  }
  dom.window.eval(read(file));
  dom.window.dispatchEvent(new dom.window.Event('pointerdown'));
  return dom;
}

describe('B855: в сборке нет Google Analytics', () => {
  it.each(SCRIPTS)('%s не содержит обращений к GA', (file) => {
    expect(read(file)).not.toMatch(GA);
  });

  it.each(SCRIPTS)('%s с прежним согласием {ym, ga} не ставит gtag', (file) => {
    const dom = run(file, { ym: true, ga: true });
    const win = dom.window as unknown as { gtag?: unknown; dataLayer?: unknown };
    expect(win.gtag).toBeUndefined();
    const sources = [...dom.window.document.querySelectorAll('script')].map((s) => s.src);
    expect(sources.some((src) => GA.test(src))).toBe(false);
    expect(sources).toContain('https://mc.yandex.ru/metrika/tag.js?id=113691129');
    dom.window.close();
  });

  it('выбор без поля ga принимается и баннер не показывается', () => {
    const dom = run('public/assets/oq-analytics-5.js', { ym: true });
    expect(dom.window.document.querySelectorAll('script')).toHaveLength(2);
    expect(dom.window.document.querySelector('.oq-consent')).toBeNull();
    dom.window.close();
  });

  it('баннер предлагает только Яндекс Метрику', () => {
    const dom = run('public/assets/oq-analytics-5.js', null);
    dom.window.document.querySelector<HTMLButtonElement>('.oq-consent-more')!.click();
    expect(dom.window.document.querySelector('.oq-consent')!.textContent).not.toMatch(/Google/u);
    expect(dom.window.document.querySelectorAll('.oq-consent-option')).toHaveLength(1);
    dom.window.close();
  });

  it('CSP прода не разрешает домены Google Analytics', () => {
    const caddy = read('deploy/Caddyfile.openqareer');
    expect(caddy).not.toMatch(GA);
    expect(caddy).toContain('https://mc.yandex.ru');
  });

  it('политика конфиденциальности не называет Google Analytics', () => {
    expect(JSON.stringify(LEGAL_CONTENT)).not.toMatch(GA);
  });

  it('проверочные скрипты не ждут GA', () => {
    expect(read('scripts/verify-analytics-navigation.mjs')).not.toMatch(GA);
    expect(read('scripts/verify-built-shell.mjs')).not.toMatch(GA);
  });

  it('страницы ссылаются на новый адрес скрипта', () => {
    for (const file of ['index.html', 'server/vacancies/vacancyCatalogDocument.ts']) {
      const source = read(file);
      expect(source).toContain('/assets/oq-analytics-5.js');
      expect(source).not.toMatch(/oq-analytics-[234]\.js/u);
    }
  });
});
