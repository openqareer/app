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
  /* A silent server does not hold the search: after 2 s go on with the fallback. */
  function soon(promise, otherwise) {
    return new Promise(function (done) {
      var timer = setTimeout(done, 2000, otherwise);
      promise.then(
        function (value) {
          clearTimeout(timer);
          done(value);
        },
        function () {
          clearTimeout(timer);
          done(otherwise);
        },
      );
    });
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
  /* A list that moves elsewhere would silently drop the role: search the titles instead. */
  function opens(path) {
    var head = fetch(path, { method: 'HEAD' }).then(function (r) {
      return r.ok && !r.redirected;
    });
    return soon(head, true);
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    soon(load(), EMPTY).then(function (index) {
      function slugOf(f, all) {
        var typed = fold(f.input.value.trim());
        if (!typed) return '';
        if (f.input.getAttribute('data-slug')) return f.input.getAttribute('data-slug');
        var exact = all.filter(function (x) {
          return names(x).map(fold).indexOf(typed) >= 0;
        })[0];
        return exact ? exact[0] : '';
      }
      var p = slugOf(city, index.cities),
        r = slugOf(role, index.roles),
        typed = role.input.value.trim();
      if (city.input.value.trim() && !p && index.cities.length) return city.ask();
      var listOf = function (place) {
        return '/vacancies' + (place ? '/' + place : '');
      };
      /* The page already searches titles for this text: search it again, do not ask. */
      if (typed && typed === role.input.getAttribute('data-title')) return go(listOf(p), typed);
      if (typed && !r) {
        var low = fold(typed);
        var similar =
          low.length > 2 &&
          index.roles.some(function (x) {
            return names(x).some(function (name) {
              return fold(name).indexOf(low) >= 0;
            });
          });
        /* A second «Find» with the same text searches the titles: no dead end. */
        var asked = role.input.getAttribute('aria-invalid') === 'true';
        return similar && !asked ? role.ask() : go(listOf(p), typed);
      }
      if (!r) return go(listOf(p));
      var known = index.roles.filter(function (x) {
        return x[0] === r;
      })[0];
      var place = p || (known && known[3]) || '';
      if (!place) return go(listOf(''), typed);
      var path = listOf(place) + '/' + r;
      opens(path).then(function (found) {
        if (found) go(path);
        else go(listOf(p), typed);
      });
    });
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
