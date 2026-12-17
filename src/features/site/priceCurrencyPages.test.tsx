import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { landingTokenStats } from '../../../shared/landingStats';
import { applyPriceCurrency } from '../../../shared/priceCurrencyHtml';
import { FaqPage } from './FaqPage';
import { LandingPage } from './LandingPage';
import { landingStructuredData, tariffsStructuredData } from './publicSiteStructuredData';
import { TariffsPage } from './TariffsPage';

/** Любая сумма тарифа в рублях, в том числе неразрывным пробелом. */
const RUBLE_TARIFF = /(?<!\d)(?<!\d\s)(?:0|990|2\s400|5\s900)(?:\s|&nbsp;)?₽/gu;

// B881: сервер подменяет суммы в готовой странице. Новая запись цены не должна проскочить.
describe('B881: публичные страницы в долларах', () => {
  it.each([
    ['главная', () => <LandingPage onNavigate={() => {}} stats={landingTokenStats()} />],
    ['тарифы', () => <TariffsPage onNavigate={() => {}} />],
    ['вопросы', () => <FaqPage onNavigate={() => {}} stats={landingTokenStats()} />],
  ])('%s: ни одной рублёвой цены тарифа', (_, page) => {
    const html = applyPriceCurrency(`<html>${renderToStaticMarkup(page())}</html>`, 'USD');

    expect(html.match(RUBLE_TARIFF)).toBeNull();
    expect(html).toContain('$19');
  });
});

describe('B881: разметка для поисковиков в долларах', () => {
  it.each([landingStructuredData, tariffsStructuredData])('%o', (data) => {
    const html = applyPriceCurrency(`<html>${JSON.stringify(data())}</html>`, 'USD');

    expect(html).not.toContain('"RUB"');
    expect(html).toContain('"price":19,"priceCurrency":"USD"');
  });
});
