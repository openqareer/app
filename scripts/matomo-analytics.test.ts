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
    const dom = run('https://openqareer.com/faq', { ym: true, mt: true });
    expect(sources(dom)).toContain('https://stats.openqareer.com/matomo.js');
    const calls = paq(dom).map((c) => [...c]);
    expect(calls).toContainEqual(['setTrackerUrl', 'https://stats.openqareer.com/matomo.php']);
    expect(calls).toContainEqual(['setSiteId', '1']);
    expect(calls.at(-1)).toEqual(['trackPageView']);
    dom.window.close();
  });

  it('до выбора и после отказа Matomo не грузится', () => {
    for (const saved of [null, { ym: false }, { ym: true, mt: false }]) {
      const dom = run('https://openqareer.com/faq', saved);
      expect(sources(dom).some((s) => s.includes('stats.openqareer.com'))).toBe(false);
      expect((dom.window as unknown as { _paq?: unknown })._paq).toBeUndefined();
      dom.window.close();
    }
  });

  it.each(['/app', '/app/jobs', '/login', '/signup', '/admin'])(
    'в кабинете и на входе счётчика нет: %s',
    (path) => {
      const dom = run(`https://openqareer.com${path}`, { ym: true, mt: true });
      expect(sources(dom)).toHaveLength(0);
      dom.window.close();
    },
  );

  it('на публичном инструменте адрес и источник очищены от введённых данных', () => {
    const dom = run('https://openqareer.com/tools/country-fit?income=60000', {
      ym: true,
      mt: true,
    });
    const calls = paq(dom).map((c) => [...c]);
    expect(calls).toContainEqual(['setCustomUrl', 'https://openqareer.com/tools/country-fit']);
    expect(JSON.stringify(calls)).not.toMatch(/income|60000/u);
    dom.window.close();
  });

  it('прежний выбор {ym:true} без mt: Метрика работает, Matomo нет, баннер показан снова', () => {
    const dom = run('https://openqareer.com/faq', { ym: true });
    const src = sources(dom);
    expect(src).toContain('https://mc.yandex.ru/metrika/tag.js?id=113691129');
    expect(src.some((s) => s.includes('stats.openqareer.com'))).toBe(false);
    expect(dom.window.document.querySelector('.oq-consent')).not.toBeNull();
    dom.window.close();
  });

  it('прежний отказ {ym:false} остаётся отказом: ни счётчиков, ни баннера', () => {
    const dom = run('https://openqareer.com/faq', { ym: false });
    expect(sources(dom)).toHaveLength(0);
    expect(dom.window.document.querySelector('.oq-consent')).toBeNull();
    dom.window.close();
  });

  it('{ym:false, mt:true}: только Matomo', () => {
    const dom = run('https://openqareer.com/faq', { ym: false, mt: true });
    const src = sources(dom);
    expect(src).toEqual(['https://stats.openqareer.com/matomo.js']);
    expect(dom.window.document.querySelector('.oq-consent')).toBeNull();
    dom.window.close();
  });

  it('после выбора с mt баннер больше не показывается', () => {
    const dom = run('https://openqareer.com/faq', { ym: true, mt: false });
    expect(dom.window.document.querySelector('.oq-consent')).toBeNull();
    dom.window.close();
  });

  describe('баннер', () => {
    const open = (saved: Record<string, unknown> | null, tz?: string) => {
      const dom = new JSDOM('<!doctype html><body></body>', {
        url: 'https://openqareer.com/faq',
        runScripts: 'outside-only',
      });
      if (tz) {
        const real = dom.window.Intl.DateTimeFormat;
        dom.window.Intl.DateTimeFormat = function () {
          return { resolvedOptions: () => ({ timeZone: tz }) };
        } as unknown as typeof real;
      }
      if (saved) {
        dom.window.localStorage.setItem(
          'oq-consent-analytics',
          JSON.stringify({ ...saved, at: new Date().toISOString() }),
        );
      }
      dom.window.eval(SCRIPT);
      return dom;
    };
    const doc = (dom: JSDOM) => dom.window.document;
    const stored = (dom: JSDOM) =>
      JSON.parse(dom.window.localStorage.getItem('oq-consent-analytics')!);

    it('«Другие варианты»: два переключателя с нужными подписями', () => {
      const dom = open(null);
      doc(dom).querySelector<HTMLButtonElement>('.oq-consent-more')!.click();
      const rows = [...doc(dom).querySelectorAll('.oq-consent-option')];
      expect(rows.map((r) => r.querySelector('b')!.textContent)).toEqual([
        'Яндекс Метрика',
        'Matomo',
      ]);
      expect(rows.map((r) => r.querySelector('span span')!.textContent)).toEqual([
        'посещения, клики, запись сессии',
        'посещения и источники переходов',
      ]);
      dom.window.close();
    });

    it('«Принять» включает оба и сохраняет ym и mt', () => {
      const dom = open(null);
      doc(dom).querySelector<HTMLButtonElement>('.oq-consent-accept')!.click();
      expect(stored(dom)).toMatchObject({ ym: true, mt: true });
      expect(sources(dom)).toContain('https://stats.openqareer.com/matomo.js');
      dom.window.close();
    });

    it('переключатели сохраняются отдельно', () => {
      const dom = open(null);
      doc(dom).querySelector<HTMLButtonElement>('.oq-consent-more')!.click();
      const boxes = [...doc(dom).querySelectorAll<HTMLInputElement>('.oq-consent-option input')];
      boxes[1].checked = false;
      doc(dom).querySelector<HTMLButtonElement>('.oq-consent-accept')!.click();
      expect(stored(dom)).toMatchObject({ ym: true, mt: false });
      expect(sources(dom).some((s) => s.includes('stats.openqareer.com'))).toBe(false);
      dom.window.close();
    });

    it('строгий регион: «Отказаться» выключает оба, переключатели по умолчанию выключены', () => {
      const dom = open(null, 'Europe/Berlin');
      doc(dom).querySelector<HTMLButtonElement>('.oq-consent-more')!.click();
      const boxes = [...doc(dom).querySelectorAll<HTMLInputElement>('.oq-consent-option input')];
      expect(boxes.map((b) => b.checked)).toEqual([false, false]);
      doc(dom).querySelector<HTMLButtonElement>('.oq-consent-accept')!.click();
      expect(stored(dom)).toMatchObject({ ym: false, mt: false });
      dom.window.close();
      const refuse = open(null, 'Europe/Berlin');
      doc(refuse).querySelector<HTMLButtonElement>('.oq-consent-refuse')!.click();
      expect(stored(refuse)).toMatchObject({ ym: false, mt: false });
      refuse.window.close();
    });

    it('отзыв одного счётчика стирает cookie только его', () => {
      const dom = open({ ym: true, mt: true });
      dom.window.dispatchEvent(new dom.window.Event('pointerdown'));
      doc(dom).cookie = '_ym_uid=1; path=/';
      doc(dom).cookie = '_pk_id.1.abcd=2; path=/';
      doc(dom)
        .querySelector('body')!
        .insertAdjacentHTML('beforeend', '<a data-oq-consent-open>x</a>');
      doc(dom).querySelector<HTMLElement>('[data-oq-consent-open]')!.click();
      const boxes = [...doc(dom).querySelectorAll<HTMLInputElement>('.oq-consent-option input')];
      boxes[1].checked = false; // Matomo выключен, Метрика остаётся
      doc(dom).querySelector<HTMLButtonElement>('.oq-consent-accept')!.click();
      expect(stored(dom)).toMatchObject({ ym: true, mt: false });
      expect(doc(dom).cookie).toContain('_ym_uid');
      expect(doc(dom).cookie).not.toContain('_pk_id');
      dom.window.close();
    });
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
