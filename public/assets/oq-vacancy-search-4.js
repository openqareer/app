/* B569, B918: catalog search box of the pages in other languages. Suggestions come from the
 * language's own search-index.json; every text and the base address come from data-* attributes
 * the server wrote on the form. Arrows, Enter and Escape work; ARIA combobox pattern. */
(function () {
  var form = document.querySelector('[data-cat-search]');
  if (!form) return;
  var word = function (name) {
    return form.getAttribute('data-' + name) || '';
  };
  var base = word('base') || '/vacancies';
  var locale = word('locale') || undefined;
  var data = null;
  var loading = null;
  function load() {
    if (data) return Promise.resolve(data);
    if (!loading) {
      loading = fetch(base + '/search-index.json')
        .then(function (r) {
          return r.json();
        })
        .then(function (d) {
          data = d;
          return d;
        })
        .catch(function () {
          data = { cities: [], roles: [] };
          return data;
        });
    }
    return loading;
  }
  function field(name) {
    var input = form.querySelector('[data-cat-' + name + ']');
    return {
      input: input,
      list: document.getElementById(input.getAttribute('aria-controls')),
      slug: input.getAttribute('data-slug') || '',
    };
  }
  /* The label is the native name («München»); the slug keeps the Latin spelling findable. */
  function cityNames(c) {
    return [c[1].toLowerCase(), c[0].replace(/-/g, ' ')];
  }
  function build(kind, q) {
    var all = kind === 'city' ? data.cities : data.roles;
    var low = q.toLowerCase();
    if (kind === 'city') {
      var hit = all.filter(function (c) {
        return (
          !low ||
          cityNames(c).some(function (name) {
            return name.indexOf(low) === 0;
          })
        );
      });
      return hit.length ? hit.slice(0, 40) : [{ hint: word('no-city') }];
    }
    if (low.length < 3) return null;
    var m = all.filter(function (r) {
      return r[1].toLowerCase().indexOf(low) >= 0;
    });
    m.sort(function (a, b) {
      return (
        (a[1].toLowerCase().indexOf(low) === 0 ? 0 : 1) -
          (b[1].toLowerCase().indexOf(low) === 0 ? 0 : 1) || b[2] - a[2]
      );
    });
    return m.length ? m.slice(0, 8) : [{ hint: word('no-role') }];
  }
  function setup(kind) {
    var f = field(kind),
      input = f.input,
      list = f.list,
      active = -1;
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
      load().then(function () {
        var items = build(kind, input.value.trim());
        if (!items) {
          close();
          return;
        }
        list.textContent = '';
        items.forEach(function (it, k) {
          var li = document.createElement('li');
          if (it.hint) {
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
            n.textContent = it[2].toLocaleString(locale);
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
      input.setAttribute('data-slug', '');
      render();
    });
    input.addEventListener('focus', function () {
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
      setTimeout(close, 120);
    });
    return f;
  }
  /* B889: salary and work format. A phone takes them from «Filters», the rest from the row. */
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
    input.value = digits ? Number(digits).toLocaleString(locale) : '';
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
    if (digits)
      parts.push(
        word('from') + ' ' + Number(digits).toLocaleString(locale) + '\u00a0' + word('sign'),
      );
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
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    load().then(function () {
      function slugOf(f, all) {
        var typed = f.input.value.trim().toLowerCase();
        if (!typed) return '';
        if (f.input.getAttribute('data-slug')) return f.input.getAttribute('data-slug');
        var exact = all.filter(function (x) {
          return (f === city ? cityNames(x) : [x[1].toLowerCase()]).indexOf(typed) >= 0;
        })[0];
        return exact ? exact[0] : '';
      }
      var p = slugOf(city, data.cities),
        r = slugOf(role, data.roles);
      if (r && !p) {
        var known = data.roles.filter(function (x) {
          return x[0] === r;
        })[0];
        p = known && known[3] ? known[3] : '';
      }
      var path = base + (p ? '/' + p : '') + (r && p ? '/' + r : '');
      var query = filters();
      window.location.assign(query ? path + '?' + query : path);
    });
  });
})();

/* B569: long blocks fold to their first rows. data-fold="N" shows N rows (the
 * header marked .lv-keep stays); data-fold-m folds on phones only. Without this
 * script every row is in the page, so crawlers and readers without scripts see
 * the whole list. */
(function () {
  var form = document.querySelector('[data-cat-search]');
  var word = function (name) {
    return (form && form.getAttribute('data-' + name)) || '';
  };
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
    var label = box.getAttribute('data-fold-label') || word('show-all') + ': ' + items.length;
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
      b.textContent = open ? word('collapse') : label;
    });
    var anchor = box.closest('.lv-card') || box;
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
  });
})();
