import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { LEGAL_CONTENT } from '../src/features/legal/legalContent';

// B855: собственный Matomo (stats.openqareer.com) под тем же согласием, что и Метрика.
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const SCRIPT = read('public/assets/oq-analytics-5.js');

function run(url: string, saved: Record<string, unknown> | null) {
  const dom = new JSDOM('<!doctype html><body></body>', {
    url,
    referrer: 'https://example.test/from?income=60000',
    runScripts: 'outside-only',
  });
  if (saved) {
    dom.window.localStorage.setItem(
      'oq-consent-analytics',
      JSON.stringify({ ...saved, at: new Date().toISOString() }),
    );
  }
  dom.window.eval(SCRIPT);
  dom.window.dispatchEvent(new dom.window.Event('pointerdown'));
  return dom;
}
const sources = (dom: JSDOM): string[] =>
  [...dom.window.document.querySelectorAll('script')].map((s) => s.src);
const paq = (dom: JSDOM): unknown[][] => (dom.window as unknown as { _paq: unknown[][] })._paq;

describe('Matomo на публичных страницах', () => {
  it('после согласия грузит matomo.js с нашего сервера и шлёт просмотр', () => {
    const dom = run('https://openqareer.com/faq', { ym: true });
    expect(sources(dom)).toContain('https://stats.openqareer.com/matomo.js');
    const calls = paq(dom).map((c) => [...c]);
    expect(calls).toContainEqual(['setTrackerUrl', 'https://stats.openqareer.com/matomo.php']);
    expect(calls).toContainEqual(['setSiteId', '1']);
    expect(calls.at(-1)).toEqual(['trackPageView']);
    dom.window.close();
  });

  it('до выбора и после отказа Matomo не грузится', () => {
    for (const saved of [null, { ym: false }]) {
      const dom = run('https://openqareer.com/faq', saved);
      expect(sources(dom).some((s) => s.includes('stats.openqareer.com'))).toBe(false);
      expect((dom.window as unknown as { _paq?: unknown })._paq).toBeUndefined();
      dom.window.close();
    }
  });

  it.each(['/app', '/app/jobs', '/login', '/signup', '/admin'])(
    'в кабинете и на входе счётчика нет: %s',
    (path) => {
      const dom = run(`https://openqareer.com${path}`, { ym: true });
      expect(sources(dom)).toHaveLength(0);
      dom.window.close();
    },
  );

  it('на публичном инструменте адрес и источник очищены от введённых данных', () => {
    const dom = run('https://openqareer.com/tools/country-fit?income=60000', { ym: true });
    const calls = paq(dom).map((c) => [...c]);
    expect(calls).toContainEqual(['setCustomUrl', 'https://openqareer.com/tools/country-fit']);
    expect(JSON.stringify(calls)).not.toMatch(/income|60000/u);
    dom.window.close();
  });

  it('CSP прода разрешает только наш сервер статистики', () => {
    const csp = read('deploy/Caddyfile.openqareer');
    for (const directive of ['connect-src', 'img-src', 'script-src']) {
      const line = csp.split(/;\s*/u).find((d) => d.includes(directive))!;
      expect(line, directive).toContain('https://stats.openqareer.com');
    }
    expect(csp).not.toMatch(/matomo\.cloud|cdn\.matomo/u);
  });

  it('политика конфиденциальности описывает Matomo', () => {
    const text = JSON.stringify(LEGAL_CONTENT.privacy);
    expect(text).toContain('Matomo');
    expect(text).toContain('stats.openqareer.com');
  });
});
