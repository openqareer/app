// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { renderChromeHeaderHtml } from '../../../../shared/publicSiteChrome';
import { DE_CONTENT } from './de';
import { EN_CONTENT } from './en';
import { ES_CONTENT } from './es';
import { FR_CONTENT } from './fr';
import { PT_CONTENT } from './pt';
import { LocalizedShell } from './shell';

type Viewer = 'guest' | 'member' | 'admin';
const LANGUAGES = [
  ['en', EN_CONTENT],
  ['de', DE_CONTENT],
  ['es', ES_CONTENT],
  ['pt-br', PT_CONTENT],
  ['fr', FR_CONTENT],
] as const;

/** Правила «кому что видно» берутся из настоящего стиля, а не пересказываются. */
function visibilityRules(): string {
  const css = readFileSync('src/features/site/publicSite.css', 'utf8');
  const rule = /html:not\(\[data-oq-signed-in\]\) \.ps-member,[^}]+\}/u.exec(css);
  if (!rule) throw new Error('правила ролей не найдены в publicSite.css');
  return rule[0];
}

beforeAll(() => {
  const style = document.createElement('style');
  style.textContent = visibilityRules();
  document.head.append(style);
});

/** Ссылки, которые видит этот посетитель, — адресами. */
function shown(markup: string, viewer: Viewer, selector: string): string[] {
  document.documentElement.toggleAttribute('data-oq-signed-in', viewer !== 'guest');
  document.documentElement.toggleAttribute('data-oq-admin', viewer === 'admin');
  document.body.innerHTML = markup;
  return [...document.querySelectorAll<HTMLAnchorElement>(selector)]
    .filter((link) => getComputedStyle(link).display !== 'none')
    .map((link) => link.getAttribute('href') ?? '');
}

const russian = renderChromeHeaderHtml('<a href="/"></a>');

describe.each(LANGUAGES)('B874: шапка на %s такая же, как на русской', (code, content) => {
  const markup = renderToStaticMarkup(
    <LocalizedShell code={code} chrome={content.chrome} hasBlog mainClass="hm">
      {null}
    </LocalizedShell>,
  );

  it.each([
    ['guest', [`/${code}/login`]],
    ['member', ['/app']],
    ['admin', ['/admin']],
  ] as const)('кнопки справа: %s', (viewer, expected) => {
    expect(shown(markup, viewer, '.ps-top-actions > a')).toEqual(expected);
    expect(shown(russian, viewer, '.ps-top-actions > a')).toEqual(
      expected.map((href) => href.replace(`/${code}/`, '/')),
    );
  });

  it.each([
    ['guest', [`/${code}/login`]],
    ['member', []],
    ['admin', []],
  ] as const)('вход в меню телефона: %s', (viewer, expected) => {
    expect(shown(markup, viewer, '.ps-menu > a.ps-menu-login')).toEqual(expected);
  });
});
