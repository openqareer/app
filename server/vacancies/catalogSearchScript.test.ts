// @vitest-environment jsdom
/** Форма поиска каталога в браузере: введённая должность не пропадает молча. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setTranslatorSource } from '../../shared/i18n/t';
import { inLanguage, languageTranslator, requestLanguage } from '../i18n/requestLanguage';
import { searchForm, type SearchState } from './catalogListingSearch';
import type { CatalogPage } from './vacancyCatalogPage';

setTranslatorSource(() => languageTranslator(requestLanguage()));
afterEach(() => vi.useRealTimers());

const INDEX = {
  cities: [
    ['paris', 'Paris', 9259],
    ['sao-paulo', 'São Paulo', 873],
  ],
  roles: [
    ['product-manager', 'Product Manager', 40, 'paris'],
    ['analista-fiscal', 'Analista fiscal', 17, 'sao-paulo'],
    ['analista-contable', 'Analista contable', 9, 'sao-paulo'],
  ],
};

const VARIANTS = [
  { name: 'русская страница', language: 'ru', script: 8, base: '/vacancies' },
  { name: 'другой язык', language: 'fr', script: 9, base: '/fr/vacancies' },
] as const;

type Variant = (typeof VARIANTS)[number];

interface Network {
  /** Адреса списков, которые уводят в другое место. */
  readonly moved?: readonly string[];
  /** Сервер не отвечает на HEAD или на список подсказок; `down` — список не получить вовсе. */
  readonly head?: 'hang';
  readonly index?: 'hang' | 'down';
  /** Свой список подсказок вместо общего. */
  readonly data?: typeof INDEX;
}

async function mount(variant: Variant, state: SearchState = {}, network: Network = {}) {
  const form = inLanguage(variant.language, () =>
    searchForm({ entries: [] } as unknown as CatalogPage, { placeName: '', roleName: '' }, state),
  );
  document.body.innerHTML = form;
  const assign = vi.fn();
  const never = () => new Promise<never>(() => {});
  const fetch = vi.fn(async (url: string, init?: { method?: string }) => {
    if (init?.method === 'HEAD') {
      if (network.head === 'hang') return never();
      return { ok: true, redirected: (network.moved ?? []).includes(url) };
    }
    if (network.index === 'hang') return never();
    if (network.index === 'down') throw new Error('offline');
    return { json: async () => network.data ?? INDEX };
  });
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

  describe.each(['click', 'enter'] as const)('неполное название, первое нажатие (%s)', (send) => {
    const press = async (role: string, city?: string, network: Network = {}) => {
      const page = await mount(variant, {}, network);
      if (city) page.type('city', city);
      page.type('role', role);
      if (send === 'click') {
        page.input('role').blur();
        page.click();
      } else page.enter('role');
      await page.settle();
      return page.assign;
    };

    it('подходит одна профессия: её страница в выбранном городе', async () => {
      expect(await press('analista fis', 'Paris')).toHaveBeenCalledWith(
        at('/paris/analista-fiscal'),
      );
    });

    it('подходит одна, город не выбран: её самый большой список', async () => {
      expect(await press('product man')).toHaveBeenCalledWith(at('/paris/product-manager'));
    });

    it('подходит одна, но в городе такого списка нет: поиск по названию в нём', async () => {
      const assign = await press('analista fis', 'Paris', {
        moved: [at('/paris/analista-fiscal')],
      });
      expect(assign).toHaveBeenCalledWith(at('/paris?title=analista%20fis'));
    });

    it('подходят несколько: текст ищется в названиях, город сохранён', async () => {
      expect(await press('analista', 'São Paulo')).toHaveBeenCalledWith(
        at('/sao-paulo?title=analista'),
      );
    });

    it('ничего не подходит: поиск по названию', async () => {
      expect(await press('водител', 'Paris')).toHaveBeenCalledWith(
        at(`/paris?title=${encodeURIComponent('водител')}`),
      );
    });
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
    const page = await mount(variant, {}, { moved: [at('/paris/analista-fiscal')] });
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

  it('подсказки не различают знаки над буквами', async () => {
    const page = await mount(variant);
    page.type('city', 'sao paulo');
    page.type('role', 'ánalista');
    page.click();
    await page.settle();
    expect(page.options('role').join()).toContain('Analista fiscal');
  });

  it('сервер молчит на HEAD: через 2 секунды обычный переход', async () => {
    const page = await mount(variant, {}, { head: 'hang' });
    vi.useFakeTimers();
    page.type('city', 'Paris');
    page.type('role', 'product manager');
    page.click();
    await vi.advanceTimersByTimeAsync(2100);
    expect(page.assign).toHaveBeenCalledWith(at('/paris/product-manager'));
  });

  it.each(['hang', 'down'] as const)(
    'без списка подсказок (%s) поиск всё равно уходит',
    async (index) => {
      const page = await mount(variant, {}, { index });
      vi.useFakeTimers();
      page.type('city', 'Paris');
      page.type('role', 'comptable');
      page.click();
      await vi.advanceTimersByTimeAsync(2100);
      expect(page.assign).toHaveBeenCalledWith(`${variant.base}?title=comptable`);
    },
  );
});

const RUSSIAN_NAMES: typeof INDEX = {
  cities: [['moscow', 'Москва', 900]],
  roles: [
    ['product-manager', 'Менеджер продукта', 60, 'moscow'],
    ['smm-manager', 'SMM-менеджер', 40, 'moscow'],
    ['backend-engineer', 'Бэкенд-инженер', 30, 'moscow'],
  ],
};

describe('русский каталог: латинские слова из адреса находят профессию (B912)', () => {
  const mountRussian = () => mount(VARIANTS[0], {}, { data: RUSSIAN_NAMES });

  it.each([
    ['smm manager', 'SMM-менеджер', 'smm-manager'],
    ['Product Manager', 'Менеджер продукта', 'product-manager'],
    ['smm-менеджер', 'SMM-менеджер', 'smm-manager'],
    ['backend engineer', 'Бэкенд-инженер', 'backend-engineer'],
  ])('«%s»: подсказка по-русски и переход в список', async (typed, label, slug) => {
    const page = await mountRussian();
    page.type('role', typed);
    await page.settle();
    expect(page.options('role')).toEqual([expect.stringContaining(label)]);
    page.click();
    await page.settle();
    expect(page.assign).toHaveBeenCalledWith(`/vacancies/moscow/${slug}`);
  });

  it.each([
    ['product man', 'product-manager'],
    ['бэкенд', 'backend-engineer'],
  ])('часть названия «%s» с одной подходящей профессией открывает её', async (typed, slug) => {
    const page = await mountRussian();
    page.type('role', typed);
    page.click();
    await page.settle();
    expect(page.assign).toHaveBeenCalledWith(`/vacancies/moscow/${slug}`);
  });
});
