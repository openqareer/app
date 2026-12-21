/* B889: the vacancy table of a catalog list. «Показать ещё» is a plain link to the next page;
 * here its rows are appended in place (a loading state while they come, an error state with
 * «Повторить» when they do not). «Узнать совпадение» opens a sign-in window over the page; without
 * this script both are ordinary links, so the list works for a crawler and a reader without scripts.
 * Every text comes from data-t-* attributes the server wrote on [data-jobs]. */
(function () {
  var box = document.querySelector('[data-jobs],[data-dlg]');
  if (!box) return;
  var jobs = box.hasAttribute('data-jobs');
  var text = function (name) {
    return box.getAttribute('data-t-' + name) || '';
  };

  /* ---- more rows ---- */
  var table = jobs ? box.querySelector('tbody') : null;
  var more = document.querySelector('.more');
  var errorBox = null;
  function skeletonRow() {
    var tr = document.createElement('tr');
    tr.className = 'skr';
    tr.setAttribute('aria-hidden', 'true');
    [82, 70, 70, 80, 76].forEach(function (width, index) {
      var td = document.createElement('td');
      td.className = 'c' + (index + 1);
      var bar = document.createElement('div');
      bar.className = 'sk';
      bar.style.width = width + '%';
      td.appendChild(bar);
      tr.appendChild(td);
    });
    var last = document.createElement('td');
    last.className = 'c6';
    var button = document.createElement('div');
    button.className = 'sk bt';
    last.appendChild(button);
    tr.appendChild(last);
    return tr;
  }
  function clearState() {
    [].forEach.call(table.querySelectorAll('.skr'), function (row) {
      row.remove();
    });
    if (errorBox) {
      errorBox.remove();
      errorBox = null;
    }
  }
  function showError(href) {
    clearState();
    if (more) more.hidden = true;
    errorBox = document.createElement('div');
    errorBox.className = 'er';
    errorBox.setAttribute('role', 'alert');
    var message = document.createElement('div');
    var title = document.createElement('b');
    title.textContent = text('fail');
    var hint = document.createElement('p');
    hint.textContent = text('fail-hint');
    message.appendChild(title);
    message.appendChild(hint);
    var retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'ps-btn';
    retry.textContent = text('retry');
    retry.addEventListener('click', function () {
      load(href);
    });
    errorBox.appendChild(message);
    errorBox.appendChild(retry);
    box.parentNode.insertBefore(errorBox, box.nextSibling);
    retry.focus();
  }
  function load(href) {
    clearState();
    var link = more && more.querySelector('[data-more]');
    var wasLink = link;
    if (more) {
      more.hidden = false;
      more.innerHTML = '';
      var busy = document.createElement('button');
      busy.type = 'button';
      busy.className = 'ps-btn';
      busy.disabled = true;
      busy.textContent = text('loading');
      more.appendChild(busy);
    }
    for (var i = 0; i < 3; i += 1) table.appendChild(skeletonRow());
    fetch(href, { headers: { Accept: 'text/html' }, credentials: 'same-origin' })
      .then(function (response) {
        if (!response.ok) throw new Error('status ' + response.status);
        return response.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var rows = doc.querySelectorAll('[data-jobs] tbody tr');
        if (!rows.length) throw new Error('no rows');
        clearState();
        var firstNew = null;
        [].forEach.call(rows, function (row) {
          var node = document.importNode(row, true);
          table.appendChild(node);
          firstNew = firstNew || node;
        });
        var next = doc.querySelector('.more [data-more]');
        if (more) {
          more.innerHTML = '';
          if (next) {
            var again = document.createElement('a');
            again.className = 'ps-btn';
            again.rel = 'next';
            again.setAttribute('data-more', '');
            again.href = next.getAttribute('href');
            again.textContent = text('more');
            more.appendChild(again);
          } else {
            more.hidden = true;
          }
        }
        if (firstNew && firstNew.querySelector('a'))
          firstNew.querySelector('a').focus({ preventScroll: true });
      })
      .catch(function () {
        showError(href);
        if (wasLink && more) {
          more.innerHTML = '';
          more.appendChild(wasLink);
        }
      });
  }
  document.addEventListener('click', function (event) {
    var link = jobs && event.target.closest ? event.target.closest('[data-more]') : null;
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    load(link.getAttribute('href'));
  });

  /* ---- match window ---- */
  var backdrop = null;
  var opener = null;
  function make(tag, className, content) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }
  function closeWindow() {
    if (!backdrop) return;
    backdrop.remove();
    backdrop = null;
    document.documentElement.style.overflow = '';
    if (opener) opener.focus();
  }
  function openWindow(link) {
    var job = {};
    try {
      job = JSON.parse(link.closest('[data-job]').getAttribute('data-job') || '{}');
    } catch (_error) {
      job = {};
    }
    opener = link;
    backdrop = make('div', 'mt-back');
    var dialog = make('div', 'mt-dlg');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'mt-title');
    var side = make('div', 'mt-job');
    side.appendChild(make('b', '', job.t || ''));
    side.appendChild(make('div', 'm', job.m || ''));
    if (job.s) side.appendChild(make('div', 's', job.s));
    var big = make('div', 'mt-big', text('dlg-match'));
    var dashed = make('span');
    dashed.appendChild(make('i', '', '?'));
    dashed.appendChild(document.createTextNode('%'));
    big.appendChild(dashed);
    side.appendChild(big);
    var form = make('div', 'mt-form');
    var title = make('h2', '', text('dlg-title'));
    title.id = 'mt-title';
    form.appendChild(title);
    form.appendChild(make('p', 'sub', text('dlg-sub')));
    var path = link.getAttribute('href') || '/signup?from=catalog';
    var signup = make('a', 'mt-go', text('dlg-signup'));
    signup.href = path;
    signup.style.display = 'grid';
    signup.style.placeItems = 'center';
    form.appendChild(signup);
    var alt = make('div', 'mt-alt', text('dlg-have'));
    var login = make('a', 'lk', text('dlg-login'));
    login.href = '/login?from=catalog';
    alt.appendChild(login);
    form.appendChild(alt);
    var close = make('button', 'mt-x');
    close.type = 'button';
    close.setAttribute('aria-label', text('dlg-close'));
    close.textContent = '×';
    close.addEventListener('click', closeWindow);
    dialog.appendChild(close);
    dialog.appendChild(side);
    dialog.appendChild(form);
    backdrop.appendChild(dialog);
    backdrop.addEventListener('click', function (event) {
      if (event.target === backdrop) closeWindow();
    });
    document.body.appendChild(backdrop);
    document.documentElement.style.overflow = 'hidden';
    signup.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('[data-match]') : null;
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openWindow(link);
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeWindow();
  });
})();
