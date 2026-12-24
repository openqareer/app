/* B569: catalog search box. Suggestions come from /vacancies/search-index.json
 * (real cities and roles with counts). City: from the first letter, Moscow and
 * Saint Petersburg first; role: from the third letter, with the vacancy count.
 * Arrows, Enter and Escape work; markup follows the ARIA combobox pattern. */
(function () {
  var form = document.querySelector('[data-cat-search]');
  if (!form) return;
  var TOP = ['moscow', 'saint-petersburg'];
  var data = null;
  var loading = null;
  var EMPTY = { cities: [], roles: [] };
  /* A failed load is tried again next time; the form works without suggestions. */
  function load() {
    if (data) return Promise.resolve(data);
    if (!loading) {
      loading = fetch('/vacancies/search-index.json')
        .then(function (r) {
          return r.json();
        })
        .then(function (d) {
          data = d;
          return d;
        })
        .catch(function () {
          loading = null;
          return EMPTY;
        });
    }
    return loading;
  }
  /* «Developpeur» finds «Développeur», «приемщик» finds «приёмщик»; «й» stays. */
  function fold(text) {
    return text
      .toLowerCase()
      .replace(/ё/g, 'е')
      .normalize('NFD')
      .replace(/([a-z])[\u0300-\u036f]+/g, '$1')
      .normalize('NFC');
  }
  function field(name) {
    var input = form.querySelector('[data-cat-' + name + ']');
    return {
      input: input,
      list: document.getElementById(input.getAttribute('aria-controls')),
      slug: input.getAttribute('data-slug') || '',
    };
  }
  /* The label is Russian («Лондон», «SMM-менеджер»); the slug keeps the Latin spelling findable. */
  function names(entry) {
    return [entry[1].toLowerCase(), entry[0].replace(/-/g, ' ')];
  }
  function build(kind, q, index) {
    var all = kind === 'city' ? index.cities : index.roles;
    var low = fold(q);
    if (kind === 'city') {
      var hit = all.filter(function (c) {
        return (
          !low ||
          names(c).some(function (name) {
            return fold(name).indexOf(low) === 0;
          })
        );
      });
      var top = TOP.map(function (s) {
        return hit.filter(function (c) {
          return c[0] === s;
        })[0];
      }).filter(Boolean);
      var rest = hit
        .filter(function (c) {
          return TOP.indexOf(c[0]) < 0;
        })
        .slice(0, 40);
      if (!top.length && !rest.length) {
        return all.length ? [{ hint: 'Такого города нет в каталоге' }] : null;
      }
      return top.concat(top.length && rest.length ? ['sep'] : [], rest);
    }
    if (low.length < 3) return null;
    var holds = function (name) {
      return fold(name).indexOf(low) >= 0;
    };
    var m = all.filter(function (r) {
      return names(r).some(holds);
    });
    m.sort(function (a, b) {
      return (
        (fold(a[1]).indexOf(low) === 0 ? 0 : 1) - (fold(b[1]).indexOf(low) === 0 ? 0 : 1) ||
        b[2] - a[2]
      );
    });
    return m.length ? m.slice(0, 8) : null;
  }
  function setup(kind) {
    var f = field(kind),
      input = f.input,
      list = f.list,
      active = -1,
      closing = 0;
    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    }
    function options() {
      return [].slice.call(list.querySelectorAll('[role=option]'));
    }
    function mark(i) {
      var o = options();
      o.forEach(function (x, k) {
        x.setAttribute('aria-selected', k === i ? 'true' : 'false');
      });
      active = i;
      if (o[i]) {
        input.setAttribute('aria-activedescendant', o[i].id);
        o[i].scrollIntoView({ block: 'nearest' });
      }
    }
    function render() {
      load().then(function (index) {
        /* The suggestions may arrive after the field was left: only its own list opens. */
        if (document.activeElement !== input) return;
        var items = build(kind, input.value.trim(), index);
        if (!items) {
          close();
          return;
        }
        list.textContent = '';
        items.forEach(function (it, k) {
          var li = document.createElement('li');
          if (it === 'sep') {
            li.className = 'sep';
            li.setAttribute('role', 'separator');
          } else if (it.hint) {
            li.className = 'hint';
            li.textContent = it.hint;
          } else {
            li.setAttribute('role', 'option');
            li.id = list.id + '-' + k;
            li.setAttribute('aria-selected', 'false');
            li.setAttribute('data-slug', it[0]);
            li.setAttribute('data-label', it[1]);
            li.appendChild(document.createTextNode(it[1]));
            var n = document.createElement('span');
            n.textContent = it[2].toLocaleString('ru-RU');
            li.appendChild(n);
          }
          list.appendChild(li);
        });
        list.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        active = -1;
      });
    }
    function pick(li) {
      input.value = li.getAttribute('data-label');
      input.setAttribute('data-slug', li.getAttribute('data-slug'));
      close();
    }
    input.addEventListener('input', function () {
      input.removeAttribute('aria-invalid');
      input.setAttribute('data-slug', '');
      render();
    });
    input.addEventListener('focus', function () {
      clearTimeout(closing);
      load();
      input.select();
    });
    input.addEventListener('keydown', function (e) {
      var o = options();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (list.hidden) render();
        else mark(Math.min(active + 1, o.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        mark(Math.max(active - 1, 0));
      } else if (e.key === 'Enter' && active >= 0 && !list.hidden) {
        e.preventDefault();
        pick(o[active]);
      } else if (e.key === 'Escape') {
        close();
      }
    });
    list.addEventListener('mousedown', function (e) {
      var li = e.target.closest ? e.target.closest('[role=option]') : null;
      if (li) {
        e.preventDefault();
        pick(li);
      }
    });
    input.addEventListener('blur', function () {
      closing = setTimeout(close, 120);
    });
    /* The value is not a choice of this list: back to the field with its suggestions. */
    f.ask = function () {
      clearTimeout(closing);
      input.focus();
      input.setAttribute('aria-invalid', 'true');
      render();
    };
    return f;
  }
  /* B889: «Зарплата от» и «Формат работы». Телефон берёт поля из «Фильтров», остальные — из строки. */
  var phone = function () {
    return window.matchMedia && window.matchMedia('(max-width:760px)').matches;
  };
  var fmtButton = form.querySelector('.fm');
  var fmtList = document.getElementById('cat-fmt-l');
  var filterButton = form.querySelector('.flt');
  var filterPanel = form.querySelector('.fp');
  function chosenFormat() {
    if (phone()) {
      var on = form.querySelector('.fp input[type=radio]:checked');
      return on ? on.value : '';
    }
    var sel = fmtList && fmtList.querySelector('[aria-selected=true]');
    return sel ? sel.getAttribute('data-value') || '' : '';
  }
  function filters() {
    var field = form.querySelector(phone() ? '#cat-pay-m' : '#cat-pay');
    var digits = field ? field.value.replace(/\D/g, '').replace(/^0+/, '') : '';
    var parts = [];
    if (digits && Number(digits) <= 10000000) parts.push('salary=' + digits);
    var format = chosenFormat();
    if (format) parts.push('format=' + encodeURIComponent(format));
    return parts.join('&');
  }
  function groupDigits(input) {
    var digits = input.value.replace(/\D/g, '').slice(0, 8);
    input.value = digits ? Number(digits).toLocaleString('ru-RU') : '';
  }
  [].forEach.call(form.querySelectorAll('[data-cat-pay]'), function (input) {
    input.addEventListener('input', function () {
      groupDigits(input);
      summary();
    });
  });
  function setFormatList(open) {
    if (!fmtButton || !fmtList) return;
    fmtButton.setAttribute('aria-expanded', String(open));
    fmtList.hidden = !open;
  }
  if (fmtButton && fmtList) {
    fmtButton.addEventListener('click', function () {
      setFormatList(fmtList.hidden);
    });
    fmtList.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('li') : null;
      if (!li) return;
      [].forEach.call(fmtList.querySelectorAll('li'), function (x) {
        x.setAttribute('aria-selected', String(x === li));
      });
      fmtButton.querySelector('span').textContent = li.textContent.trim();
      setFormatList(false);
      fmtButton.focus();
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.fl')) setFormatList(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !fmtList.hidden) {
        setFormatList(false);
        fmtButton.focus();
      }
    });
  }
  function summary() {
    if (!filterButton) return;
    var pay = form.querySelector('#cat-pay-m');
    var digits = pay ? pay.value.replace(/\D/g, '') : '';
    var on = form.querySelector('.fp input[type=radio]:checked');
    var parts = [];
    if (digits) parts.push('от ' + Number(digits).toLocaleString('ru-RU') + '\u00a0₽');
    if (on && on.value) parts.push(on.parentNode.textContent.trim().toLowerCase());
    filterButton.querySelector('.v').textContent = parts.join(', ');
  }
  if (filterButton && filterPanel) {
    filterButton.addEventListener('click', function () {
      var open = filterPanel.hidden;
      filterPanel.hidden = !open;
      filterButton.setAttribute('aria-expanded', String(open));
    });
    filterPanel.addEventListener('change', summary);
  }
  var role = setup('role');
  var city = setup('city');
  function go(path, title) {
    var query = [filters(), title ? 'title=' + encodeURIComponent(title) : '']
      .filter(Boolean)
      .join('&');
    window.location.assign(query ? path + '?' + query : path);
  }
  /* A slow network is waited for; only a dead one is given up on. */
  function answer(url) {
    return new Promise(function (done, fail) {
      var timer = setTimeout(fail, 15000);
      fetch(url)
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.json();
        })
        .then(done, fail)
        .then(function () {
          clearTimeout(timer);
        });
    });
  }
  function pair(kind, f) {
    var slug = f.input.getAttribute('data-slug') || '';
    return (
      kind +
      '=' +
      encodeURIComponent(f.input.value.trim()) +
      '&' +
      kind +
      'Slug=' +
      encodeURIComponent(slug)
    );
  }
  /* The server decides where «Find» leads, so the outcome does not depend on how fast the
   * suggestion list downloads. A press with another text replaces the running one. */
  var turn = 0;
  var button = form.querySelector('[type=submit]');
  var pending = '';
  function busy(query) {
    pending = query;
    if (query) button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');
  }
  /* A page brought back by «Back» is not waiting for anything. */
  if (window.addEventListener) {
    window.addEventListener('pageshow', function () {
      busy('');
    });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var typed = role.input.value.trim();
    var query = pair('role', role) + '&' + pair('city', city);
    /* The page already searches titles for this text: search it again. */
    if (typed && typed === role.input.getAttribute('data-title')) query += '&keep=1';
    if (query === pending) return;
    var mine = ++turn;
    busy(query);
    answer('/vacancies/resolve.json?' + query).then(
      function (to) {
        if (mine !== turn) return;
        if (to.ask) {
          busy('');
          return city.ask();
        }
        var place = to.place ? '/' + to.place : '';
        go('/vacancies' + place + (to.role ? '/' + to.role : ''), to.title);
      },
      function () {
        if (mine !== turn) return;
        busy('');
        /* No answer: search the titles, in the city if it was picked from the list. A city
         * that was typed but not picked is asked again, not dropped. */
        var picked = city.input.getAttribute('data-slug');
        if (!picked && city.input.value.trim()) return city.ask();
        go('/vacancies' + (picked ? '/' + picked : ''), typed);
      },
    );
  });
})();

