/* B874: переключатель языка на серверных страницах — запоминает выбор в oq_lang
 * и закрывает список по Escape и щелчку мимо. На страницах React это делает сам
 * компонент. */
(function () {
  var list = document.querySelector('details.ps-lang');
  var menu = document.getElementById('ps-menu');
  if (list && menu && !menu.querySelector('.ps-lang')) {
    var group = document.createElement('div');
    group.className = 'ps-lang is-menu';
    group.setAttribute('role', 'group');
    var label = document.createElement('span');
    label.className = 'ps-lang-label';
    label.textContent = list.getAttribute('data-label');
    group.setAttribute('aria-label', label.textContent);
    group.appendChild(label);
    list.querySelectorAll('a').forEach(function (link) {
      group.appendChild(link.cloneNode(true));
    });
    menu.insertBefore(group, menu.querySelector('.ps-menu-login'));
  }
  // oq_lang читает регистрация, oq_site_lang — переход с `/` на главную выбранного языка.
  function remember(name, value) {
    var secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = name + '=' + value + '; Path=/; Max-Age=31536000; SameSite=Lax' + secure;
  }
  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('.ps-lang a[lang]') : null;
    if (link) {
      remember('oq_lang', link.getAttribute('lang'));
      remember('oq_site_lang', link.getAttribute('lang'));
    }
    if (list && !list.contains(event.target)) list.removeAttribute('open');
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || !list || !list.open) return;
    list.removeAttribute('open');
    list.querySelector('summary').focus();
  });
})();
