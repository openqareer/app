/*
 * B535/B855: Яндекс Метрика 113691129 — после согласия посетителя. Баннер внизу:
 * «Принять» и мелкая ссылка «Другие варианты» с переключателями счётчиков
 * (решение владельца 20.10: баннер спокойный). До выбора счётчик не загружается.
 * Счётчик Google убран 15.12.2026 (ч. 5 ст. 18 152-ФЗ); прежнее поле ga в
 * сохранённом выборе игнорируется, его cookie стираются при загрузке.
 * Matomo включается отдельным полем mt в выборе (собственный сервер оператора)
 * stats.openqareer.com, IP сокращается при записи; выбор без mt Matomo не включает.
 * Отдельный файл, потому что CSP прода запрещает встроенные скрипты и стили:
 * вид баннера — классы .oq-consent в src/features/site/publicSite.css.
 * Работает только на публичных страницах openqareer.com (лендинг, /faq, /support,
 * /legal/*, /tools/country-fit, /salaries и страницы профессий). В кабинете (/app), в приложении для компьютера и в тестах на
 * localhost счётчиков и баннера нет. Проверка на localhost:
 * localStorage['oq-analytics-dev'] = '1'.
 * Ссылка «Настройки cookie» в подвале — любой элемент с data-oq-consent-open.
 * B874: на страницах под /en баннер и плашка кабинета говорят по-английски (язык — html lang);
 * путь без префикса /en считается так же, как русский, логика согласия та же.
 *
 * B864: шаги воронки в кабинете (регистрация, резюме, отклик, оплата) считаются
 * только по отдельному согласию на кабинет: ключ oq-consent-cabinet, версия 1.
 * Прежнее mt кабинет не включает. Выбор спрашивается на /signup и /login
 * (отдельная плашка: «Принять» и «Отказаться») и меняется в «Другие варианты»
 * на публичных страницах. На самой странице кабинета скрипт ничего не грузит;
 * названия шагов шлёт src/services/funnelAnalytics.ts. В окне .app (Tauri)
 * плашки и счётчика нет.
 */
