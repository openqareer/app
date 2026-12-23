// @vitest-environment jsdom
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthCardHeader } from './AuthPageComponents';

const logoHref = (htmlLang: string): string | undefined => {
  document.documentElement.lang = htmlLang;
  const html = renderToStaticMarkup(<AuthCardHeader title="t" onNavigate={() => {}} />);
  return /href="([^"]*)" class="auth-card-logo"/u.exec(html)?.[1];
};

describe('the logo above the form stays on the language of the page (B874)', () => {
  afterEach(() => {
    document.documentElement.lang = 'ru';
  });

  it.each([
    ['ru', '/'],
    ['en', '/en'],
    ['de', '/de'],
    ['es', '/es'],
    ['pt-BR', '/pt-br'],
    ['fr', '/fr'],
  ])('%s → %s', (htmlLang, home) => {
    expect(logoHref(htmlLang)).toBe(home);
  });
});
