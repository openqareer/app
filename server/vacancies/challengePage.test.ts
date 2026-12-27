import { describe, expect, it } from 'vitest';
import { isChallengePage } from './challengePage';

const page = (head: string, body = '') => `<!doctype html><html><head>${head}</head>${body}</html>`;

describe('B998: страница проверки узнаётся по признакам страницы', () => {
  it.each([
    ['заголовок ожидания', page('<title>Just a moment...</title>')],
    ['блокировка Cloudflare', page('<title>Attention Required! | Cloudflare</title>')],
    ['скрипт проверки', page('<script>window._cf_chl_opt={}</script>')],
    ['страница ошибки Cloudflare', page('', '<div id="cf-error-details">Error 1016</div>')],
    ['отказ без капчи', page('<title>Access denied</title>')],
  ])('%s', (_name, html) => {
    expect(isChallengePage(html)).toBe(true);
  });

  it.each([
    [
      'обычная страница со скриптом Cloudflare и этим словом',
      page(
        '<title>Careers</title><script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script>',
        '<p>We use Cloudflare. Just a moment to apply.</p>',
      ),
    ],
    ['форма отклика с Turnstile', page('<title>Apply</title>', '<div class="cf-turnstile"></div>')],
    [
      'лента RSS с похожим названием',
      '<?xml version="1.0"?><rss><title>Access Denied</title></rss>',
    ],
    ['ответ JSON', '{"title":"Just a moment engineer, cf_chl_opt"}'],
  ])('%s — не проверка', (_name, body) => {
    expect(isChallengePage(body)).toBe(false);
  });
});
