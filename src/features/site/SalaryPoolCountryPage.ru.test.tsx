/**
 * B921: компонент страницы страны переведён на тексты из данных; русская разметка обязана
 * остаться байт в байт. Эталоны в `__golden__` сняты до перевода.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { salaryCountryView, salaryPoolCountryView } from '../../../shared/salaryPublicPages';
import type { CountryCatalog } from '../../../shared/salaryCountryCities';
import { SalaryCountryPage, SalaryPoolCountryPage } from './SalaryPublicPages';
import { catalog } from './salaryRuFixture';

const pool = (value: CountryCatalog) =>
  renderToStaticMarkup(<SalaryPoolCountryPage view={salaryPoolCountryView('usa', value)} />);

describe('русские страницы зарплат не изменились', () => {
  it('США с цифрой и городами', async () => {
    await expect(pool(catalog)).toMatchFileSnapshot('./__golden__/usa.ru.html');
  });
  it('США без цифры', async () => {
    await expect(pool({ ...catalog, pay: undefined })).toMatchFileSnapshot(
      './__golden__/usa-empty.ru.html',
    );
  });
  it('Германия на руки', async () => {
    const html = renderToStaticMarkup(
      <SalaryCountryPage view={salaryCountryView('germany', catalog)} />,
    );
    await expect(html).toMatchFileSnapshot('./__golden__/germany.ru.html');
  });
});
