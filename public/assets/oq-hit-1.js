/*
 * B906: сигнал об открытии публичной страницы, без согласия и без cookie. Ничего не читает и не пишет на
 * устройстве (ни cookie, ни localStorage), идентификатора и отпечатка нет. Отправляет раздел из короткого
 * списка, признак «пришёл извне» и, если пришёл извне, только имя хоста перехода (без пути и параметров) и
 * метку utm_source. Не отправляет: при Global Privacy Control и «Не отслеживать», в автоматизированном
 * браузере, в приложении для компьютера, вне openqareer.com, в кабинете и на страницах входа.
 */
(function () {
  'use strict';
  try {
    var nav = navigator;
    if (nav.globalPrivacyControl === true || nav.doNotTrack === '1' || window.doNotTrack === '1') return;
    if (nav.webdriver || '__TAURI_INTERNALS__' in window || !nav.sendBeacon) return;
    var host = location.hostname;
    var own = /(?:^|\.)openqareer\.com$/;
    if (!own.test(host)) return;
    var path = location.pathname.replace(/^\/(?:en|de)(?=\/|$)/, '').replace(/\/$/, '') || '/';
    var section = null;
    if (path === '/') section = 'home';
    else if (path === '/blog' || path.indexOf('/blog/') === 0) section = 'blog';
    else if (path === '/guides' || path.indexOf('/guides/') === 0) section = 'guides';
    else if (path.indexOf('/tools/') === 0) section = 'tools';
    else if (path === '/salaries' || path.indexOf('/salaries/') === 0) section = 'salaries';
    else if (path.indexOf('/vacancies/job/') === 0) section = 'vacancy_card';
    else if (path === '/vacancies' || path.indexOf('/vacancies/') === 0) section = 'vacancies_list';
    else if (path === '/faq' || path === '/support' || path === '/tariffs') section = 'faq_support';
    else if (path.indexOf('/legal/') === 0) section = 'legal';
    else if (path === '/reports' || path.indexOf('/reports/') === 0 || path === '/about' || path.indexOf('/authors/') === 0) section = 'other';
    if (!section) return;
    var body = { s: section, e: true };
    if (document.referrer) {
      var referrerHost = new URL(document.referrer).hostname;
      if (own.test(referrerHost)) body.e = false;
      else body.r = referrerHost;
    }
    if (body.e) {
      var utm = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase().slice(0, 32);
      if (utm) body.u = utm;
    }
    nav.sendBeacon('/api/v1/public/hit', new Blob([JSON.stringify(body)], { type: 'application/json' }));
  } catch (_error) {
    // Счёт не должен мешать странице.
  }
})();
