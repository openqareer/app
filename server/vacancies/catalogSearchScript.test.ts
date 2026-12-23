// @vitest-environment jsdom
/** Форма поиска каталога в браузере: введённая должность не пропадает молча. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { setTranslatorSource } from '../../shared/i18n/t';
import { inLanguage, languageTranslator, requestLanguage } from '../i18n/requestLanguage';
import { searchForm, type SearchState } from './catalogListingSearch';
import type { CatalogPage } from './vacancyCatalogPage';

setTranslatorSource(() => languageTranslator(requestLanguage()));

const INDEX = {
  cities: [
    ['paris', 'Paris', 9259],
    ['sao-paulo', 'São Paulo', 873],
  ],
  roles: [
    ['product-manager', 'Product Manager', 40, 'paris'],
    ['analista-fiscal', 'Analista fiscal', 17, 'sao-paulo'],
  ],
};

const VARIANTS = [
  { name: 'русская страница', language: 'ru', script: 5, base: '/vacancies' },
  { name: 'другой язык', language: 'fr', script: 6, base: '/fr/vacancies' },
] as const;

type Variant = (typeof VARIANTS)[number];

async function mount(variant: Variant, state: SearchState = {}, moved: readonly string[] = []) {
  const form = inLanguage(variant.language, () =>
    searchForm({ entries: [] } as unknown as CatalogPage, { placeName: '', roleName: '' }, state),
  );
  document.body.innerHTML = form;
  const assign = vi.fn();
  const fetch = vi.fn(async (url: string, init?: { method?: string }) =>
    init?.method === 'HEAD'
      ? { ok: true, redirected: moved.includes(url) }
      : { json: async () => INDEX },
  );
  const source = readFileSync(
    join(process.cwd(), `public/assets/oq-vacancy-search-${variant.script}.js`),
    'utf8',
  );
  const browser = { location: { assign }, matchMedia: () => ({ matches: false }) };
  new Function('window', 'fetch', source)(browser, fetch);
  const input = (kind: 'role' | 'city') =>
    document.querySelector(`[data-cat-${kind}]`) as HTMLInputElement;
  const type = (kind: 'role' | 'city', value: string) => {
    input(kind).focus();
    input(kind).value = value;
    input(kind).dispatchEvent(new Event('input', { bubbles: true }));
  };
  const click = () => (document.querySelector('button[type=submit]') as HTMLButtonElement).click();
  /** Как браузер: Enter в поле отправляет форму, если скрипт не забрал клавишу себе. */
  const enter = (kind: 'role' | 'city') => {
    const key = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    if (input(kind).dispatchEvent(key)) input(kind).form!.requestSubmit();
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 180));
  const options = (kind: 'role' | 'city') => {
    const list = document.getElementById(`cat-${kind}-l`)!;
    return list.hidden ? [] : [...list.querySelectorAll('li')].map((item) => item.textContent);
  };
  return { assign, input, type, click, enter, settle, options };
}

describe.each(VARIANTS)('поиск каталога: $name', (variant) => {
  const at = (path: string) => `${variant.base}${path}`;

  it.each(['comptable', 'développeur', 'glassblower', 'стеклодув', 'QA'])(
    'должность «%s» вне подсказок открывает поиск по названию в городе, кнопкой и Enter',
    async (role) => {
      for (const send of ['click', 'enter'] as const) {
        const page = await mount(variant);
        page.type('city', 'Paris');
        page.type('role', role);
        if (send === 'click') page.click();
        else page.enter('role');
        await page.settle();
        expect(page.assign).toHaveBeenCalledWith(at(`/paris?title=${encodeURIComponent(role)}`));
      }
    },
  );

  it('без города поиск по названию идёт по всему каталогу языка', async () => {
    const page = await mount(variant);
    page.type('role', 'camarero');
    page.click();
    await page.settle();
    expect(page.assign).toHaveBeenCalledWith(`${variant.base}?title=camarero`);
  });

  it.each(['click', 'enter'] as const)(
    'похожие должности («analista», %s): остаёмся в форме с открытыми подсказками',
    async (send) => {
      const page = await mount(variant);
      page.type('city', 'São Paulo');
      page.type('role', 'analista');
      if (send === 'click') {
        page.input('role').blur();
        page.click();
      } else page.enter('role');
      await page.settle();
      expect(page.assign).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(page.input('role'));
      expect(page.input('role').getAttribute('aria-invalid')).toBe('true');
      expect(page.options('role').join()).toContain('Analista fiscal');
      page.type('role', 'analista f');
      expect(page.input('role').hasAttribute('aria-invalid')).toBe(false);
    },
  );

  it('повторное «Найти» с тем же текстом ищет его по названиям, а не держит в форме', async () => {
    const page = await mount(variant);
    page.type('role', 'analista');
    page.click();
    await page.settle();
    page.click();
    await page.settle();
    expect(page.assign).toHaveBeenCalledWith(`${variant.base}?title=analista`);
  });

  it('должность из подсказок открывает свой список', async () => {
    const page = await mount(variant);
    page.type('city', 'Paris');
    page.type('role', 'product manager');
    page.click();
    await page.settle();
    expect(page.assign).toHaveBeenCalledWith(at('/paris/product-manager'));
  });

  it('в городе нет списка этой должности: поиск по названию, а не весь город', async () => {
    const page = await mount(variant, {}, [at('/paris/analista-fiscal')]);
    page.type('city', 'Paris');
    page.type('role', 'Analista fiscal');
    page.click();
    await page.settle();
    expect(page.assign).toHaveBeenCalledWith(at('/paris?title=Analista%20fiscal'));
  });

  it('город не из списка не отбрасывается: остаёмся в поле города', async () => {
    const page = await mount(variant);
    page.type('role', 'comptable');
    page.type('city', 'Pariss');
    page.click();
    await page.settle();
    expect(page.assign).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(page.input('city'));
    expect(page.input('city').getAttribute('aria-invalid')).toBe('true');
  });

  it('на странице поиска по названию то же название ищется сразу, с фильтрами', async () => {
    const page = await mount(variant, { title: 'analista' });
    expect(page.input('role').value).toBe('analista');
    page.type('city', 'Paris');
    (document.querySelector('#cat-pay') as HTMLInputElement).value = '3 000';
    page.click();
    await page.settle();
    expect(page.assign).toHaveBeenCalledWith(at('/paris?salary=3000&title=analista'));
  });

  it('пока должность печатают, «такой нет» не показывается: поиск по названию её найдёт', async () => {
    const page = await mount(variant);
    page.type('role', 'comptable');
    await page.settle();
    expect(page.options('role')).toEqual([]);
  });
});
