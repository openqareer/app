/* B889: the vacancy table of a catalog list. «Показать ещё» is a plain link to the next page;
 * here its rows are appended in place (a loading state while they come, an error state with
 * «Повторить» when they do not). «Узнать совпадение» opens a sign-in window over the page; without
 * this script both are ordinary links, so the list works for a crawler and a reader without scripts.
 * Every text comes from data-t-* attributes the server wrote on [data-jobs]. */
(function () {
  var box = document.querySelector('[data-jobs]');
  var jobs = Boolean(box);
  var text = function (name) {
    return box ? box.getAttribute('data-t-' + name) || '' : '';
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
  /* B928: under a filter a chunk may hold no match; it is skipped, up to this many in a row. */
  var MAX_EMPTY_CHUNKS = 5;
  function showMore(next) {
    if (!more) return;
    more.innerHTML = '';
    more.hidden = !next;
    if (!next) return;
    var again = document.createElement('a');
    again.className = 'ps-btn';
    again.rel = 'next';
    again.setAttribute('data-more', '');
    again.href = next;
    again.textContent = text('more');
    more.appendChild(again);
  }
  function load(href, skipped, quiet) {
    var empties = skipped || 0;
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
        if (!doc.querySelector('[data-jobs]')) throw new Error('no list');
        var rows = doc.querySelectorAll('[data-jobs] tbody tr');
        var link = doc.querySelector('.more [data-more]');
        var next = link && link.getAttribute('href');
        if (!rows.length && next && empties + 1 < MAX_EMPTY_CHUNKS) {
          load(next, empties + 1, quiet);
          return;
        }
        clearState();
        var firstNew = null;
        [].forEach.call(rows, function (row) {
          var node = document.importNode(row, true);
          table.appendChild(node);
          firstNew = firstNew || node;
        });
        showMore(next);
        if (!quiet && firstNew && firstNew.querySelector('a'))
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
  /* B928: a filtered first page may open with no rows yet: the search goes on by itself. */
  var opening = more && more.querySelector('[data-more]');
  if (opening && table && !table.querySelector('tr')) load(opening.getAttribute('href'), 0, true);

  /* ---- match window ----
   * The window is the landing's sign-in window. Its code is fetched only now, by the name the
   * server reads from the build manifest; whatever fails, the link goes to sign-up as it would
   * without this script. */
  var pending = null;
  function toLink(link) {
    window.location.assign(link.getAttribute('href'));
  }
  function jobOf(link) {
    try {
      return JSON.parse(link.closest('[data-job]').getAttribute('data-job') || '{}');
    } catch (_error) {
      return {};
    }
  }
  function openWindow(link) {
    var job = jobOf(link);
    if (document.documentElement.hasAttribute('data-oq-signed-in') && job.h) {
      window.location.assign(job.h);
      return;
    }
    link.setAttribute('aria-busy', 'true');
    pending =
      pending ||
      fetch('/vacancies/match-bundle.json', { credentials: 'same-origin' })
        .then(function (response) {
          if (!response.ok) throw new Error('no bundle');
          return response.json();
        })
        .then(function (bundle) {
          (bundle.css || []).forEach(function (href) {
            var tag = document.createElement('link');
            tag.rel = 'stylesheet';
            tag.href = href;
            document.head.appendChild(tag);
          });
          return import(bundle.js);
        });
    pending
      .then(function (module) {
        link.removeAttribute('aria-busy');
        module.default(
          {
            title: job.t || '',
            meta: job.m || '',
            salary: job.s || '',
            href: job.h || '/vacancies',
          },
          link,
        );
      })
      .catch(function () {
        pending = null;
        toLink(link);
      });
  }
  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('[data-match]') : null;
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openWindow(link);
  });
})();
