// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { setTranslatorSource } from '../../../shared/i18n/t';
import openCatalogMatch from './catalogMatch';

const JOB = {
  title: 'Softwareentwickler (m/w/d)',
  salary: '',
  meta: 'Berlin',
  href: '/de/vacancies/job/softwareentwickler-1',
};

afterEach(() => {
  setTranslatorSource(null);
  document.documentElement.lang = 'ru';
  document.body.innerHTML = '';
});

describe('B918: окно «Узнать совпадение» на странице другого языка', () => {
  it('открывается на языке страницы', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.documentElement.lang = 'de';

    await act(async () => {
      await openCatalogMatch(JOB, null);
    });

    const text = document.querySelector('[role="dialog"]')?.textContent ?? '';
    expect(text).toContain(JOB.title);
    expect(text).not.toMatch(/[\u0400-\u04FF]/u);
  });
});
