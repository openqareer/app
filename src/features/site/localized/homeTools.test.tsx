// @vitest-environment jsdom
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { siteLanguage } from '../../../../shared/siteLanguages';
import { DE_CONTENT } from './de';
import { EN_CONTENT } from './en';
import { ES_CONTENT } from './es';
import { FR_CONTENT } from './fr';
import { HomeBody } from './pages';
import { PT_CONTENT } from './pt';

describe('B919: блок инструментов на главной языка', () => {
  it.each([
    ['en', EN_CONTENT],
    ['de', DE_CONTENT],
    ['es', ES_CONTENT],
    ['pt-br', PT_CONTENT],
    ['fr', FR_CONTENT],
  ] as const)('%s: ведёт на калькулятор и вопросы своего языка', (code, content) => {
    const page = document.createElement('div');
    page.innerHTML = renderToStaticMarkup(<HomeBody code={code} content={content} />);

    const links = [...page.querySelectorAll('#tools a.tool')].map((a) => a.getAttribute('href'));

    expect(links).toEqual([
      `/${code}/tools/interview-questions`,
      `/${code}/tools/salary-calculator`,
    ]);
    expect(siteLanguage(code).translatedPaths).toContain('/tools/salary-calculator');
    expect(page.querySelector('#tools')?.textContent).not.toMatch(/[а-яё]/iu);
  });
});