/* B569: long blocks fold to their first rows. data-fold="N" shows N rows (the
 * header marked .lv-keep stays); data-fold-m folds on phones only. Without this
 * script every row is in the page, so crawlers and readers without scripts see
 * the whole list. */
(function () {
  var phone = window.matchMedia && window.matchMedia('(max-width:760px)').matches;
  [].forEach.call(document.querySelectorAll('[data-fold],[data-fold-m]'), function (box) {
    var both = box.hasAttribute('data-fold') && box.hasAttribute('data-fold-m');
    var onlyPhone = !both && box.hasAttribute('data-fold-m');
    var attr = both
      ? phone
        ? 'data-fold-m'
        : 'data-fold'
      : onlyPhone
        ? 'data-fold-m'
        : 'data-fold';
    var n = +box.getAttribute(attr);
    var items = [].slice.call(box.children).filter(function (c) {
      return !c.classList.contains('lv-keep');
    });
    if (items.length <= n) return;
    var cls = onlyPhone ? 'fx-m fx' : 'fx';
    items.slice(n).forEach(function (c) {
      c.className += ' ' + cls;
    });
    var label = box.getAttribute('data-fold-label') || 'Показать все: ' + items.length;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ps-btn lv-fold-more' + (onlyPhone ? ' m-only' : '');
    b.textContent = label;
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      items.slice(n).forEach(function (c) {
        c.classList.toggle('fx', !open);
      });
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? 'Свернуть' : label;
    });
    var anchor = box.closest('.lv-card') || box;
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
  });
})();
