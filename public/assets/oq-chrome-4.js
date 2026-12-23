/* B569, B574, B888: the shared public header on server-rendered pages (catalog,
 * salaries, interview questions): the phone section menu and the lists beside
 * «Инструменты» and «Скачать». Without this file the words stay links to their
 * blocks. React pages own the same behaviour in PublicHeader; this file is
 * never loaded there. */
(function () {
  // Same list as PUBLIC_TOOLS in shared/publicSiteChrome.ts (a test keeps them equal).
  var TOOLS = [
    ['/vacancies', 'Каталог вакансий'],
    ['/tools/salary-calculator', 'Калькулятор зарплаты на руки'],
    ['/salaries', 'Зарплаты по профессиям'],
    ['/tools/resume', 'Конструктор резюме'],
    ['/tools/interview-questions', 'Вопросы на собеседовании'],
    ['/tools/relocation', 'В какую страну переехать'],
  ];
  // Same links as PUBLIC_DOWNLOADS in shared/publicSiteChrome.ts (a test keeps them equal).
  var DOWNLOADS = [
    { href: '/downloads/openqareer-windows.exe', label: 'Для Windows', icon: 'windows' },
    { href: '/downloads/openqareer-macos.dmg', label: 'Для Mac', icon: 'apple' },
  ];
  var ICONS = {
    windows:
      'M104,144v51.64a8,8,0,0,1-8,8,8.54,8.54,0,0,1-1.43-.13l-64-11.64A8,8,0,0,1,24,184V144a8,8,0,0,1,8-8H96A8,8,0,0,1,104,144Zm-2.87-89.78a8,8,0,0,0-6.56-1.73l-64,11.64A8,8,0,0,0,24,72v40a8,8,0,0,0,8,8H96a8,8,0,0,0,8-8V60.36A8,8,0,0,0,101.13,54.22ZM208,136H128a8,8,0,0,0-8,8v57.45a8,8,0,0,0,6.57,7.88l80,14.54A7.61,7.61,0,0,0,208,224a8,8,0,0,0,8-8V144A8,8,0,0,0,208,136Zm5.13-102.14a8,8,0,0,0-6.56-1.73l-80,14.55A8,8,0,0,0,120,54.55V112a8,8,0,0,0,8,8h80a8,8,0,0,0,8-8V40A8,8,0,0,0,213.13,33.86Z',
    apple:
      'M128.23,30A40,40,0,0,1,167,0h1a8,8,0,0,1,0,16h-1a24,24,0,0,0-23.24,18,8,8,0,1,1-15.5-4ZM223.3,169.59a8.07,8.07,0,0,0-2.8-3.4C203.53,154.53,200,134.64,200,120c0-17.67,13.47-33.06,21.5-40.67a8,8,0,0,0,0-11.62C208.82,55.74,187.82,48,168,48a72.23,72.23,0,0,0-40,12.13,71.56,71.56,0,0,0-90.71,9.09A74.63,74.63,0,0,0,16,123.4a127,127,0,0,0,40.14,89.73A39.8,39.8,0,0,0,83.59,224h87.68a39.84,39.84,0,0,0,29.12-12.57,125,125,0,0,0,17.82-24.6C225.23,174,224.33,172,223.3,169.59Z',
  };
  var IDS = {
    tools: { nav: 'ps-tooldrop-menu', menu: 'ps-menu-tools' },
    download: { nav: 'ps-download-menu', menu: 'ps-menu-download' },
  };
  function icon(name) {
    return (
      '<svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="' +
      ICONS[name] +
      '"/></svg>'
    );
  }
  // The server prints the section links once; the phone menu gets a copy.
  var nav = document.querySelector('.ps-nav');
  var menu = document.getElementById('ps-menu');
  if (nav && menu && !menu.querySelector('.ps-sl')) {
    menu.insertAdjacentHTML('afterbegin', nav.innerHTML);
  }
  document.querySelectorAll('.ps-sl').forEach(function (box) {
    if (box.querySelector('.ps-sl-caret')) return;
    var kind = box.firstChild.getAttribute('href') === '/#download' ? 'download' : 'tools';
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ps-sl-caret';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute(
      'aria-label',
      kind === 'download' ? 'Ссылки для скачивания' : 'Список инструментов',
    );
    trigger.setAttribute('data-ps-disclosure', '');
    box.appendChild(trigger);
    var panel = document.createElement('div');
    panel.className = 'ps-sl-list' + (kind === 'download' ? ' is-short' : '');
    panel.id = IDS[kind][box.closest('.ps-menu') ? 'menu' : 'nav'];
    panel.hidden = true;
    if (kind === 'tools') {
      TOOLS.forEach(function (tool) {
        var link = document.createElement('a');
        link.href = tool[0];
        link.textContent = tool[1];
        panel.appendChild(link);
      });
    } else {
      DOWNLOADS.forEach(function (item) {
        var link = document.createElement('a');
        link.href = item.href;
        link.innerHTML = icon(item.icon);
        link.appendChild(document.createTextNode(item.label));
        panel.appendChild(link);
      });
    }
    box.appendChild(panel);
    trigger.setAttribute('aria-controls', panel.id);
  });
  // Open lists are noted on <html>: when the app bundle replaces this markup,
  // the header it draws opens the same lists (PublicToolsMenu.openInShell).
  function note(id, open) {
    var root = document.documentElement;
    var ids = (root.getAttribute('data-ps-open') || '').split(' ').filter(function (item) {
      return item && item !== id;
    });
    if (open) ids.push(id);
    root.setAttribute('data-ps-open', ids.join(' '));
  }
  function setOpen(trigger, panel, open) {
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
    note(panel.id, open);
  }
  var pairs = [];
  document.querySelectorAll('[data-ps-menu],[data-ps-disclosure]').forEach(function (trigger) {
    var panel = document.getElementById(trigger.getAttribute('aria-controls'));
    if (!panel) return;
    var pair = {
      trigger: trigger,
      panel: panel,
      disclosure: trigger.hasAttribute('data-ps-disclosure'),
    };
    pairs.push(pair);
    // The arrow is a real button: Enter and Space click it.
    trigger.addEventListener('click', function (event) {
      event.preventDefault();
      setOpen(trigger, panel, trigger.getAttribute('aria-expanded') !== 'true');
    });
  });
  function isOpen(pair) {
    return pair.trigger.getAttribute('aria-expanded') === 'true';
  }
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    // The innermost open list closes first: a tools list before the phone menu.
    var open = pairs.filter(isOpen).sort(function (a, b) {
      return Number(b.disclosure) - Number(a.disclosure);
    })[0];
    if (!open) return;
    setOpen(open.trigger, open.panel, false);
    open.trigger.focus();
  });
  document.addEventListener('click', function (event) {
    pairs.forEach(function (pair) {
      if (!pair.disclosure || !isOpen(pair)) return;
      if (!pair.trigger.parentNode.contains(event.target)) setOpen(pair.trigger, pair.panel, false);
    });
  });
  // B925: on a home page of any language the logo scrolls to the top instead of
  // reloading the page; elsewhere it stays a plain link home. Same rule as brandHome.ts.
  function withoutSlash(path) {
    return path.replace(/\/+$/, '') || '/';
  }
  document.addEventListener('click', function (event) {
    var brand = event.target.closest && event.target.closest('a.ps-brand');
    if (!brand || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (withoutSlash(brand.pathname) !== withoutSlash(window.location.pathname)) return;
    event.preventDefault();
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
  });
  // A link to a block of this page leaves the phone menu open over the block.
  if (menu) {
    menu.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('a');
      var href = link && link.getAttribute('href');
      if (!href || href.indexOf('/#') !== 0) return;
      pairs.forEach(function (pair) {
        if (isOpen(pair)) setOpen(pair.trigger, pair.panel, false);
      });
    });
  }
})();