(function () {
  var STORAGE_KEY = 'oq-consent-analytics';
  var MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
  var YM_ID = 113691129;
  var MATOMO_URL = 'https://stats.openqareer.com/';
  var MATOMO_SITE_ID = '1';
  var CABINET_KEY = 'oq-consent-cabinet';
  var CABINET_CONSENT_VERSION = 1;

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_error) {
      return null;
    }
  }
  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_error) {
      // Хранилище недоступно (приватный режим): выбор действует до перезагрузки.
    }
  }

  var host = location.hostname;
  var production = host === 'openqareer.com' || host === 'www.openqareer.com';
  if (!production && storageGet('oq-analytics-dev') !== '1') return;

  // B874: страницы на другом языке живут под /en и /de; страница сайта та же, что русская.
  var pageLanguage = document.documentElement.lang;
  var path = location.pathname.replace(/^\/(?:en|de|es|pt-br|fr)(?=\/|$)/, '').replace(/\/$/, '') || '/';
  var TEXT_DE = {
    label: 'Cookies und Statistik',
    use: 'Wir verwenden Cookies, damit die Website besser funktioniert.',
    useStats: 'Wir verwenden Cookies für Statistiken.',
    accept: 'Akzeptieren',
    decline: 'Ablehnen',
    more: 'Weitere Optionen',
    save: 'Speichern',
    policy: 'Datenschutzerklärung',
    policyHref: '/en/legal/privacy',
    what: 'Das können Sie aktivieren:',
    yandexHint: 'Besuche, Klicks, Sitzungsaufzeichnung',
    yandex: 'Yandex Metrica',
    matomoHint: 'Besuche und Herkunftsquellen',
    cabinet: 'Statistik im Konto',
  };
  var TEXT_ES = {
    label: 'Cookies y estadísticas',
    use: 'Usamos cookies para que el sitio funcione mejor.',
    useStats: 'Usamos cookies con fines estadísticos.',
    accept: 'Aceptar',
    decline: 'Rechazar',
    more: 'Más opciones',
    save: 'Guardar',
    policy: 'Política de privacidad',
    policyHref: '/en/legal/privacy',
    what: 'Qué puede activar:',
    yandexHint: 'visitas, clics y grabación de la sesión',
    yandex: 'Yandex Metrica',
    matomoHint: 'visitas y fuentes de tráfico',
    cabinet: 'Estadísticas en la cuenta',
  };
  var TEXT_PT = {
    label: 'Cookies e estatísticas',
    use: 'Usamos cookies para o site funcionar melhor.',
    useStats: 'Usamos cookies para estatísticas.',
    accept: 'Aceitar',
    decline: 'Recusar',
    more: 'Mais opções',
    save: 'Salvar',
    policy: 'Política de privacidade',
    policyHref: '/en/legal/privacy',
    what: 'O que você pode ativar:',
    yandexHint: 'visitas, cliques e gravação da sessão',
    yandex: 'Yandex Metrica',
    matomoHint: 'visitas e origens de tráfego',
    cabinet: 'Estatísticas na conta',
  };
  var TEXT_FR = {
    label: 'Cookies et statistiques',
    use: 'Nous utilisons des cookies pour améliorer le fonctionnement du site.',
    useStats: 'Nous utilisons des cookies à des fins statistiques.',
    accept: 'Accepter',
    decline: 'Refuser',
    more: 'Plus d’options',
    save: 'Enregistrer',
    policy: 'Politique de confidentialité',
    policyHref: '/en/legal/privacy',
    what: 'Ce que vous pouvez activer :',
    yandexHint: 'visites, clics et enregistrement de session',
    yandex: 'Yandex Metrica',
    matomoHint: 'visites et sources de trafic',
    cabinet: 'Statistiques dans le compte',
  };
  var LOCAL_TEXT = { de: TEXT_DE, es: TEXT_ES, 'pt-BR': TEXT_PT, fr: TEXT_FR };
  var TEXT = LOCAL_TEXT[pageLanguage]
    ? LOCAL_TEXT[pageLanguage]
    : pageLanguage === 'en'
    ? {
        label: 'Cookies and statistics',
        use: 'We use cookies to make the site work better.',
        useStats: 'We use cookies for statistics.',
        accept: 'Accept',
        decline: 'Decline',
        more: 'More options',
        save: 'Save',
        policy: 'Privacy policy',
        policyHref: '/en/legal/privacy',
        what: 'What you can turn on:',
        yandexHint: 'visits, clicks, session recording',
        yandex: 'Yandex Metrica',
        matomoHint: 'visits and referral sources',
        cabinet: 'Statistics in your account',
      }
    : {
        label: 'Cookie и статистика',
        use: 'Мы используем cookie, чтобы сайт работал лучше.',
        useStats: 'Мы используем cookie для статистики.',
        accept: 'Принять',
        decline: 'Отказаться',
        more: 'Другие варианты',
        save: 'Сохранить',
        policy: 'Политика конфиденциальности',
        policyHref: '/legal/privacy',
        what: 'Что можно включить:',
        yandexHint: 'посещения, клики, запись сессии',
        yandex: 'Яндекс Метрика',
        matomoHint: 'посещения и источники переходов',
        cabinet: 'Статистика в кабинете',
      };
  var publicTool =
    path === '/tools/country-fit' ||
    path === '/tools/salary-calculator' ||
    path === '/tools/relocation' ||
    path === '/tools/resume' ||
    path === '/tools/interview-questions' ||
    /^\/tools\/interview-questions\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ||
    path === '/salaries' ||
    /^\/salaries\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path);
  var publicPage =
    path === '/' ||
    path === '/faq' ||
    path === '/support' ||
    path === '/tariffs' ||
    path.indexOf('/legal/') === 0 ||
    path === '/blog' ||
    /^\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ||
    path === '/guides' ||
    /^\/guides\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ||
    path === '/reports' ||
    /^\/reports\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ||
    path === '/vacancies' ||
    path.indexOf('/vacancies/') === 0 ||
    publicTool;
  var desktopApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  var cabinetOnly = !publicPage;
  if (cabinetOnly && desktopApp) return;
  var toolReferrer = '';
  if (publicTool && document.referrer) {
    try {
      toolReferrer = new URL(document.referrer).origin;
    } catch (_error) {
      toolReferrer = '';
    }
  }

  // Выбор: { ym: boolean } или null, если посетитель ещё не выбирал.
  // GDPR: для посетителей из ЕС/ЕЭЗ, Великобритании и Швейцарии отказ стоит рядом
  // с «Принять» и выглядит так же, переключатели выключены (EDPB 03/2022,
  // Planet49). Регион — по часовому поясу браузера, без запроса к серверу.
  var GDPR_ZONES =
    'Amsterdam Andorra Athens Berlin Bratislava Brussels Bucharest Budapest Busingen ' +
    'Copenhagen Dublin Gibraltar Guernsey Helsinki Isle_of_Man Jersey Lisbon Ljubljana ' +
    'London Luxembourg Madrid Malta Mariehamn Monaco Nicosia Oslo Paris Prague Riga Rome ' +
    'San_Marino Sofia Stockholm Tallinn Vaduz Vatican Vienna Vilnius Warsaw Zagreb Zurich ' +
    'Canary Madeira Azores Reykjavik Faroe Famagusta Ceuta';
  function gdprVisitor() {
    try {
      var zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      var city = zone.split('/').pop();
      return (
        /^(Europe|Atlantic|Asia|Africa)\//.test(zone) && GDPR_ZONES.split(' ').indexOf(city) !== -1
      );
    } catch (_error) {
      return false;
    }
  }
  var strict = gdprVisitor();
  var DEFAULT_CHOICE = { ym: !strict, mt: !strict };

  function readChoice() {
    var raw = storageGet(STORAGE_KEY);
    if (!raw) return null;
    try {
      var saved = JSON.parse(raw);
      var fresh = Date.now() - Date.parse(saved.at) < MAX_AGE_MS;
      if (fresh && typeof saved.ym === 'boolean') {
        // Выбор без поля mt сделан до появления Matomo: согласие на Matomo не
        // давалось (mt false), а согласившемуся на Метрику баннер показывается
        // ещё раз (renew). Прежний отказ остаётся отказом.
        var hasMt = typeof saved.mt === 'boolean';
        return { ym: saved.ym, mt: hasMt ? saved.mt : false, renew: !hasMt && saved.ym };
      }
    } catch (_error) {
      return null;
    }
    return null;
  }
  function saveChoice(choice) {
    storageSet(
      STORAGE_KEY,
      JSON.stringify({ ym: choice.ym, mt: choice.mt, at: new Date().toISOString() }),
    );
  }

  function load(src) {
    var script = document.createElement('script');
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  }

  // Согласие на шаги воронки в кабинете: отдельное, версия 1, без связи с mt.
  function readCabinet() {
    var raw = storageGet(CABINET_KEY);
    if (!raw) return null;
    try {
      var saved = JSON.parse(raw);
      var fresh = Date.now() - Date.parse(saved.at) < MAX_AGE_MS;
      if (fresh && saved.v === CABINET_CONSENT_VERSION && typeof saved.mc === 'boolean') {
        return saved.mc;
      }
    } catch (_error) {
      return null;
    }
    return null;
  }
  function saveCabinet(mc) {
    storageSet(
      CABINET_KEY,
      JSON.stringify({ v: CABINET_CONSENT_VERSION, mc: mc, at: new Date().toISOString() }),
    );
  }

  var started = { ym: false, mt: false };
  function startYandex() {
    if (started.ym) return;
    started.ym = true;
    // Яндекс Метрика: очередь вызовов до загрузки tag.js, как в официальном коде.
    window.ym =
      window.ym ||
      function () {
        (window.ym.a = window.ym.a || []).push(arguments);
      };
    window.ym.l = 1 * new Date();
    window.ym(YM_ID, 'init', {
      ssr: true,
      webvisor: !publicTool,
      clickmap: !publicTool,
      ecommerce: 'dataLayer',
      referrer: publicTool ? toolReferrer : document.referrer,
      url: publicTool ? location.origin + path : location.href,
      accurateTrackBounce: true,
      trackLinks: true,
    });
    load('https://mc.yandex.ru/metrika/tag.js?id=' + YM_ID);
  }
  function startMatomo() {
    if (started.mt) return;
    started.mt = true;
    var paq = (window._paq = window._paq || []);
    if (publicTool) {
      paq.push(['setCustomUrl', location.origin + path]);
      paq.push(['setReferrerUrl', toolReferrer]);
      paq.push(['setDocumentTitle', 'Public career tool']);
    }
    paq.push(['setTrackerUrl', MATOMO_URL + 'matomo.php']);
    paq.push(['setSiteId', MATOMO_SITE_ID]);
    paq.push(['enableLinkTracking']);
    paq.push(['trackPageView']);
    load(MATOMO_URL + 'matomo.js');
  }
  function start(choice) {
    if (choice.ym) startYandex();
    if (choice.mt === true) startMatomo();
  }

  // При сохранённом согласии счётчики ждут первого действия или 12 секунд:
  // ни первая отрисовка, ни отклик страницы их не ждут.
  function startDeferred(choice) {
    var events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    function once() {
      events.forEach(function (name) {
        window.removeEventListener(name, once, { passive: true });
      });
      start(choice);
    }
    events.forEach(function (name) {
      window.addEventListener(name, once, { passive: true });
    });
    setTimeout(once, 12000);
  }

  // Отзыв согласия: стираем cookie счётчиков на домене и перезагружаем страницу,
  // чтобы уже загруженные скрипты перестали работать.
  function clearCookies(pattern) {
    var domains = ['', '; domain=' + host, '; domain=.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (pair) {
      var name = pair.split('=')[0].trim();
      if (!pattern.test(name)) return;
      domains.forEach(function (domain) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + domain;
      });
    });
  }

  function clearYandexCookies() {
    clearCookies(/^(_ym|yandexuid|yabs-sid)/);
  }
  function clearMatomoCookies() {
    clearCookies(/^(_pk_|mtm_)/);
  }
  // Cookie прежнего счётчика Google, поставленные до 15.12.2026.
  clearCookies(/^(_ga|_gid|_gat)/);

  var banner = null;
  var bannerKind = '';
  var reservedPadding = null;
  // Плашка кабинета закреплена внизу: даём странице запас снизу, чтобы кнопки и поля
  // можно было прокрутить выше плашки.
  function reserveBannerSpace() {
    if (!banner || !document.body) return;
    if (reservedPadding === null) reservedPadding = document.body.style.paddingBottom;
    document.body.style.paddingBottom = banner.offsetHeight + 24 + 'px';
  }
  function releaseBannerSpace() {
    if (reservedPadding === null || !document.body) return;
    document.body.style.paddingBottom = reservedPadding;
    reservedPadding = null;
  }
  // Пока человек печатает (на телефоне открыта клавиатура), плашка прячется и не закрывает поля.
  function onFieldFocus(event) {
    var t = event.target;
    if (!banner || bannerKind !== 'cabinet' || !t || !t.matches) return;
    if (t.matches('input, textarea, select')) banner.style.display = 'none';
  }
  function onFieldBlur() {
    setTimeout(function () {
      if (!banner || bannerKind !== 'cabinet') return;
      var a = document.activeElement;
      var typing = a && a.matches && a.matches('input, textarea, select');
      banner.style.display = typing ? 'none' : '';
    }, 0);
  }
  document.addEventListener('focusin', onFieldFocus);
  document.addEventListener('focusout', onFieldBlur);
  function closeBanner() {
    releaseBannerSpace();
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
    bannerKind = '';
  }
  var answeredPublicHere = false;
  function decide(choice, mc) {
    answeredPublicHere = true;
    if (typeof mc === 'boolean') saveCabinet(mc);
    var revokedYm = started.ym && !choice.ym;
    var revokedMt = started.mt && !choice.mt;
    saveChoice(choice);
    closeBanner();
    if (revokedYm || revokedMt) {
      // Стираем cookie только отозванного счётчика, чтобы остановить его скрипт.
      if (revokedYm) clearYandexCookies();
      if (revokedMt) clearMatomoCookies();
      location.reload();
      return;
    }
    start(choice);
  }

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function toggle(label, hint, checked) {
    var row = element('label', 'oq-consent-option');
    var input = element('input');
    input.type = 'checkbox';
    input.checked = checked;
    var copy = element('span', 'oq-consent-option-copy');
    copy.appendChild(element('b', '', label));
    if (hint) copy.appendChild(element('span', '', hint));
    row.appendChild(input);
    row.appendChild(copy);
    return { row: row, input: input };
  }

  // «Другие варианты»: отдельные переключатели счётчиков.
  function showOptions(current) {
    var body = banner.querySelector('.oq-consent-body');
    body.textContent = '';
    body.appendChild(element('p', 'oq-consent-text', TEXT.what));
    var yandex = toggle(TEXT.yandex, TEXT.yandexHint, current.ym);
    var matomo = toggle('Matomo', TEXT.matomoHint, current.mt);
    // Строка про кабинет появляется только у того, кто на /signup или /login уже выбрал:
    // здесь выбор можно отозвать или изменить. Остальным окно остаётся прежним.
    var cabinetChoice = readCabinet();
    var cabinet = null;
    body.appendChild(yandex.row);
    body.appendChild(matomo.row);
    if (cabinetChoice !== null) {
      cabinet = toggle(TEXT.cabinet, '', cabinetChoice);
      body.appendChild(cabinet.row);
    }
    var actions = element('div', 'oq-consent-actions');
    var save = element('button', 'oq-consent-accept', TEXT.save);
    save.type = 'button';
    save.addEventListener('click', function () {
      decide(
        { ym: yandex.input.checked, mt: matomo.input.checked },
        cabinet ? cabinet.input.checked : undefined,
      );
    });
    var policy = element('a', 'oq-consent-more', TEXT.policy);
    policy.href = TEXT.policyHref;
    actions.appendChild(save);
    actions.appendChild(policy);
    body.appendChild(actions);
    yandex.input.focus();
  }

  function showBanner(current) {
    if (banner) return;
    bannerKind = 'public';
    banner = element('section', 'oq-consent');
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', TEXT.label);
    var body = element('div', 'oq-consent-body');
    body.appendChild(
      element('p', 'oq-consent-text', TEXT.use),
    );
    var actions = element('div', 'oq-consent-actions');
    var accept = element('button', 'oq-consent-accept', TEXT.accept);
    accept.type = 'button';
    accept.addEventListener('click', function () {
      decide({ ym: true, mt: true });
    });
    var more = element('button', 'oq-consent-more', TEXT.more);
    more.type = 'button';
    more.addEventListener('click', function () {
      showOptions(current || DEFAULT_CHOICE);
    });
    actions.appendChild(accept);
    if (strict) {
      var refuse = element('button', 'oq-consent-refuse', TEXT.decline);
      refuse.type = 'button';
      refuse.addEventListener('click', function () {
        decide({ ym: false, mt: false });
      });
      actions.appendChild(refuse);
    }
    actions.appendChild(more);
    body.appendChild(actions);
    banner.appendChild(body);
    document.body.appendChild(banner);
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    var opener = target && target.closest ? target.closest('[data-oq-consent-open]') : null;
    if (!opener) return;
    event.preventDefault();
    var current = readChoice() || DEFAULT_CHOICE;
    showBanner(current);
    showOptions(current);
  });

  // Плашка на /signup и /login: вопрос только про шаги воронки в кабинете.
  function showCabinetBanner() {
    if (banner) return;
    bannerKind = 'cabinet';
    banner = element('section', 'oq-consent oq-consent--cabinet');
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', TEXT.label);
    var body = element('div', 'oq-consent-body');
    body.appendChild(
      element(
        'p',
        'oq-consent-text',
        TEXT.useStats,
      ),
    );
    var actions = element('div', 'oq-consent-actions');
    var accept = element('button', 'oq-consent-accept', TEXT.accept);
    accept.type = 'button';
    accept.addEventListener('click', function () {
      saveCabinet(true);
      closeBanner();
    });
    var refuse = element('button', 'oq-consent-refuse', TEXT.decline);
    refuse.type = 'button';
    refuse.addEventListener('click', function () {
      saveCabinet(false);
      closeBanner();
    });
    var policy = element('a', 'oq-consent-more', TEXT.policy);
    policy.href = TEXT.policyHref;
    actions.appendChild(accept);
    actions.appendChild(refuse);
    actions.appendChild(policy);
    body.appendChild(actions);
    banner.appendChild(body);
    document.body.appendChild(banner);
    reserveBannerSpace();
    if (typeof ResizeObserver === 'function') new ResizeObserver(reserveBannerSpace).observe(banner);
    else window.addEventListener('resize', reserveBannerSpace);
  }
  // Вход в кабинет по ссылке внутри сайта (без перезагрузки): плашка следит за адресом.
  function syncCabinetBanner() {
    if (!document.body || desktopApp) return;
    var now = location.pathname.replace(/^\/(?:en|de|es|pt-br|fr)(?=\/|$)/, '').replace(/\/$/, '') || '/';
    var onEntry = now === '/signup' || now === '/login';
    if (onEntry && readCabinet() === null) {
      // Кто только что ответил на общей плашке, вторую сразу не видит: спросим при следующей загрузке.
      if (answeredPublicHere) return;
      if (banner && bannerKind !== 'cabinet') closeBanner();
      showCabinetBanner();
    } else if (!onEntry && bannerKind === 'cabinet') {
      closeBanner();
    }
  }
  ['pushState', 'replaceState'].forEach(function (method) {
    var original = window.history[method];
    window.history[method] = function () {
      var result = original.apply(this, arguments);
      setTimeout(syncCabinetBanner, 0);
      return result;
    };
  });
  window.addEventListener('popstate', function () {
    setTimeout(syncCabinetBanner, 0);
  });
  if (cabinetOnly) {
    if (document.body) syncCabinetBanner();
    else document.addEventListener('DOMContentLoaded', syncCabinetBanner);
    return;
  }

  var choice = readChoice();
  function showOnReady(current) {
    if (document.body) {
      showBanner(current);
    } else {
      document.addEventListener('DOMContentLoaded', function () {
        showBanner(current);
      });
    }
  }
  if (choice) {
    startDeferred(choice);
    if (choice.renew) showOnReady(choice);
  } else if (document.body) {
    showBanner(null);
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      showBanner(null);
    });
  }
})();
