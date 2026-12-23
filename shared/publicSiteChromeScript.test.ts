// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalogChromeHeader } from '../server/vacancies/catalogChrome';

const SCRIPT = readFileSync(join(process.cwd(), 'public/assets/oq-chrome-4.js'), 'utf8');

function press(key: string): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
}

describe('B574, B888: oq-chrome-4.js on server-rendered pages', () => {
  beforeEach(() => {
    document.body.innerHTML = catalogChromeHeader();
    new Function(SCRIPT)();
  });

  const caret = (list: string, where = 'nav') =>
    document.querySelector<HTMLButtonElement>(
      `${where === 'menu' ? '.ps-menu' : '.ps-nav'} .ps-sl > a[href="/#${list}"] ~ .ps-sl-caret`,
    )!;

  it('opens the tools list from the arrow and closes it with Escape, focus back on the arrow', () => {
    const trigger = caret('tools');
    const panel = document.getElementById('ps-tooldrop-menu')!;
    expect(panel.hidden).toBe(true);
    trigger.click();
    expect(panel.hidden).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.querySelectorAll('a')).toHaveLength(6);
    press('Escape');
    expect(panel.hidden).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('the word stays a plain link to its block', () => {
    const word = document.querySelector<HTMLAnchorElement>('.ps-nav .ps-sl > a[href="/#tools"]')!;
    expect(word.getAttribute('href')).toBe('/#tools');
    expect(word.getAttribute('aria-expanded')).toBeNull();
  });

  it('«Скачать» lists only the two installers', () => {
    caret('download').click();
    const links = [...document.querySelectorAll<HTMLAnchorElement>('#ps-download-menu a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/downloads/openqareer-windows.exe',
      '/downloads/openqareer-macos.dmg',
    ]);
    expect(links.map((a) => a.textContent)).toEqual(['Для Windows', 'Для Mac']);
  });

  it('closes a list on a click outside', () => {
    caret('tools').click();
    expect(document.getElementById('ps-tooldrop-menu')!.hidden).toBe(false);
    document.body.click();
    expect(document.getElementById('ps-tooldrop-menu')!.hidden).toBe(true);
  });

  it('gives the phone menu its own copy of the sections with both groups', () => {
    const menu = document.getElementById('ps-menu')!;
    expect(caret('tools', 'menu').getAttribute('aria-controls')).toBe('ps-menu-tools');
    expect(caret('download', 'menu').getAttribute('aria-controls')).toBe('ps-menu-download');
    expect(menu.querySelector('a[href="/#tariffs"]')).not.toBeNull();
    caret('download', 'menu').click();
    expect(document.getElementById('ps-menu-download')!.hidden).toBe(false);
  });

  it('a link to a block closes the phone menu', () => {
    const button = document.querySelector<HTMLButtonElement>('[data-ps-menu]')!;
    button.click();
    expect(document.getElementById('ps-menu')!.hidden).toBe(false);
    document
      .querySelector<HTMLAnchorElement>('#ps-menu a[href="/#how"]')!
      .addEventListener('click', (e) => e.preventDefault());
    document.querySelector<HTMLAnchorElement>('#ps-menu a[href="/#how"]')!.click();
    expect(document.getElementById('ps-menu')!.hidden).toBe(true);
  });
});
