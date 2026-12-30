/* eslint-disable no-undef -- исполняется в окне LinkedIn приложения, ответы вставляет linkedin_easy_apply.rs */
// B641: подтверждённые кандидатом ответы в форме Easy Apply. Один вызов — один шаг: открыть форму,
// заполнить пустые поля, перейти к следующему шагу. На «Submit application» останавливается и отвечает
// `ready`; нажимает её, только если кандидат подтвердил отправку в приложении (`submit: true`) и эту
// же форму уже видел готовой: тогда поля, файл и галочки остаются такими, какими он их оставил.
(function () {
  var ACT = __OQ_EASY_APPLY__;
  var NO_FORM_CHECKS = 6;
  // Около 15 секунд: пометку об отклике LinkedIn может дорисовать позже кнопки.
  var LOOK_CHECKS = 22;
  var norm = function (text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .trim();
  };
  var lower = function (text) {
    return norm(text).toLowerCase();
  };
  var visible = function (el) {
    return !!el && el.getClientRects().length > 0 && !el.closest('[hidden]');
  };
  var buttonText = function (el) {
    return norm(el.getAttribute('aria-label') || el.textContent);
  };
  var buttons = function (root) {
    return [].slice.call(root.querySelectorAll('button')).filter(visible);
  };
  var findButton = function (root, pattern) {
    return buttons(root).filter(function (el) {
      return pattern.test(buttonText(el)) || pattern.test(norm(el.textContent));
    })[0];
  };

  if (!/(^|\.)linkedin\.com$/.test(location.hostname)) return { code: 'off_page' };
  if (/\/(login|checkpoint|authwall|uas\/)/.test(location.pathname)) return { code: 'signed_out' };

  // Окна LinkedIn — тег <dialog> без role; часть страницы он рисует внутри shadow root.
  var roots = [document];
  for (var r = 0; r < roots.length; r++) {
    [].forEach.call(roots[r].querySelectorAll('*'), function (el) {
      if (el.shadowRoot) roots.push(el.shadowRoot);
    });
  }
  var dialogs = roots.reduce(function (list, root) {
    return list.concat(
      [].slice.call(root.querySelectorAll('dialog, [role="dialog"]')).filter(visible),
    );
  }, []);
  var sentText = /application (was )?sent|your application was sent/i;
  var has = function (pattern) {
    return function (el) {
      return pattern.test(norm(el.textContent));
    };
  };
  // «Отправлено» верим, только если окно называет эту вакансию: заголовок страницы —
  // «Должность | Компания | LinkedIn». Заголовок другого вида проверить нечем.
  var page = document.title
    .replace(/^\(\d+\)\s*/, '')
    .split('|')
    .map(lower);
  var pageNames = page.length >= 3 ? page.slice(0, 2).filter(Boolean) : [];
  var isThisSent = function (el) {
    var text = lower(el.textContent);
    return (
      sentText.test(text) &&
      (!pageNames.length ||
        pageNames.some(function (name) {
          return text.indexOf(name) >= 0;
        }))
    );
  };
  // Открытых окон бывает несколько (сообщения): форма отклика — та, где есть ход по шагам.
  var dialog = dialogs.filter(function (el) {
    return !!findButton(
      el,
      /^(submit application|continue to next step|review your application|next|review|continue)$/i,
    );
  })[0];
  // «Application status — Application submitted» бывает только у этой вакансии, в отличие от
  // пометок «Applied» в списке соседних. Время LinkedIn пишет рядом: «23 minutes ago».
  var appliedBefore = function () {
    var mark = [].slice
      .call(document.querySelectorAll('span, p, h3, h4, div'))
      .filter(function (el) {
        return (
          !el.children.length &&
          visible(el) &&
          /^application submitted$/i.test(norm(el.textContent))
        );
      })[0];
    if (!mark) return null;
    var UNIT = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2592e6 };
    var ago = /(\d+)\s*(second|minute|hour|day|week|month)s?\s*ago/i.exec(
      norm((mark.closest('li') || mark.parentElement).textContent),
    );
    var answer = { code: 'applied_before' };
    if (ago)
      answer.appliedAt = new Date(Date.now() - ago[1] * UNIT[ago[2].toLowerCase()]).toISOString();
    return answer;
  };

  // Почему кнопки «Easy Apply» нет. Страница рисуется частями, поэтому причину называем, только
  // когда видим её несколько проверок подряд.
  var noForm = function () {
    var texts = [].slice
      .call(document.querySelectorAll('button, a, span, p, h2, h3, div'))
      .filter(function (el) {
        // Списком LinkedIn рисует соседние вакансии: их пометки к этой не относятся.
        if (!visible(el) || el.closest('li')) return false;
        return /^(BUTTON|A)$/.test(el.tagName) || !el.children.length;
      })
      .map(function (el) {
        return buttonText(el) + '\n' + norm(el.textContent);
      });
    var shows = function (pattern) {
      return texts.some(function (text) {
        return pattern.test(text);
      });
    };
    var code = shows(/^join to apply\b/im)
      ? 'signed_out'
      : shows(/^(?:no longer|not currently) accepting applications\b/im)
        ? 'job_closed'
        : shows(/^apply\b.* on company (web)?site$/im)
          ? 'external_apply'
          : /^(?!en)[a-z]{2}/i.test(document.documentElement.lang)
            ? 'not_english'
            : 'waiting';
    var last = window.__oqNoForm;
    var count = last && last.code === code ? last.count + 1 : 1;
    window.__oqNoForm = { code: code, count: count };
    return count >= NO_FORM_CHECKS ? code : 'waiting';
  };

  // Только смотрим, не нажал ли кандидат «Submit application» сам: ни полей, ни кнопок.
  if (ACT.watch) {
    if (dialog) return { code: 'waiting' };
    var closed = dialogs.filter(function (el) {
      return ![].some.call(el.querySelectorAll('textarea, [contenteditable]'), visible);
    });
    if (closed.some(isThisSent)) return { code: 'already_sent' };
    var applied = appliedBefore();
    if (applied || !ACT.look) return applied || { code: 'waiting' };
    // Проверка отклика: «нет» — только когда живая кнопка этой вакансии держится, а пометки
    // «Application submitted» так и нет. Сама кнопка не нажимается.
    var offer = buttons(document).some(function (el) {
      return !el.closest('li') && /^easy apply\b/i.test(buttonText(el));
    });
    var guest = [].some.call(document.querySelectorAll('a, button'), function (el) {
      return visible(el) && /^(sign in|join now|join to apply)\b/i.test(buttonText(el));
    });
    if (!offer || guest) {
      window.__oqNoReply = 0;
      return { code: noForm() };
    }
    window.__oqNoReply = (window.__oqNoReply || 0) + 1;
    return { code: window.__oqNoReply >= LOOK_CHECKS ? 'not_applied' : 'waiting' };
  }
  if (!dialog) {
    // Фраза из переписки — не отправка: окно с полем сообщения не в счёт.
    var notices = dialogs.filter(function (el) {
      return ![].some.call(el.querySelectorAll('textarea, [contenteditable]'), visible);
    });
    if (notices.some(isThisSent)) return { code: 'already_sent' };
    // Окно отклика уже открыто и ещё грузится: повторно «Easy Apply» не нажимать.
    if (dialogs.some(has(/\bapply to\b/i))) return { code: 'waiting' };
    // Отправка уже нажата, а ответа нет: заново форму не открываем, чтобы отклик не ушёл дважды.
    if (window.__oqEasyApply && window.__oqEasyApply.pressed)
      return appliedBefore() || { code: 'waiting' };
    var open = findButton(document, /^easy apply\b/i);
    if (open) {
      // Форма откроется заново: прежнюю проверку кандидата к ней не относим.
      delete window.__oqEasyApply;
      open.click();
      return { code: 'opening' };
    }
    var before = appliedBefore();
    if (before) return before;
    return { code: noForm() };
  }

  // Память шагов живёт в странице: окно формы одно, а вызовов скрипта много.
  var memo = window.__oqEasyApply;
  // Кандидат закрыл проверенную форму и открыл новую сам: всё прежнее к ней не относится.
  if (!memo || (memo.checked && memo.checked !== dialog))
    memo = window.__oqEasyApply = { waits: 0 };
  var fileText = /\.(pdf|docx?)$/i;
  // Имя выбранного файла резюме: на шаге выбора — у отмеченной карточки, на проверке — единственное.
  var shownResume = function () {
    var names = [].slice.call(dialog.querySelectorAll('*')).filter(function (el) {
      return !el.children.length && visible(el) && fileText.test(norm(el.textContent));
    });
    var radioOf = function (el) {
      for (var at = el; at && at !== dialog; at = at.parentElement) {
        var radio = at.querySelectorAll('input[type="radio"], [role="radio"]');
        if (radio.length === 1) return radio[0];
        if (radio.length > 1) return null;
      }
      return null;
    };
    var chosen = names.filter(function (el) {
      var radio = radioOf(el);
      return radio && (radio.checked || radio.getAttribute('aria-checked') === 'true');
    });
    if (!chosen.length && names.length === 1 && !radioOf(names[0])) chosen = names;
    return chosen.length ? norm(chosen[0].textContent) : '';
  };
  var seen = shownResume();
  if (seen) memo.file = seen;
  var ours = function () {
    return !!(ACT.resume && memo.uploaded && memo.file === ACT.resume.name);
  };
  var reply = function (answer) {
    if (memo.file) answer.resumeFile = memo.file;
    answer.resumeOurs = ours();
    return answer;
  };

  // «Submit application» нажимаем один раз: форма после обрыва может остаться на месте.
  if (memo.pressed) return reply({ code: 'waiting' });

  // Вид формы в момент проверки: по нему видно, что шаг или ответы с тех пор другие.
  var look = function () {
    var fields = [].slice
      .call(dialog.querySelectorAll('input, textarea, select'))
      .filter(function (field) {
        return field.type !== 'hidden' && field.type !== 'file';
      })
      .map(function (field) {
        return [field.id, field.value, !!field.checked];
      });
    return JSON.stringify([norm(dialog.textContent), fields]);
  };

  // Готовую форму кандидат проверил и мог поправить: при отправке её не заполняем заново.
  var checked = ACT.submit === true && memo.checked === dialog;

  // Одобренное резюме кандидата — в поле файла резюме; повторно в той же странице не загружаем.
  if (ACT.resume && !checked) {
    var upload = [].slice.call(dialog.querySelectorAll('input[type="file"]')).filter(function (el) {
      var label = el.id && dialog.querySelector('label[for="' + el.id + '"]');
      var about = lower(
        (el.id || '') + ' ' + (el.name || '') + ' ' + ((label && label.textContent) || ''),
      );
      return /resume|\bcv\b|резюме/.test(about) && !/cover/.test(about);
    })[0];
    if (upload && !memo.uploaded) {
      try {
        var binary = atob(ACT.resume.base64);
        var bytes = new Uint8Array(binary.length);
        for (var b = 0; b < binary.length; b++) bytes[b] = binary.charCodeAt(b);
        var transfer = new DataTransfer();
        transfer.items.add(new File([bytes], ACT.resume.name, { type: ACT.resume.type }));
        upload.files = transfer.files;
        upload.dispatchEvent(new Event('input', { bubbles: true }));
        upload.dispatchEvent(new Event('change', { bubbles: true }));
        memo.uploaded = true;
        return reply({ code: 'waiting' });
      } catch (_) {
        memo.uploaded = false;
      }
    }
    // LinkedIn показывает загруженный файл не сразу; дольше нескольких проверок не ждём.
    if (upload && memo.uploaded && memo.file !== ACT.resume.name && memo.waits < 8) {
      memo.waits += 1;
      return reply({ code: 'waiting' });
    }
  }

  // «Follow …» кандидат не отмечал: снимаем до отправки.
  var follow = [].slice
    .call(dialog.querySelectorAll('input[type="checkbox"]'))
    .filter(function (el) {
      var label = el.id && dialog.querySelector('label[for="' + el.id + '"]');
      return (
        el.checked &&
        (/follow-company/.test(el.id || '') || /^follow\b/i.test(norm(label && label.textContent)))
      );
    })[0];
  if (follow && !checked) {
    follow.click();
    return reply({ code: 'waiting' });
  }

  var YES = /^(yes|да)$/i;
  var NO = /^(no|нет)$/i;
  var byKey = function (key) {
    return ACT.fields.filter(function (f) {
      return f.key === key;
    })[0];
  };
  var yearsFor = function (skill) {
    var wanted = lower(skill);
    return ACT.fields.filter(function (f) {
      return f.key === 'years' && lower(f.skill) === wanted;
    })[0];
  };
  // B922: автоотклик кандидат перед отправкой не видит. Сами уходят только имя, почта, телефон и
  // город; похожие слова внутри другого вопроса («mobile development») сюда не подходят.
  var CONTACT =
    /^(?:(?:mobile |cell )?phone(?: number)?|mobile(?: number)?|phone country code|(?:your |primary )?e-?mail(?: address)?|(?:your |current )?city|location \(city\)|(?:your |first |last |full |legal )?name)$/;
  var isContact = function (label) {
    var text = lower(label)
      .replace(/[*✱]+$/, '')
      .trim();
    // Подпись бывает удвоена: видимая и та же для чтения с экрана.
    var twice = /^(.+?)\s*\1$/.exec(text);
    return CONTACT.test(twice ? twice[1] : text);
  };
  // Вопрос формы → ответ кандидата: тот же текст вопроса или известный по смыслу.
  var answerFor = function (label) {
    if (ACT.background && !isContact(label)) return undefined;
    var text = lower(label)
      .replace(/[*✱]+$/, '')
      .trim();
    var exact = ACT.answers.filter(function (a) {
      return lower(a.text) === text;
    })[0];
    if (exact) return exact.value;
    var years =
      /years of (?:work )?experience (?:do you (?:currently )?have )?(?:with|in|using) (.+?)\??$/i.exec(
        text,
      );
    if (years) return (yearsFor(years[1]) || {}).value;
    var rules = [
      [/sponsorship|work visa|require.*visa/, 'visa'],
      [/authori[sz]ed to work|right to work|eligible to work|legally (?:able|permitted)/, 'right'],
      [/phone|mobile/, 'phone'],
      [/e-?mail/, 'email'],
      [/\bcity\b|location \(city\)/, 'city'],
      [/salary|compensation|pay expectation/, 'salary'],
      [/notice period|when can you start|start date|earliest start/, 'start'],
      [/^(?:full |legal )?name$/, 'name'],
    ];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i][0].test(text)) return (byKey(rules[i][1]) || {}).value;
    }
    return undefined;
  };
  var labelOf = function (field) {
    var id = field.getAttribute('id');
    var label = id && dialog.querySelector('label[for="' + id + '"]');
    return norm((label && label.textContent) || field.getAttribute('aria-label') || '');
  };
  var changed = false;
  var put = function (field, value) {
    var proto =
      field.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement
        : field.tagName === 'SELECT'
          ? HTMLSelectElement
          : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    changed = true;
  };
  var sameChoice = function (option, value) {
    var have = lower(option);
    var want = lower(value);
    return have === want || (YES.test(want) && YES.test(have)) || (NO.test(want) && NO.test(have));
  };

  // B787: письмо — только в большое поле, которое так и подписано; в автоотклике кандидат формы
  // не видит, и письмо туда не идёт. Длиннее поля не обрезаем.
  var COVER_LETTER = /cover letter|message to (?:the )?hiring (?:manager|team)|сопроводительн/i;
  var letterFor = function (field) {
    if (ACT.background || !ACT.coverLetter || field.tagName !== 'TEXTAREA') return undefined;
    if (!COVER_LETTER.test(labelOf(field))) return undefined;
    var limit = field.maxLength;
    return limit > 0 && ACT.coverLetter.length > limit ? undefined : ACT.coverLetter;
  };

  var fillable = function (el) {
    return !checked && visible(el);
  };
  // Текстовые поля и списки: только пустые, своё LinkedIn уже подставил.
  [].slice
    .call(
      dialog.querySelectorAll(
        'input:not([type]), input[type="text"], input[type="tel"], input[type="email"], input[type="number"], textarea, select',
      ),
    )
    .filter(fillable)
    .forEach(function (field) {
      var value = answerFor(labelOf(field));
      if (value === undefined) value = letterFor(field);
      if (value === undefined || value === '') return;
      if (field.tagName === 'SELECT') {
        var current = field.options[field.selectedIndex];
        if (current && current.value && !/select an option/i.test(current.textContent)) return;
        var option = [].slice.call(field.options).filter(function (o) {
          return o.value && sameChoice(o.textContent, value);
        })[0];
        if (option) put(field, option.value);
        return;
      }
      // Город LinkedIn берёт из своего профиля; в форму идёт город профиля кандидата.
      var city = byKey('city');
      var isCity = city && value === city.value;
      if (norm(field.value) && !(isCity && norm(field.value) !== norm(value))) return;
      if (field.type === 'number' || /numeric/.test(field.getAttribute('id') || '')) {
        var digits = /\d+(?:[.,]\d+)?/.exec(String(value).replace(/\s/g, ''));
        if (digits) put(field, digits[0].replace(',', '.'));
        return;
      }
      put(field, String(value));
    });

  // Вопросы с вариантами: fieldset с legend.
  [].slice
    .call(dialog.querySelectorAll('fieldset'))
    .filter(fillable)
    .forEach(function (set) {
      var radios = [].slice.call(set.querySelectorAll('input[type="radio"]'));
      if (
        !radios.length ||
        radios.some(function (r) {
          return r.checked;
        })
      )
        return;
      var legend = set.querySelector('legend');
      var value = answerFor(norm(legend && legend.textContent));
      if (value === undefined) return;
      var pick = radios.filter(function (r) {
        var label = r.id && dialog.querySelector('label[for="' + r.id + '"]');
        return sameChoice((label && label.textContent) || r.value, value);
      })[0];
      if (pick) {
        pick.click();
        changed = true;
      }
    });

  if (changed) return reply({ code: 'waiting' });

  // LinkedIn сам подставляет ответы из прежних откликов. В автоотклике их никто не проверил:
  // любой заполненный вопрос, кроме контактов и выбора резюме, отдаёт отклик кандидату.
  if (ACT.background) {
    var isChoice = function (el) {
      return (
        /^(radio|checkbox)$/.test(el.type || '') ||
        /^(radio|checkbox|switch)$/.test(el.getAttribute('role') || '')
      );
    };
    var isResumeChoice = function (el) {
      if (el.type !== 'radio' && el.getAttribute('role') !== 'radio') return false;
      for (var at = el.parentElement; at && at !== dialog; at = at.parentElement) {
        if (at.querySelectorAll('input[type="radio"], [role="radio"]').length > 1) return false;
        var isFile = [].slice.call(at.querySelectorAll('*')).some(function (leaf) {
          return !leaf.children.length && fileText.test(norm(leaf.textContent));
        });
        if (isFile) return true;
      }
      return false;
    };
    var questionOf = function (el) {
      var set = isChoice(el) && el.closest('fieldset');
      var legend = set && set.querySelector('legend');
      var around = el.closest('label');
      return (
        norm(legend && legend.textContent) || labelOf(el) || norm(around && around.textContent)
      );
    };
    var isShown = function (el) {
      var id = el.getAttribute('id');
      var label = (id && dialog.querySelector('label[for="' + id + '"]')) || el.closest('label');
      return visible(el) || !!(label && visible(label));
    };
    var isAnswered = function (el) {
      if (isChoice(el)) return el.checked === true || el.getAttribute('aria-checked') === 'true';
      if (el.getAttribute('aria-pressed') === 'true') return true;
      // Список или поле, собранные не из элементов формы: ответ — их текст.
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
        var shown = norm(el.textContent);
        return !!shown && !/^(select|choose)\b/i.test(shown);
      }
      if (el.tagName !== 'SELECT') return !!norm(el.value);
      var chosen = el.options[el.selectedIndex];
      return !!(chosen && chosen.value && !/select an option/i.test(chosen.textContent));
    };
    var controls = [].slice
      .call(
        dialog.querySelectorAll(
          'input, textarea, select, [role="radio"], [role="checkbox"], [role="switch"], ' +
            '[role="combobox"], [role="textbox"], [contenteditable="true"], [aria-pressed="true"]',
        ),
      )
      .filter(function (el) {
        var isControl =
          el.tagName !== 'INPUT' || !/^(hidden|file|button|submit|reset|image)$/.test(el.type);
        return isControl && isShown(el);
      });
    memo.contacts =
      memo.contacts ||
      controls.some(function (el) {
        return isContact(questionOf(el));
      });
    var unseen = controls.filter(function (el) {
      return isAnswered(el) && !isResumeChoice(el) && !isContact(questionOf(el));
    }).length;
    // Черновик открывается с середины: пройденные без нас шаги могли хранить прежние ответы.
    if (unseen > 0 || !memo.contacts)
      return reply({ code: 'needs_candidate', missing: Math.max(unseen, 1) });
  }

  var missing = [].slice
    .call(dialog.querySelectorAll('input, textarea, select'))
    .filter(function (field) {
      if (!visible(field) || field.type === 'hidden' || field.type === 'file') return false;
      var required = field.required || field.getAttribute('aria-required') === 'true';
      if (!required) return false;
      if (field.type === 'radio' || field.type === 'checkbox') {
        var group = field.name
          ? dialog.querySelectorAll('input[name="' + field.name + '"]')
          : [field];
        return ![].slice.call(group).some(function (box) {
          return box.checked;
        });
      }
      if (field.tagName === 'SELECT') {
        var chosen = field.options[field.selectedIndex];
        return !chosen || !chosen.value || /select an option/i.test(chosen.textContent);
      }
      return !norm(field.value);
    });
  var names = {};
  var count = missing.filter(function (field) {
    var key = field.type === 'radio' ? 'r:' + field.name : 'f:' + (field.id || Math.random());
    if (names[key]) return false;
    names[key] = true;
    return true;
  }).length;
  if (count > 0) return reply({ code: 'needs_candidate', missing: count });

  var submit = findButton(dialog, /^submit application\b/i);
  // Отправка — только когда кандидат сам нажал «Отправить в LinkedIn» в приложении.
  if (submit && checked) {
    // Кандидату обещан его файл: с другим не отправляем.
    if (ACT.resume && !ours()) return reply({ code: 'resume_lost' });
    // Шаг или ответы уже не те, что кандидат проверил: показываем их ещё раз.
    if (memo.look !== look()) {
      memo.look = look();
      return reply({ code: 'ready' });
    }
    memo.pressed = true;
    submit.click();
    return reply({ code: 'submitting' });
  }
  if (submit) {
    memo.checked = dialog;
    memo.look = look();
    return reply({ code: 'ready' });
  }
  var next = findButton(
    dialog,
    /^(continue to next step|review your application|next|review|continue)$/i,
  );
  if (next) {
    memo.look = null;
    next.click();
    return reply({ code: 'next' });
  }
  return reply({ code: 'waiting' });
})();
