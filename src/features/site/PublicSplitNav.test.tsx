// @vitest-environment jsdom
import React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PublicSplitNav, openInShell } from './PublicSplitNav';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('B574, B888: «Инструменты» and «Скачать» split links', () => {
  let root: Root;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div><p id="outside">x</p>';
    root = createRoot(document.getElementById('app')!);
    act(() =>
      root.render(
        <PublicSplitNav
          list="tools"
          where="nav"
          link={{ label: 'Инструменты', href: '/#tools' }}
          current
        />,
      ),
    );
  });
  afterEach(() => act(() => root.unmount()));

  const caret = () => document.querySelector<HTMLButtonElement>('.ps-sl-caret')!;
  const word = () => document.querySelector<HTMLAnchorElement>('.ps-sl > a')!;

  it('the word links to the block; the arrow opens six tools and Escape closes them, focus on the arrow', () => {
    expect(word().getAttribute('href')).toBe('/#tools');
    expect(word().getAttribute('aria-current')).toBe('page');
    expect(caret().tagName).toBe('BUTTON');
    expect(caret().getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.ps-sl-list')).toBeNull();
    act(() => caret().click());
    expect(caret().getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelectorAll('#ps-tooldrop-menu a')).toHaveLength(6);
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(document.querySelector('.ps-sl-list')).toBeNull();
    expect(document.activeElement).toBe(caret());
  });

  it('clicking the word does not open the list', () => {
    word().addEventListener('click', (event) => event.preventDefault());
    act(() => word().click());
    expect(document.querySelector('.ps-sl-list')).toBeNull();
  });

  it('closes on a click outside', () => {
    act(() => caret().click());
    expect(document.querySelector('#ps-tooldrop-menu')).not.toBeNull();
    act(() => document.getElementById('outside')!.click());
    expect(document.querySelector('#ps-tooldrop-menu')).toBeNull();
  });

  it('«Скачать» lists only the Windows and Mac files', () => {
    act(() =>
      root.render(
        <PublicSplitNav
          list="download"
          where="menu"
          link={{ label: 'Скачать', href: '/#download' }}
        />,
      ),
    );
    act(() => caret().click());
    const links = [...document.querySelectorAll<HTMLAnchorElement>('#ps-menu-download a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/downloads/openqareer-windows.exe',
      '/downloads/openqareer-macos.dmg',
    ]);
  });

  it('opens a list the prerendered header had open, once', () => {
    document.documentElement.setAttribute('data-ps-open', 'ps-menu ps-tooldrop-menu');
    expect(openInShell('ps-tooldrop-menu')).toBe(true);
    expect(openInShell('ps-tooldrop-menu')).toBe(false);
    expect(document.documentElement.getAttribute('data-ps-open')).toBe('ps-menu');
    document.documentElement.removeAttribute('data-ps-open');
  });
});
