import { describe, expect, it } from 'vitest';
import { applyPriceCurrency } from './priceCurrencyHtml';

// B881: собранная страница написана в рублях; гостю не из России сервер меняет только суммы.
const PAGE =
  '<html lang="ru"><head><title>Тарифы: Standard 990 ₽</title>' +
  '<script type="application/ld+json">[{"@type":"Offer","name":"Free","price":"0","priceCurrency":"RUB"},' +
  '{"@type":"Offer","name":"Standard","price":"990","priceCurrency":"RUB"},' +
  '{"@type":"Offer","name":"Max","price":"5900","priceCurrency":"RUB"}]</script></head>' +
  '<body><b>0 ₽</b><b>от 990 ₽</b><b>2 400 ₽</b><b>5 900 ₽</b><b>240 000 ₽</b><b>1 990 ₽</b></body></html>';

describe('applyPriceCurrency', () => {
  it('рубли не трогает: робот и россиянин получают те же байты', () => {
    expect(applyPriceCurrency(PAGE, 'RUB')).toBe(PAGE);
  });

  it('в долларах меняет суммы тарифов в тексте и в разметке для поисковиков', () => {
    const html = applyPriceCurrency(PAGE, 'USD');

    expect(html).toContain('<html data-price-currency="USD" lang="ru">');
    expect(html).toContain('Standard $19</title>');
    expect(html).toContain('<b>$0</b><b>от $19</b><b>$39</b><b>$79</b>');
    expect(html).toContain('"name":"Free","price":"0","priceCurrency":"USD"');
    expect(html).toContain('"name":"Standard","price":"19","priceCurrency":"USD"');
    expect(html).toContain('"name":"Max","price":"79","priceCurrency":"USD"');
  });

  it('чужие суммы с теми же хвостами остаются', () => {
    const html = applyPriceCurrency(PAGE, 'USD');

    expect(html).toContain('<b>240 000 ₽</b><b>1 990 ₽</b>');
  });
});
