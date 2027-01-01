// B1013: the one page script that may carry a password. It works on the exact
// host named by the app, in the top page only, and answers with codes: neither
// the password nor the page's own words come back.
(function () {
  'use strict';
  var OP = __OQ_ACCOUNT_OP__;
  var ARG = __OQ_ACCOUNT_ARG__;
  var CHECKS = '[data-captcha-provider], iframe[src*="captcha"], iframe[src*="challenges.cloudflare.com"]';

  function answer(state, more) {
    return JSON.stringify(Object.assign({ state: state }, more || {}));
  }

  function shown(element) {
    return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
  }

  function only(root, selector) {
    var found = Array.prototype.filter.call(root.querySelectorAll(selector), shown);
    return found.length === 1 ? found[0] : null;
  }

  // Where the button would send the form: its own attributes win over those of the form.
  // `form.action` may be a field of the form, so the attributes are read.
  function staysHere(form, parts) {
    var said = function (name) {
      return parts.button.getAttribute('form' + name) || form.getAttribute(name) || '';
    };
    var target = new URL(said('action') || location.href, document.baseURI);
    return (
      target.origin === location.origin &&
      said('method').toLowerCase() === 'post' &&
      parts.button.form === form &&
      parts.email.form === form &&
      parts.password.form === form
    );
  }

  // The form of one stage: every part is there exactly once, or it is not that form.
  function partsOf(stage) {
    if (location.pathname !== stage.path) return null;
    var form = only(document, stage.form);
    if (!form) return null;
    var parts = {
      email: only(form, stage.email),
      password: only(form, stage.password),
      button: only(form, stage.button),
    };
    if (!parts.email || !parts.password || !parts.button) return null;
    return parts.password.type === 'password' && staysHere(form, parts) ? parts : null;
  }

  function look() {
    var names = Object.keys(ARG.stages).filter(function (name) {
      return partsOf(ARG.stages[name]);
    });
    return answer('looked', {
      stage: names.length === 1 ? names[0] : 'other',
      // The page of another step, fully there: a half-loaded one proves nothing.
      left:
        document.readyState === 'complete' &&
        Object.keys(ARG.stages).every(function (name) {
          return location.pathname !== ARG.stages[name].path;
        }),
      check: Array.prototype.some.call(document.querySelectorAll(CHECKS), shown),
      complained: Array.prototype.some.call(document.querySelectorAll(ARG.complaints), shown),
    });
  }

  function type(field, value) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function enter() {
    var parts = partsOf(ARG.stages[ARG.stage]);
    if (!parts) return answer('form_missing');
    type(parts.email, ARG.email);
    type(parts.password, ARG.password);
    var kept = parts.email.value === ARG.email && parts.password.value === ARG.password;
    if (!kept) type(parts.password, '');
    return answer(kept ? 'entered' : 'value_changed');
  }

  function press() {
    var parts = partsOf(ARG.stages[ARG.stage]);
    if (!parts) return answer('form_missing');
    if (parts.email.value !== ARG.email || !parts.password.value) return answer('value_changed');
    if (parts.button.disabled) return answer('button_disabled');
    parts.button.click();
    return answer('pressed');
  }

  if (window.top !== window) return answer('framed');
  if (location.protocol !== 'https:' || location.host !== ARG.host) return answer('off_host');
  var ops = { look: look, enter: enter, press: press };
  try {
    return ops[OP] ? ops[OP]() : answer('unknown_op');
  } catch (_) {
    return answer('script_failed');
  }
})();
