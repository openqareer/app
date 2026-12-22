// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { catalogChromeHeader } from '../../../server/vacancies/catalogChrome';
import { openHome } from './brandHome';

const SCRIPT = readFileSync(join(process.cwd(), 'public/assets/oq-chrome-4.js'), 'utf8');
const scrollTo = vi.fn();

function reducedMotion(reduce: boolean): void {
  vi.stubGlobal('matchMedia', () => ({ matches: reduce }));
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', scrollTo);
  reducedMotion(false);
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('B925: логотип в приложении', () => {
  it('на главной плавно поднимает в самый верх', () => {
    const navigate = vi.fn();
    openHome('/', navigate);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('без анимации, когда человек просит меньше движения', () => {
    reducedMotion(true);
    openHome('/', vi.fn());
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
  });

  it('с другой страницы ведёт на главную', () => {
    window.history.replaceState(null, '', '/faq');
    const navigate = vi.fn();
    openHome('/', navigate);
    expect(navigate).toHaveBeenCalledWith('/');
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe('B925: логотип на статической странице', () => {
  // Слушатель скрипта стоит на документе: ставится один раз на весь файл.
  let installed = false;
  beforeEach(() => {
    document.body.innerHTML = catalogChromeHeader();
    if (!installed) new Function(SCRIPT)();
    installed = true;
  });

  const click = (init: MouseEventInit = {}): MouseEvent => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
    // jsdom переходов не делает: отмечаем, перехватил ли клик скрипт.
    document.querySelector('.ps-brand img')!.dispatchEvent(event);
    return event;
  };

  it('на главной своего языка прокручивает вверх, а не перезагружает', () => {
    expect(click().defaultPrevented).toBe(true);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('с другой страницы остаётся обычной ссылкой', () => {
    window.history.replaceState(null, '', '/vacancies');
    expect(click().defaultPrevented).toBe(false);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('клик с Cmd открывает вкладку, как обычная ссылка', () => {
    expect(click({ metaKey: true }).defaultPrevented).toBe(false);
  });
});
