(function () {
  var OP = __OQ_ATS_OP__;
  var ARG = __OQ_ATS_ARG__;
  // Past jobs, schools and people who vouch: the resume carries them.
  var PAST_GROUPS = '.work-history-group, .education-history-group, .reference-group';
  var DAYFORCE_PAST =
    'form[id^="workHistory-"], form[id^="educationHistory-"], form[id^="reference-"]';
  var DAYFORCE_AGREE = '[test-id="client-privacy-policy-modal-agree-checkbox"]';
  // One country under the names boards give it: a list is chosen from by either.
  var COUNTRY_NAMES = [
    ['russia', 'russian federation'],
    ['united states', 'united states of america', 'usa'],
    ['united kingdom', 'great britain', 'uk'],
    ['south korea', 'korea, republic of', 'republic of korea'],
    ['vietnam', 'viet nam'],
    ['czech republic', 'czechia'],
    ['turkey', 'türkiye', 'turkiye'],
    ['iran', 'iran, islamic republic of'],
    ['moldova', 'moldova, republic of'],
    ['netherlands', 'the netherlands'],
    ['united arab emirates', 'uae'],
    ['tanzania', 'tanzania, united republic of'],
    ['venezuela', 'venezuela, bolivarian republic of'],
    ['bolivia', 'bolivia, plurinational state of'],
    ['north macedonia', 'macedonia'],
    ["côte d'ivoire", "cote d'ivoire", 'ivory coast'],
    ['hong kong', 'hong kong sar china', 'hong kong sar'],
  ];
  // How long a page has to keep still before it is taken as done rebuilding.
  var CALM_SAME = 10;
  var CALM_TURNS = 60;
  var SECTION_IDS = 12;
  var CARD_PARTS = /\s*[|·•—–]\s*|\s+-\s+/;
  var MONTH_NAMES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  // A month by name with a year, MM/DD/YYYY or MM/YYYY, YYYY-MM, or a year alone.
  var CARD_DATE =
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(?:\d{1,2},?\s+)?((?:19|20)\d\d)\b|\b(\d{1,2})\/(?:(\d{1,2})\/)?((?:19|20)\d\d)\b|\b((?:19|20)\d\d)-(\d\d)(?:-\d\d)?\b|\b((?:19|20)\d\d)\b/g;
  var CARD_NOW = /\b(present|current)\b/;
  var AROUND_LEVELS = 6;
  var OWN_DROPDOWN = 'spl-dropdown, spl-dropdown-search';
  var OWN_FIELDS = 'input:not([type="hidden"]), select, textarea';
  function otherNames(value) {
    var wanted = value.trim().toLowerCase();
    var group = COUNTRY_NAMES.filter(function (names) {
      return names.indexOf(wanted) >= 0;
    })[0];
    return group
      ? group.filter(function (name) {
          return name !== wanted;
        })
      : [];
  }
  // One board family per entry, known by its own markup. `block` is one question,
  // `title` its label, `mark` a required sign that is not an attribute.
  // «Email* (required)», in any language of the page, is a marked «Email».
  function requiredWords(node, kind, label) {
    return label.replace(/\s*\*\s*\([^)]*\)\s*$/, ' *');
  }
  function zohoScope(root) {
    return root && root.closest('form');
  }
  // A row is named by its number: every consent's box is «checkbox», and the
  // list of skills takes no typed text.
  function zohoKey(node) {
    var named = node.name && node.name !== 'checkbox';
    if (named && !node.closest('rec-skills-component')) return 'name:' + node.name;
    var row = node.closest('[class*="crc-rec-form_"].crc-form-row');
    var number = row && /crc-rec-(form_\d+)/.exec(row.className);
    return number ? 'key:' + number[1] : '';
  }
  // Manatal asks a salary as three fields under one question.
  function salaryPart(node, kind, label) {
    var clean = label.replace(/\s*:\s*(\*?)\s*$/, '$1');
    var part = '';
    if (/_currency$/.test(node.id)) part = ' — currency';
    if (/_frequency$/.test(node.id)) part = ' — period';
    return clean.replace(/(\*?)$/, part + '$1');
  }
  var PROFILES = [
    {
      root: '.ashby-application-form-container',
      scope: ashbyScope,
      block: '[data-field-path]',
      title: '.ashby-application-form-question-title',
      mark: '.ashby-application-form-question-title[class*="_required_"]',
      submit: '.ashby-application-form-submit-button',
      skip: '[class*="ashby-application-form-autofill-input"]',
      groupChecks: true,
    },
    {
      root: 'form#application-form .application-question',
      scope: formScope,
      block: '.application-question, .application-additional',
      title: '.application-label',
      mark: '.application-label .required',
      submit: '#btn-submit, button.template-btn-submit',
      // «Add a cover letter or anything else you want to share»: the one place for a letter.
      letter: '#additional-information',
      skip: '#hcaptchaSubmitBtn',
    },
    {
      root: 'form#offer-application-form',
      byName: true,
      ownFileLabel: true,
      submit: '[data-testid="submit-application-form-button"]',
    },
    {
      root: 'form#job-application-form [data-fabric-component]',
      scope: formScope,
      block: '[data-fabric-component$="InputWrapper"]',
      title: 'label',
      // A robot trap lives in a block hidden from readers.
      skip: '[aria-hidden="true"]',
      byName: true,
      menuButtons: true,
      fileBox: '[data-fabric-component="FileUpload"]',
      submit:
        'form#job-application-form button[type="submit"], button[form="job-application-form"]',
      byHand: true,
    },
    {
      root: 'form .navigation-buttons .bzyButtonColor',
      scope: formScope,
      block: '.question',
      title: 'h3',
      above: 'h3',
      names: { cResume: 'Resume' },
      skip: '.apply-field-extra, [aria-hidden="true"]',
      byName: true,
      submit: '.navigation-buttons button',
      byHand: true,
    },
    {
      root: 'form#form_submit_new_resume',
      submit: '#resumator-submit-resume',
      // The resume field stays hidden until this link is pressed; it sends nothing.
      reveal: '#resumator-choose-upload',
      byName: true,
      // The parts of the address are named by placeholders alone.
      names: {
        'resumator-city-value': 'City',
        'resumator-state-value': 'State/Province',
        'resumator-postal-value': 'Postal',
      },
      // A label here holds the list itself; its options are not the question.
      drop: 'select',
      // The resume pasted as text, and a box the board fills itself.
      skip: '#resumator-resume-paste-wrapper, #resumator-xml-value',
      // A reCAPTCHA box stands above the button: the candidate ticks it and presses.
      byHand: true,
    },
    {
      // Manatal ties no label to its field: the question is the box around it.
      root: 'form input[name="terms_and_condition"] + span a[href*="terms-and-conditions"]',
      scope: formScope,
      titled: true,
      title: 'label',
      names: { terms_and_condition: 'I agree to the terms and conditions & privacy policy *' },
      full: salaryPart,
    },
    {
      root: 'form[class*="DynamicForm_formContainer"]',
      // The two parts of the name share one question and one mark.
      names: { 'field-first_name': 'First name *', 'field-last_name': 'Last name *' },
      full: requiredWords,
      // Turnstile guards the button: the candidate presses it.
      byHand: true,
    },
    {
      // Zoho Recruit: lists of its own, no field tied to its label.
      root: 'rec-form-component[cx-prop-zcqa="manual"]',
      scope: zohoScope,
      block: '.crc-form-row[class*="crc-rec-form_"], .crc-form-row.Attachment',
      title: 'label.crm-from-label',
      mark: '.crc-form-mandatory',
      keyed: zohoKey,
      ownFileLabel: true,
      hint: /^-None-$/,
      // The salutation and the calling code stand inside another question's row.
      // The picture captcha's answer is typed in the window, not asked here.
      skip: 'lyte-drop-box, .cnl-firstname-row lyte-dropdown, .crux-country-droplist lyte-dropdown, rec-captcha-component',
      // Skills become tags on Enter.
      tags: 'input#addSkills',
      tagNames: '.skl-selected-skill-li > span',
      submit: '#cw-submit-btn',
      // A picture captcha stands before the button: the candidate types it.
      byHand: true,
    },
    {
      root: 'oc-oneclick-form-root',
      deep: true,
      title: 'label',
      skip: 'oc-easy-apply, oc-avatar, spl-dropdown-search',
      // A row that opens a form of its own, not a place.
      notRow: '[value="goToManualLocationMode"]',
      section: 'oc-resume-upload',
      submit: '[data-test="footer-submit"]',
      next: '[data-test="footer-next"]',
    },
    {
      root: 'form#job-application-form',
      drop: '.sr-only, [data-asterisk]',
      mark: '[data-asterisk]',
      // The board sends the file away at once; its address takes the field's place.
      uploaded: '[data-forms--inputs--upload-preview-target="urlInput"]',
      unload: '[data-dz-remove]',
      uploader: '[data-controller~="forms--inputs--upload"]',
    },
    {
      root: 'form#application-form.external-form',
      block: '[class*="col-md"]',
      title: '.external-form__label--required, .external-form__label',
      mark: '.external-form__label--required',
    },
    {
      // Paylocity: a page of steps without a form element around them.
      root: '#app #appDetailDiv',
      scope: appScope,
      block: '.form-group, label',
      title: '.type-semibold, label, [data-automation-id$="-label-span"]',
      mark: '.form-required',
      markText: 'p',
      drop: 'em',
      above: 'label',
      names: { 'btn-resume': 'Resume', 'btn-coverLetter': 'Cover Letter' },
      skip: '#btn-forceResume, #useAttachedResumeToFillOutApplication',
      onlyRequired: PAST_GROUPS,
      waits: '[data-automation-id="public-site-address"]',
      waitsFor: '#public-site-address-country',
      full: paylocityLabel,
      statement: '#applyAcknowledgement',
      words: accepted,
      list: '.pcty-input-select__input input',
      listBox: '.pcty-input-select-full-container',
      listValue: '.input-select-input-single-value',
      listRows: '[role="listitem"]',
      listRoll: '.pcty-input-select__menu-list',
      hint: /^(--+|select an? \w+)$/i,
      plainText: '[aria-controls$="-autocomplete-list"]',
      invalid: '.form-error',
      // Left on, the page rewrites the answers with its own reading of the resume.
      parser: '#useAttachedResumeToFillOutApplication',
      submit: '#btn-submit[data-automation-id="btnSubmit"]',
      handsOver: paylocityHandsOver,
    },
    {
      // Dayforce: pages of one address; a notice over the page is a page of its own.
      root: '[test-id="manual-application-dayforce-jobs"]',
      scope: dayforceScope,
      block: '.ant-form-item',
      title: '.ant-form-item-label label',
      mark: '.ant-form-item-required',
      named: 'test-id',
      groupChecks: true,
      full: dayforceLabel,
      statement: '[test-id="user-acknowledged-checkbox"]',
      words: dayforceWords,
      onlyRequired: DAYFORCE_PAST,
      // The page writes the past jobs itself from the resume it has taken.
      resumeFirst: '[id="jobPostingApplication_files_resume"]',
      // Its «Import Resume» reads the file and writes the whole form over.
      importer: '[test-id="import-resume-section"]',
      // Past jobs read from the resume are cards without fields; these words are the page's own.
      history: {
        box: '[test-id="work-history"]',
        key: /workHistory_(\d+)_/,
        named: /_(title|companyName)$/,
        card: /^edit .+ record \d+ of \d+$/i,
        add: 'add employment history',
      },
      list: '.ant-select input[role="combobox"]',
      listBox: '.ant-select',
      listValue: '.ant-select-selection-item',
      listMenu: '.ant-select-dropdown',
      listRows: '.ant-select-item-option',
      listRoll: '.rc-virtual-list-holder',
      busy: '[test-id="application-next-step"].ant-btn-loading, .ant-upload .ant-btn-loading',
      // A phone finds its own country when the field is left.
      leaves: 'input[autocomplete="tel-national"]',
      declined: '[test-id="sms-consent-dialog"]',
      next: '[test-id="application-next-step"], [test-id="client-privacy-policy-modal-save-button"]',
      submit: '[test-id="application-submit"]',
      handsOver: dayforceHandsOver,
    },
    { root: 'form[data-ui="application-form"]', submit: '[data-ui="apply-button"]' },
    { root: 'form#application-form' },
    { root: 'form#application_form' },
  ];
  // The words of a sending button that is not marked as one.
  var SEND_TEXT =
    /^(submit|send|apply)( (now|form|application|my application))?$|^(отправить|откликнуться)( (отклик|заявку|резюме))?$/i;
  var LABEL_LEVELS = 3;
  // The app shows a question up to this length.
  var LABEL_MAX = 500;
  // Words that are drawn as part of a control or not drawn at all.
  var SILENT = 'button, option, select, textarea, script, style, noscript, template';
  // A note beside a tick that adds nothing to what is agreed to.
  var NEUTRAL_NOTE =
    /^[\s*✱.,:()-]*(?:(?:this field is |field is )?(?:required|mandatory)(?: field)?|обязательно(?:е поле)?|(?:(?:see|read|view|open) )?(?:the |our |your |full )?(?:privacy (?:policy|notice|statement)|terms (?:and|&) conditions|terms of (?:use|service))|(?:read|learn) more|not ready to submit (?:the|your) application yet\?|(?:\d{1,2}[.)]\s*)?submit (?:your |the )?application)?[\s*✱.,:()-]*$/i;
  // An open application or a talent pool is not the vacancy the candidate chose.
  var GENERAL_TEXT =
    /general application|open application|speculative application|spontaneous application|unsolicited application|talent (pool|community|network)|send us your (cv|resume)|initiativbewerbung|candidature spontan|candidatura espont|кадровый резерв/i;
  var NEXT_TEXT =
    /^(next|next step|continue|save (and|&) continue|далее|продолжить|siguiente|suivant|weiter)$/i;
  var BACK_TEXT = /^(back|previous|cancel|назад|отмена)$/i;
  // A trap for robots: the form itself asks to leave it empty.
  // Greenhouse mails a code after the press; only the candidate types it.
  var CODE_INPUTS = 'fieldset#email-verification input, input[id^="security-input-"]';
  var CODE_CELLS = 'input[id^="security-input-"]';
  var LEAVE_BLANK = /leave (this|it)( field)? (blank|empty)/i;
  var CALLING_CODE = /calling code|country code|dial(?:ing)? code|phone code/i;
  var CONTROLS =
    'input, select, textarea, button[role="combobox"], button[aria-haspopup="listbox"], div[role="combobox"]';
  var SKIPPED_TYPES = ['hidden', 'submit', 'button', 'image', 'reset'];
  var MAX_OPTIONS = 300;
  var CAPTCHA_FRAMES =
    'iframe[src*="recaptcha"][src*="bframe"], iframe[src*="hcaptcha.com"][src*="challenge"], iframe[src*="challenges.cloudflare.com"], iframe[src*="captcha-delivery.com"], iframe[src*="/captcha/v1/"][src*="frame=challenge"]';
  // A field that takes only a suggestion of its own list and clears anything else.
  var SUGGESTED = 'input.location-input';
  var SUGGESTION = '.dropdown-location';
  var SUGGESTED_TRIES = 40;
  var GENERATED_ID = /^Fabric\w*-\d+$/;
  var HELD_WAIT_MS = 300;
  var TAG_WAIT_MS = 900;
  // Looks, not seconds (about 20 s): a busy computer must not lose a file it holds.
  var HELD_TURNS = 67;
  var DATE_MASK = /^(mm|dd|yyyy|\d{2})([./-])(mm|dd|yyyy|\d{2})\2(yyyy|dd|\d{2,4})$/i;
  var HELD_LEVELS = 8;
  var MENU_WAIT_MS = 120;
  // One list's share of the reading: the app waits for all of them together.
  var LIST_BUDGET_MS = 9000;
  var MENU_TRIES = 15;
  var ROLL_WAIT_MS = 40;
  // Paylocity saves an address whole and late: a field written sooner is lost.
  var ADDRESS_WAIT_MS = 600;
  var UPLOAD_WAIT_MS = 300;
  var UPLOAD_TRIES = 90;

  function tidy(words) {
    return (words || '').replace(/\s+/g, ' ').trim();
  }
  function text(node) {
    if (!node) return '';
    var own = tidy(node.textContent);
    // A row drawn through slots holds no words of its own.
    return own || !node.querySelector('slot') ? own : tidy(slotted(node));
  }
  // The words put into a slot. An element that has its own is not looked into:
  // its shadow tree may repeat them in a tooltip.
  function slotted(node) {
    if (node.nodeType === 3) return node.textContent;
    if (node.nodeType !== 1 || node.tagName === 'STYLE') return '';
    var slot = node.tagName === 'SLOT';
    if (!slot && tidy(node.textContent) && !node.querySelector('slot')) return node.textContent;
    var given = slot ? node.assignedNodes() : [];
    var inside = given.length ? given : (node.shadowRoot || node).childNodes;
    return Array.prototype.map.call(inside, slotted).join(' ');
  }
  function shown(node) {
    return node.getClientRects().length > 0;
  }
  // Some boards draw their fields inside open shadow trees.
  function findAll(scope, selector) {
    var found = Array.prototype.slice.call(scope.querySelectorAll(selector));
    if (!profile().deep) return found;
    return Array.prototype.slice.call(scope.querySelectorAll('*')).reduce(function (list, node) {
      return node.shadowRoot ? list.concat(findAll(node.shadowRoot, selector)) : list;
    }, found);
  }
  function up(node, selector) {
    for (var at = node; at; at = at.getRootNode().host) {
      var hit = at.closest(selector);
      if (hit) return hit;
    }
    return null;
  }
  function byId(node, id) {
    var root = node && profile().deep ? node.getRootNode() : document;
    return root.getElementById(id);
  }
  // The heading right above a field that has no label of its own.
  function aboveTitle(node) {
    var title = titleAbove(node);
    return title ? text(title) : '';
  }
  function titleAbove(node) {
    var known = profile();
    for (var at = node; known.above && at && at.tagName !== 'FORM'; at = at.parentElement) {
      for (var prev = at.previousElementSibling; prev; prev = prev.previousElementSibling) {
        if (prev.matches('input, textarea, select, .form-divider, .error-container')) break;
        var title = prev.matches(known.above) ? prev : prev.querySelector(known.above);
        if (title) return title;
      }
    }
    return null;
  }
  // The name the form itself sends the field under.
  function nameOf(node) {
    var known = profile();
    if (node.name) return node.name;
    if (known.named && node.getAttribute(known.named)) return node.getAttribute(known.named);
    var box = known.fileBox ? node.closest(known.fileBox) : null;
    var twin =
      node.tagName === 'BUTTON' && blockOf(node)
        ? blockOf(node).querySelector('select[name]')
        : box && box.querySelector('input[type="hidden"][name]');
    return (twin && twin.name) || '';
  }
  function fileTitle(node) {
    var known = profile();
    if (known.section && up(node, known.section)) {
      return text(up(node, known.section).querySelector('[data-test="section-title"]'));
    }
    var box = known.fileBox ? node.closest(known.fileBox) : null;
    return (box && text(box.parentElement.querySelector('p'))) || '';
  }
  function ashbyScope(container) {
    var button = document.querySelector('.ashby-application-form-submit-button');
    var node = button ? button.parentElement : container;
    while (node && !node.contains(container)) node = node.parentElement;
    return node || container;
  }
  function formScope(node) {
    return node.closest('form');
  }
  function appScope(node) {
    return node.closest('#app');
  }
  // The words the candidate accepts stand above the checkbox, not in its label:
  // in the block before the column that holds the checkbox.
  function accepted(node) {
    var group = node.closest('.form-group');
    var words = (group.previousElementSibling ? group : group.parentElement).previousElementSibling;
    return words && !words.querySelector('.section-heading') ? text(words) : '';
  }
  // A question whose own label does not say whose or what it is.
  function paylocityLabel(node, kind, label) {
    if (node.matches(profile().statement)) return (accepted(node) + ' ' + label).trim();
    if (kind === 'checkbox' && node.closest('.multi-question')) {
      return (blockTitle(node) + ' ' + label).trim();
    }
    if (node.id === 'info.minimumDesiredSalary') return 'Minimum Desired Salary';
    if (node.id === 'info.maximumDesiredSalary') return 'Maximum Desired Salary';
    var group = node.closest(PAST_GROUPS);
    return group ? text(group.querySelector('.section-heading')) + ': ' + label : label;
  }
  // A signature is drawn by the candidate; a statement too long for the app's
  // question is read and accepted on the page itself.
  function paylocityHandsOver() {
    var box = document.querySelector(profile().statement);
    return Boolean(document.querySelector('#pcty-wr-esignature')) || Boolean(box && tooLong(box));
  }
  function tooLong(statement) {
    // Words the app did not find are read on the page as well.
    if (profile().words && !profile().words(statement)) return true;
    return profile().full(statement, 'checkbox', ownLabel(statement)).length > LABEL_MAX;
  }
  function dayforceScope(page) {
    var agree = visible(DAYFORCE_AGREE)[0];
    return (agree && agree.closest('[role="dialog"]')) || page;
  }
  function dayforceWords(statement) {
    return text(statement.closest('form').previousElementSibling);
  }
  function dayforceLabel(node, kind, label) {
    // The page stays shut until these are ticked, and says so by its button alone.
    if (node.matches(DAYFORCE_AGREE)) return label + ' *';
    if (node.matches(profile().statement)) {
      return dayforceWords(node) + ' ' + label + ' *';
    }
    if (kind === 'file') {
      // The resume is taken in two places; the second one says whether it must be.
      var twin = findAll(document, 'input[type="file"]').filter(function (other) {
        return other.id === node.id && other.closest('section');
      })[0];
      if (!twin) return label;
      return text(twin.closest('section').querySelector('h2')) + (isMarked(twin) ? ' *' : '');
    }
    if (node.closest('[test-id="disability-questionnaire-form"]')) {
      // Its name and date stand for a signature: never taken from the profile.
      var survey = 'Voluntary Self-Identification of Disability';
      return kind === 'checkbox_group' ? survey : survey + ': ' + label;
    }
    var past = node.closest(DAYFORCE_PAST);
    if (past) {
      var section = past.id.split('-')[0].toLowerCase();
      return text(document.querySelector('[test-id="' + section + '-title"]')) + ': ' + label;
    }
    // A comment to the chosen answer is asked together with its question.
    var item = /answerFollowup/.test(node.id) && node.closest('[test-id="question-item"]');
    return item ? text(item.querySelector(profile().title)) + ' ' + label : label;
  }
  // The one name of the checkboxes that answer a question together.
  function groupName(node) {
    var block = blockOf(node);
    var title = block.querySelector(profile().title);
    if (title && title.htmlFor) return title.htmlFor;
    var named = block.querySelector('[' + profile().named + ']');
    return named ? named.getAttribute(profile().named) : '';
  }
  function dayforceHandsOver() {
    var box = document.querySelector(profile().statement);
    return Boolean(box && tooLong(box));
  }
  // An offer of text messages stands over the page with «no» chosen: it is left so.
  function declineOffer() {
    var box = profile().declined && visible(profile().declined)[0];
    if (!box || window.__oqAtsDeclined || !inPlace()) return Boolean(box);
    var no = box.querySelector('input[type="radio"][value="no"]');
    var save = document.querySelector('[test-id="sms-consent-dialog-save-button"]');
    if (!no || !no.checked || !save) return true;
    window.__oqAtsDeclined = true;
    save.click();
    return true;
  }
  // Asked for every control: the board found is kept while its root is on the page.
  var matched;
  function profile() {
    if (!matched || !document.querySelector(matched.root)) {
      matched = PROFILES.filter(function (entry) {
        return document.querySelector(entry.root);
      })[0];
    }
    return matched || {};
  }
  function findForm() {
    var known = profile();
    if (known.root) {
      var root = document.querySelector(known.root);
      return known.scope ? known.scope(root) : root;
    }
    var forms = Array.prototype.slice.call(document.forms);
    var withFile = forms.filter(function (form) {
      return form.querySelector('input[type="file"]');
    });
    if (withFile.length === 1) return withFile[0];
    return forms.length === 1 ? forms[0] : null;
  }
  function byIds(ids, near) {
    return (ids || '')
      .split(/\s+/)
      .map(function (id) {
        return id ? text(byId(near, id)) : '';
      })
      .filter(Boolean)
      .join(' ');
  }
  function groupOf(node) {
    return node.closest('[role="group"], [role="radiogroup"], fieldset');
  }
  function blockOf(node) {
    var known = profile();
    if (known.titled) return titledBox(node);
    return known.block ? node.closest(known.block) : null;
  }
  // The nearest box that opens with a label of its own; a lone checkbox has it behind.
  function titledBox(node) {
    var behind = node.nextElementSibling;
    if (node.type === 'checkbox' && behind && behind.tagName === 'LABEL') return node.parentElement;
    for (var box = node.parentElement; box && box.tagName !== 'FORM'; box = box.parentElement) {
      var first = box.firstElementChild;
      if (first && first.tagName === 'LABEL' && !first.querySelector('input, select, textarea')) {
        return box;
      }
    }
    return null;
  }
  function plain(node) {
    var known = profile();
    if (!node || !known.drop) return text(node);
    var copy = node.cloneNode(true);
    Array.prototype.slice.call(copy.querySelectorAll(known.drop)).forEach(function (part) {
      part.remove();
    });
    return text(copy);
  }
  function blockTitle(node) {
    var block = blockOf(node);
    if (block) return plain(block.querySelector(profile().title));
    var names = profile().names || {};
    return names[node.id] || aboveTitle(node) || names[node.name] || '';
  }
  function groupLabel(node) {
    var title = blockTitle(node) || fileTitle(node);
    if (title) return title;
    var group = groupOf(node);
    if (!group) return '';
    return (
      byIds(group.getAttribute('aria-labelledby'), group) || text(group.querySelector('legend'))
    );
  }
  function labelFor(node) {
    if (!node.id) return null;
    return (
      Array.prototype.slice
        .call((profile().deep ? node.getRootNode() : document).querySelectorAll('label[for]'))
        .filter(function (label) {
          return label.htmlFor === node.id;
        })[0] || null
    );
  }
  // A plain form names a field by the label beside it, tied to nothing: the one
  // label of the smallest box that holds this field alone.
  function nearLabel(node) {
    var box = node.parentElement;
    for (var level = 0; !profile().root && box && level < LABEL_LEVELS; level += 1) {
      if (box.tagName === 'FORM') return null;
      if (box.querySelectorAll('input:not([type="hidden"]), select, textarea').length !== 1) {
        return null;
      }
      var found = box.querySelectorAll('label:not([for])');
      if (found.length === 1) return found[0];
      box = box.parentElement;
    }
    return null;
  }
  // A component draws its field one or two shadow trees down and may name it on
  // itself or leave the question beside it: from the input to the outermost
  // element that answers to the same id.
  function componentOf(node) {
    var chain = [node];
    for (var at = node.getRootNode().host; at; at = at.getRootNode().host) {
      if (node.id && at.id === node.id) chain.push(at);
    }
    return chain;
  }
  function namedByComponent(chain) {
    for (var index = 0; index < chain.length; index += 1) {
      var at = chain[index];
      var said =
        tidy(at.getAttribute('label') || at.getAttribute('splarialabel')) ||
        byIds(at.getAttribute('aria-labelledby'), at);
      if (said) return said;
    }
    return '';
  }
  // The components of this field's own question may carry it: by an attribute,
  // a property, a slot or a caption in their own tree.
  function namedByHolder(chain) {
    var holders = ownHolders(chain[chain.length - 1]);
    for (var i = 0; i < holders.length; i += 1) {
      var found = holderSays(holders[i]);
      if (found) return found;
    }
    return '';
  }
  // The elements above a field that hold no other one.
  function ownHolders(own) {
    var holders = [];
    for (var at = outOf(own); at && !at.matches(profile().root); at = outOf(at)) {
      if (fieldsIn(at) > 1) break;
      holders.push(at);
    }
    return holders;
  }
  function fieldsIn(box) {
    var inside = findAll(box, OWN_FIELDS);
    if (box.shadowRoot) inside = inside.concat(findAll(box.shadowRoot, OWN_FIELDS));
    return inside.filter(function (node) {
      return node.type !== 'hidden' && !up(node, OWN_DROPDOWN);
    }).length;
  }
  function holderSays(holder) {
    var said = tidy(holder.getAttribute('label'));
    if (said) return said;
    var keys = ['label', 'question', 'field', 'config'];
    for (var i = 0; i < keys.length; i += 1) {
      var value = holder[keys[i]];
      if (value && typeof value === 'object') value = value.label || value.title || value.text;
      if (typeof value === 'string' && tidy(value)) return tidy(value);
    }
    var trees = holder.shadowRoot ? [holder, holder.shadowRoot] : [holder];
    for (var j = 0; j < trees.length; j += 1) {
      var caption = trees[j].querySelector('[slot*="label"], slot[name*="label"], label, legend');
      var words = caption ? tidy(deepText(caption)) : '';
      if (words) return words;
    }
    return '';
  }
  // Words as drawn: through shadow trees and into slots.
  function deepText(node) {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.nodeType !== 1 || /^(STYLE|SCRIPT|TEMPLATE)$/.test(node.tagName)) return '';
    var given = node.tagName === 'SLOT' ? node.assignedNodes() : [];
    var inside = given.length ? given : (node.shadowRoot || node).childNodes;
    return Array.prototype.map.call(inside, deepText).join(' ');
  }
  // What a component of an unnamed field has to offer: names only, no values.
  function partsOf(node) {
    var chain = componentOf(node);
    return [chain[chain.length - 1]]
      .concat(ownHolders(chain[chain.length - 1]))
      .filter(function (at) {
        return at.tagName.indexOf('-') > 0;
      })
      .map(function (at) {
        var props = Object.keys(at).concat(
          Object.getOwnPropertyNames(Object.getPrototypeOf(at) || {}),
        );
        var slots = Array.prototype.map
          .call(at.querySelectorAll('[slot]'), function (child) {
            return child.getAttribute('slot');
          })
          .concat(
            Array.prototype.map.call(
              at.shadowRoot ? at.shadowRoot.querySelectorAll('[slot], slot[name]') : [],
              function (child) {
                return child.getAttribute('slot') || child.getAttribute('name');
              },
            ),
          );
        return (
          at.tagName.toLowerCase() +
          ' p:' +
          props.filter(isOwnName).slice(0, 8).join(',') +
          ' s:' +
          slots.slice(0, 4).join(',')
        );
      })
      .slice(0, 3);
  }
  function isOwnName(name) {
    return !(name in HTMLElement.prototype) && !/^(__|\$)|Callback$|^attachInternals$/.test(name);
  }
  // The element above, out of a shadow tree when there is no higher one inside it.
  function outOf(node) {
    return node.parentElement || node.getRootNode().host || null;
  }
  function isOtherField(part, own) {
    if (part === own || own.contains(part)) return false;
    // A dropdown with its search box belongs to the field it drops from.
    if (part.closest(OWN_DROPDOWN)) return false;
    if (part.matches('input:not([type="hidden"]), select, textarea')) return true;
    return Boolean(part.shadowRoot && findAll(part.shadowRoot, CONTROLS).length);
  }
  // The words before a field in the box that holds no other field: a heading of a
  // section names nothing.
  function wordsBefore(own) {
    var at = own;
    while (at) {
      var box = at.parentElement || at.getRootNode();
      if (box === document) return '';
      var parts = Array.prototype.slice.call(box.querySelectorAll('*'));
      var isShared = parts.some(function (part) {
        // What was climbed out of holds this very field.
        return isOtherField(part, at);
      });
      if (isShared || (box.matches && box.matches(profile().root))) return '';
      for (var prev = at.previousElementSibling; prev; prev = prev.previousElementSibling) {
        var said = tidy(deepText(prev));
        // A heading names the field only when it asks; a section's title does not.
        if (prev.matches('h1, h2, h3, h4') && !/[?*]\s*$/.test(said)) said = '';
        if (said) return said;
      }
      // A shadow root is left through its host.
      at = box.host || box;
    }
    return '';
  }
  // Words found beside a field may be only a part of what is asked: nothing is
  // agreed to or signed on them. A tick is never named this way.
  function componentLabel(node, kind) {
    if (!profile().deep || kind === 'checkbox') return { label: '', isBorrowed: false };
    var chain = componentOf(node);
    var own = namedByComponent(chain);
    // Anything not said by the field itself may be a part of what is asked.
    var beside = own ? '' : namedByHolder(chain) || wordsBefore(chain[chain.length - 1]);
    return { label: own || beside, isBorrowed: Boolean(beside) };
  }
  // What stands around a field nobody names: element and attribute names only,
  // and the tags of what is drawn before it.
  function around(node) {
    var chain = componentOf(node);
    var said = [];
    for (var at = chain[chain.length - 1]; at && said.length < AROUND_LEVELS; at = outOf(at)) {
      var names = Array.prototype.map.call(at.attributes, function (one) {
        return one.name;
      });
      var before = [];
      for (var prev = at.previousElementSibling; prev; prev = prev.previousElementSibling) {
        before.push(prev.tagName.toLowerCase());
      }
      var shape = [at.tagName.toLowerCase()].concat(names).join('.');
      said.push(before.length > 0 ? shape + '<' + before.slice(0, 3).join(',') : shape);
    }
    return said;
  }
  // Where the page itself got its questions from: paths of its own requests.
  function sources() {
    if (!window.performance || !performance.getEntriesByType) return [];
    return performance
      .getEntriesByType('resource')
      .filter(function (entry) {
        return /fetch|xmlhttprequest/.test(entry.initiatorType);
      })
      .map(function (entry) {
        return new URL(entry.name, location.href).pathname;
      })
      .filter(function (path, index, all) {
        return /question|screening|configuration|oneclick/i.test(path) && all.indexOf(path) === index;
      })
      .slice(0, 5);
  }
  function ownLabel(node) {
    var forLabel = labelFor(node);
    var seen = plain(forLabel) || plain(node.closest('label')) || plain(nearLabel(node));
    // What is ticked is what the candidate can read, not a caption for screen readers.
    var named = byIds(node.getAttribute('aria-labelledby'), node);
    if (node.type === 'checkbox' && seen) {
      if (/\*\s*$/.test(node.getAttribute('aria-label') || '') && !/\*/.test(seen)) seen += ' *';
      if (!named || seen.indexOf(named) >= 0) return seen;
      return named.indexOf(seen) >= 0 ? named : seen + ' ' + named;
    }
    return named || node.getAttribute('aria-label') || seen;
  }
  function isUploaded(node) {
    var known = profile().uploaded;
    return Boolean(known && node.matches(known) && !node.disabled && node.value);
  }
  // The address a board keeps in place of the file it has taken.
  function uploadedFor(form, id) {
    var known = profile().uploaded;
    if (!known) return null;
    return (
      Array.prototype.slice.call(form.querySelectorAll(known)).filter(function (node) {
        return node.id === id && isUploaded(node);
      })[0] || null
    );
  }
  // A field that only filters the list beside it; the choice stands next to it.
  function isListInput(node) {
    return Boolean(profile().list && node.matches(profile().list));
  }
  function kindOf(node) {
    if (isUploaded(node)) return 'file';
    if (node.tagName === 'SELECT') return 'select';
    if (node.tagName === 'TEXTAREA') return 'textarea';
    if (node.matches(SUGGESTED) || isListInput(node)) return 'combobox';
    if (profile().plainText && node.matches(profile().plainText)) return 'text';
    if (node.getAttribute('role') === 'combobox' || node.tagName === 'BUTTON') return 'combobox';
    var type = (node.getAttribute('type') || 'text').toLowerCase();
    return [
      'file',
      'checkbox',
      'radio',
      'email',
      'tel',
      'url',
      'number',
      'range',
      'date',
      'password',
    ].indexOf(type) >= 0
      ? type
      : 'text';
  }
  // Ashby names a question by its block when the field itself has no name.
  function pathKey(node) {
    var block = blockOf(node);
    var path = block && block.getAttribute('data-field-path');
    return path ? 'path:' + path : '';
  }
  // The block names a nameless field only while it is the block's one field.
  function soleKey(node) {
    var block = blockOf(node);
    var fields = block && block.querySelectorAll('input:not([type="hidden"]), select, textarea');
    return fields && fields.length === 1 ? pathKey(node) : '';
  }
  function keyOf(node, kind) {
    if (profile().keyed) return profile().keyed(node);
    if (kind === 'checkbox_group' && profile().named) {
      return groupName(node) && 'name:' + groupName(node);
    }
    if (yesNoOf(node) || (kind === 'checkbox_group' && profile().groupChecks)) {
      return pathKey(node);
    }
    var name = nameOf(node);
    if ((kind === 'radio' || kind === 'checkbox_group') && name) return 'name:' + name;
    // Generated ids change on every load of the page.
    if (name && (profile().byName || /radix|^:|:$/.test(node.id))) return 'name:' + name;
    if (!name && GENERATED_ID.test(node.id)) return 'label:' + ownLabel(node).slice(0, 120);
    if (node.id) return 'id:' + node.id;
    return name ? 'name:' + name : soleKey(node);
  }
  function isRequired(node, label) {
    var group = groupOf(node);
    return (
      isMarked(node) ||
      saysRequired(blockOf(node) || labelFor(node)) ||
      node.required ||
      node.getAttribute('aria-required') === 'true' ||
      Boolean(group && group.getAttribute('aria-required') === 'true') ||
      /^\s*[*✱]|[*✱]\s*$/.test(label)
    );
  }
  function isMarked(node) {
    var mark = profile().mark;
    var place = blockOf(node) || labelFor(node);
    return Boolean(mark && place && (place.matches(mark) || place.querySelector(mark)));
  }
  function saysRequired(place) {
    var words = profile().markText && place && place.querySelector(profile().markText);
    return /\(required\)\s*$/i.test(text(words));
  }
  // A field the page can do without, or one that depends on an answer not given yet.
  function leftOut(node) {
    var known = profile();
    if (isImporter(node)) return true;
    if (known.statement && node.matches(known.statement) && tooLong(node)) return true;
    if (known.onlyRequired && node.closest(known.onlyRequired)) {
      return !(blockOf(node) && isMarked(node)) || Boolean(known.resumeFirst && fromResume(node));
    }
    if (!known.waits || !node.closest(known.waits) || node.matches(known.waitsFor)) return false;
    return !(window.__oqAtsChosen || {})[known.waitsFor];
  }
  // The file input that hands the file to the page to read, where the form has
  // another one of the same name that only attaches it.
  function isImporter(node) {
    var known = profile().importer;
    if (!known || !node.id || !node.closest(known)) return false;
    return document.querySelectorAll('[id="' + node.id + '"]').length > 1;
  }
  // Past jobs wait for the resume, or for a page filled without one; then only
  // what it did not say is asked, and a field once asked stays asked.
  function fromResume(node) {
    window.__oqAtsPast = window.__oqAtsPast || {};
    if (window.__oqAtsPast[node.id]) return false;
    var file = document.querySelector(profile().resumeFirst);
    var waiting = file && !isHeld('id:' + file.id) && !window.__oqAtsFilled;
    if (node.value || waiting) return true;
    window.__oqAtsPast[node.id] = true;
    return false;
  }
  // Every control the form asks for, whether or not the candidate can see it.
  function wanted(form) {
    return findAll(form, CONTROLS).filter(function (node) {
      var type = (node.getAttribute('type') || '').toLowerCase();
      return (
        (SKIPPED_TYPES.indexOf(type) < 0 ||
          (node.tagName === 'BUTTON' && Boolean(profile().menuButtons))) &&
        !node.disabled &&
        !node.matches(CODE_INPUTS) &&
        !(profile().skip && up(node, profile().skip)) &&
        !/^(g-recaptcha|h-captcha)-response/.test(node.id + node.name) &&
        !(node.tagName === 'DIV' && node.querySelector('input')) &&
        !(kindOf(node) === 'combobox' && CALLING_CODE.test(ownLabel(node))) &&
        !LEAVE_BLANK.test(ownLabel(node)) &&
        !leftOut(node)
      );
    });
  }
  // While a form is being read its fields are found once, for every question.
  var found = null;
  // The same controls before hidden ones are left out: words beside a tick end at the next one.
  var walked = [];
  function controls(form) {
    return found || wanted(form).filter(isOffered);
  }
  function isOffered(node) {
    var type = (node.getAttribute('type') || '').toLowerCase();
    if (node.getAttribute('aria-hidden') === 'true' && !isBoxed(node, type)) return false;
    return reachable(node, type);
  }
  // Workable hides the radio from readers: the box around it is the control.
  function isBoxed(node, type) {
    if (type !== 'radio' && type !== 'checkbox') return false;
    var box = node.closest('[role="radio"], [role="checkbox"]');
    return Boolean(box && box.getAttribute('aria-hidden') !== 'true' && shown(box));
  }
  // Required questions that were not read and nothing explains. A hidden field
  // under the name of one that was read is its double.
  function droppedKeys(form, all, offered, read) {
    var taken = offered.map(nameOf).filter(Boolean);
    return all
      .filter(function (node) {
        return (
          offered.indexOf(node) < 0 &&
          taken.indexOf(nameOf(node)) < 0 &&
          isRequired(node, ownLabel(node))
        );
      })
      .map(function (node) {
        return keyOf(node, fieldKind(form, node));
      })
      .filter(function (key, index, keys) {
        return key && !read[key] && keys.indexOf(key) === index;
      });
  }
  // A styled file, radio or checkbox may itself be unpainted inside a painted question.
  function reachable(node, type) {
    if (shown(node) || isUploaded(node)) return true;
    // The narrow-screen twin of a list that is already on the page.
    if (node.tagName === 'SELECT' && node.closest('div').querySelector('[role="combobox"]')) {
      return false;
    }
    var styled = ['file', 'radio', 'checkbox'].indexOf(type) >= 0 || node.tagName === 'SELECT';
    if (!styled) return false;
    return Boolean(node.parentElement && shown(node.parentElement));
  }
  function yesNoOf(node) {
    return node.closest('.ashby-application-form-input-yesno');
  }
  function yesNoButtons(node) {
    return Array.prototype.slice.call(yesNoOf(node).querySelectorAll('button[data-option]'));
  }
  // The checkboxes that answer one question together, or just the node itself.
  function checksOf(form, node) {
    var block = profile().groupChecks ? blockOf(node) : null;
    return controls(form).filter(function (other) {
      if (kindOf(other) !== 'checkbox') return false;
      if (block) return blockOf(other) === block;
      return other === node || Boolean(node.name && other.name === node.name);
    });
  }
  function fieldKind(form, node) {
    var kind = kindOf(node);
    if (kind !== 'checkbox') return kind;
    if (yesNoOf(node)) return 'radio';
    return checksOf(form, node).length > 1 ? 'checkbox_group' : kind;
  }
  function choices(nodes) {
    var values = nodes.map(function (node) {
      return node.value;
    });
    var distinct = values.every(function (value, index) {
      return value && values.indexOf(value) === index;
    });
    return nodes.map(function (node) {
      var label = ownLabel(node);
      return { node: node, value: distinct && nodes.length > 1 ? node.value : label, label: label };
    });
  }
  function bare(list) {
    return list.map(function (choice) {
      return { value: choice.value, label: choice.label };
    });
  }
  function picked(list) {
    return list
      .filter(function (choice) {
        return choice.node.checked;
      })
      .map(function (choice) {
        return choice.value;
      });
  }
  // Several documents behind one tick: the first link does not speak for the rest.
  function referred(node, name) {
    var ids = (node.getAttribute(name) || '').split(/\s+/).filter(Boolean);
    return ids.map(function (id) {
      return byId(node, id);
    });
  }
  function visibleControls(box) {
    return walked.filter(function (control) {
      return box.contains(control) && painted(control);
    }).length;
  }
  // A field nobody can see parts nothing on the page from the tick above it.
  function painted(control) {
    if (control.type === 'hidden') return false;
    var styled = ['file', 'radio', 'checkbox'].indexOf(control.type) >= 0;
    if (styled) {
      return shown(control) || Boolean(control.parentElement && shown(control.parentElement));
    }
    var at = control.getBoundingClientRect();
    var isAway = at.right + window.scrollX < 0 || at.bottom + window.scrollY < 0;
    var isSpeck = at.width > 0 && at.width <= 1 && at.height <= 1;
    var isClear = getComputedStyle(control).visibility === 'hidden';
    return shown(control) && !isAway && !isSpeck && !isClear;
  }
  // What stands beside the tick up to the next field: a document named there counts too.
  function besideTick(node) {
    var inner = boxOfTick(node);
    return [inner].concat(
      neighbours(inner, 'previousElementSibling'),
      neighbours(inner, 'nextElementSibling'),
    );
  }
  // The largest box that holds this tick and no other field.
  function boxOfTick(node) {
    var inner = node.closest('label') || node;
    var box = inner.parentElement;
    var isWindow = function (at) {
      return at.matches('[role="dialog"], [aria-modal="true"]');
    };
    // What lies behind a window says nothing about the tick in it.
    while (box && box.tagName !== 'FORM' && box !== document.body && !isWindow(inner) && visibleControls(box) === 1) {
      inner = box;
      box = inner.parentElement;
    }
    return inner;
  }
  function neighbours(node, side) {
    var found = [];
    for (var next = node[side]; next && !holdsControl(next); next = next[side]) found.push(next);
    return found;
  }
  function holdsControl(node) {
    return visibleControls(node) > 0;
  }
  // A box without a frame of its own is seen when the box around it is.
  function isRead(node) {
    var at = node;
    while (at && !shown(at) && getComputedStyle(at).display === 'contents') at = at.parentElement;
    return Boolean(at && shown(at));
  }
  // The words the candidate reads under this root, past those already in the label.
  function wordsIn(root, holders, take) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var words = [];
    for (var at = walker.nextNode(); at; at = walker.nextNode()) {
      var parent = at.parentElement;
      var isOwn = holders.some(function (holder) {
        return holder.contains(at);
      });
      if (isOwn || !parent || !isRead(parent) || parent.closest(SILENT) || !take(at)) continue;
      words.push(at.nodeValue);
    }
    return words;
  }
  // The same up to the next field or the sending button, loose text between the boxes included.
  function wordsAlong(inner, side, holders) {
    var words = [];
    for (var next = inner[side]; next; next = next[side]) {
      if (next.nodeType === 3) words.push(next.nodeValue);
      if (next.nodeType !== 1) continue;
      if (holdsControl(next) || holdsSending(next)) break;
      var found = wordsIn(next, holders, Boolean);
      words = side === 'previousSibling' ? found.concat(words) : words.concat(found);
    }
    return words;
  }
  function holdsSending(node) {
    var buttons = Array.prototype.slice.call(node.querySelectorAll('button, input'));
    return buttons.concat(node).some(function (button) {
      var isButton = button.matches('button, input[type="submit"], input[type="button"]');
      if (!isButton || !shown(button)) return false;
      return button.getAttribute('type') === 'submit' || SEND_TEXT.test(caption(button));
    });
  }
  function joined(words) {
    return words.join(' ').replace(/\s+/g, ' ').trim();
  }
  function addsNothing(words) {
    return NEUTRAL_NOTE.test(joined(words)) || words.every(function (part) {
      return NEUTRAL_NOTE.test(part.replace(/\s+/g, ' '));
    });
  }
  // Words as they are compared: without marks, punctuation and case.
  function bareWords(words) {
    return words
      .replace(/\((?:required|mandatory|обязательно)\)/gi, ' ')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .toLowerCase();
  }
  // A board repeats the title and the text of a tick above it: said once is enough.
  // A short part stays beside new words, where it may belong to their sentence.
  function unsaid(parts, label) {
    var said = ' ' + bareWords(label) + ' ';
    var isSaid = function (part) {
      var own = bareWords(part);
      return !own || said.indexOf(' ' + own + ' ') >= 0;
    };
    if (parts.every(isSaid)) return [];
    return parts.filter(function (part) {
      return !isSaid(part) || bareWords(part).split(' ').length < 3;
    });
  }
  // What the page adds to a tick outside its label: any words that are not a neutral note
  // may widen what is agreed to, so they are read out on both sides.
  function addedToTick(node, label) {
    var labels = Array.prototype.slice.call(document.querySelectorAll('label[for]')).filter(function (one) {
      return node.id && one.htmlFor === node.id;
    });
    var main = [labelFor(node), node.closest('label'), nearLabel(node)].filter(function (one) {
      return one && plain(one);
    })[0];
    var holders = referred(node, 'aria-labelledby').concat(main).filter(Boolean);
    var inner = boxOfTick(node);
    var follows = function (at) {
      return [node].concat(holders).some(function (one) {
        return Boolean(one.compareDocumentPosition(at) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
    };
    var apart = labels
      .concat(referred(node, 'aria-describedby'))
      .filter(function (one) {
        return one && one !== main && !inner.contains(one);
      })
      .map(function (one) {
        return wordsIn(one, holders, Boolean);
      });
    var after = [
      wordsIn(inner, holders, follows),
      wordsAlong(inner, 'nextSibling', holders),
    ].concat(apart);
    var before = [
      wordsAlong(inner, 'previousSibling', holders),
      wordsIn(inner, holders, function (at) {
        return !follows(at);
      }),
    ].map(function (parts) {
      return unsaid(parts, label);
    });
    return after
      .filter(function (words) {
        return !addsNothing(words);
      })
      .map(joined)
      .concat(
        before
          .filter(function (words) {
            return !addsNothing(words);
          })
          .map(joined),
      )
      .filter(function (words) {
        return label.indexOf(words) < 0;
      })
      .map(function (words) {
        return ' ' + words.slice(0, LABEL_MAX);
      })
      .join('');
  }
  function linksOf(node, isOwn) {
    var named = referred(node, 'aria-labelledby');
    var own = [node.closest('label'), labelFor(node)].concat(named);
    // A neighbour speaks for the tick only when the tick has no words of its own.
    var near = isOwn && own.some(Boolean) ? null : nearLabel(node);
    var beside = isOwn ? [] : referred(node, 'aria-describedby').concat(besideTick(node));
    return own
      .concat(near, beside)
      .reduce(function (all, holder) {
        if (!holder) return all;
        var around = holder.closest('a[href]');
        return all.concat(
          around || [],
          Array.prototype.slice.call(holder.querySelectorAll('a[href]')),
        );
      }, []);
  }
  // Every address that stands at a tick or at a question with choices, the question's title included.
  function addressesAt(node, kind) {
    var isChoice = ['radio', 'select', 'combobox'].indexOf(kind) >= 0;
    if (!isChoice && kind !== 'checkbox') return [];
    // The title of a question may stand in its group, its block, or apart from both.
    var group = isChoice ? groupOf(node) : null;
    var places = isChoice ? [group, blockOf(node), titleAbove(node)] : [];
    var around = places
      .concat(group ? referred(group, 'aria-labelledby') : [])
      .filter(Boolean)
      .reduce(function (all, place) {
        return all.concat(place.closest('a[href]') || [], Array.prototype.slice.call(place.querySelectorAll('a[href]')));
      }, []);
    return linksOf(node).concat(around).map(function (link) {
      return link.href;
    });
  }
  // The documents a tick names, to be opened by the candidate before agreeing.
  function anchorsOf(node) {
    if (node.matches(DAYFORCE_AGREE)) {
      var named = ownLabel(node).replace(/^i agree to (the )?/i, '');
      return [{ url: linkOf(node), text: named }];
    }
    var seen = {};
    return linksOf(node, true).reduce(function (all, link) {
      var words = text(link);
      if (!words || seen[link.href]) return all;
      seen[link.href] = true;
      return all.concat({ url: link.href, text: words });
    }, []);
  }
  function hasManyLinks(node) {
    var links = linksOf(node);
    return links.some(function (link) {
      return link.href !== links[0].href;
    });
  }
  function linkOf(node) {
    // The employer's statement has an open page of its own.
    if (node.matches(DAYFORCE_AGREE)) {
      return location.origin + location.pathname.split('/jobs/')[0] + '/clientPrivacyPolicy';
    }
    var link = linksOf(node, true)[0];
    return link ? link.href : null;
  }
  function optionsOf(node, kind, form) {
    if (kind === 'checkbox_group') return bare(choices(checksOf(form, node)));
    if (kind === 'radio' && yesNoOf(node)) {
      return yesNoButtons(node).map(function (button) {
        return { value: text(button), label: text(button) };
      });
    }
    if (kind === 'select') {
      return Array.prototype.slice.call(node.options).map(function (option) {
        return { value: option.value, label: text(option) };
      });
    }
    if (kind === 'radio') {
      return bare(choices(radios(form, node.name)));
    }
    return [];
  }
  function radios(form, name) {
    return Array.prototype.slice
      .call(findAll(form, 'input[type="radio"]'))
      .filter(function (radio) {
        return radio.name === name;
      });
  }
  function caption(button) {
    var host = profile().deep && button.getRootNode().host;
    return (
      text(button) ||
      (host && text(host)) ||
      button.value ||
      button.getAttribute('aria-label') ||
      ''
    );
  }
  // The button beside a file takes the file away; it never sends the form.
  function besideFile(button) {
    if (button.matches('[data-dz-remove]')) return true;
    if (button.getAttribute('type') === 'submit') return false;
    return Object.keys(heldFiles()).some(function (key) {
      var held = heldFiles()[key];
      var place = held.places.filter(function (candidate) {
        return candidate.isConnected && shows(candidate, held.name);
      })[0];
      return Boolean(place && place.contains(button));
    });
  }
  function ofAnotherForm(form, button) {
    var own = form.tagName === 'FORM' ? form : form.closest('form');
    return Boolean(own && button.form && button.form !== own);
  }
  function submitButtons(form) {
    var known = profile().submit;
    if (profile().deep) return footerButtons(form, known);
    var found = known
      ? findAll(document, known)
      : form.querySelectorAll('button[type="submit"], input[type="submit"], button:not([type])');
    var marked = sendingAmong(form, found);
    if (marked.length || profile().root) return marked;
    var plainButtons = form.querySelectorAll('button[type="button"], input[type="button"]');
    return sendingAmong(form, plainButtons).filter(function (button) {
      return SEND_TEXT.test(caption(button));
    });
  }
  function sendingAmong(form, found) {
    return Array.prototype.slice.call(found).filter(function (button) {
      var label = caption(button);
      return (
        shown(button) &&
        !ofAnotherForm(form, button) &&
        !besideFile(button) &&
        // Without a word on it an untyped button cannot be the sending one.
        (button.getAttribute('type') || label) &&
        button.getAttribute('role') !== 'combobox' &&
        button.getAttribute('aria-haspopup') !== 'listbox' &&
        !NEXT_TEXT.test(label) &&
        !BACK_TEXT.test(label)
      );
    });
  }
  // A button drawn inside the shadow tree of its named holder.
  function footerButtons(form, holder) {
    return findAll(form, 'button').filter(function (button) {
      return shown(button) && up(button, holder);
    });
  }
  function nextButtons(form) {
    if (profile().next) return footerButtons(form, profile().next);
    return Array.prototype.slice
      .call(form.querySelectorAll('button, input[type="submit"], input[type="button"]'))
      .filter(function (button) {
        return shown(button) && NEXT_TEXT.test(caption(button));
      });
  }
  // The board refused the press and says in words that a check must be passed.
  // The legal line about the check stands on the page before the press as well.
  var CHECK_TEXT = /captcha/i;
  // «Verifying reCAPTCHA…» is the board at work, not a request to the candidate.
  var CHECK_ASKS =
    /complet|solve|resubmit|try again|verify (?:that )?you|required|invalid|fail|incorrect|vervollst|lösen|bestätig|erneut|réessa|résol|resuelv|resolv|пройдите|подтвердите|решите|заполните|повторите/i;
  var CHECK_NOTICE = /protected by|privacy policy|terms of service/i;
  var CHECK_MAX = 300;
  function checkRequests() {
    var asking = visible('p, div, span, li, strong, label, [role="alert"]').filter(function (node) {
      var words = text(node);
      return (
        words.length <= CHECK_MAX &&
        CHECK_TEXT.test(words) &&
        CHECK_ASKS.test(words) &&
        !CHECK_NOTICE.test(words)
      );
    });
    return asking.filter(function (node) {
      return !asking.some(function (other) {
        return other !== node && node.contains(other);
      });
    });
  }
  function checkAsked() {
    var before = window.__oqAtsChecks;
    if (!before) return null;
    return (
      checkRequests().filter(function (node) {
        return before.indexOf(text(node)) < 0;
      })[0] || null
    );
  }
  // Check frames are parked off screen until they ask something.
  function captcha() {
    return Array.prototype.slice
      .call(document.querySelectorAll(CAPTCHA_FRAMES))
      .some(function (frame) {
        var parked = frame.getBoundingClientRect().bottom + window.scrollY < 0;
        return shown(frame) && !parked && getComputedStyle(frame).visibility !== 'hidden';
      });
  }

  function codeInput() {
    return Array.prototype.slice.call(document.querySelectorAll(CODE_INPUTS)).filter(shown)[0];
  }
  function showAsked() {
    var input = codeInput();
    var asked = input ? null : checkAsked();
    if (asked) {
      asked.scrollIntoView({ block: 'center' });
      return { state: 'shown' };
    }
    if (!input) return { state: 'none' };
    input.scrollIntoView({ block: 'center' });
    input.focus();
    return { state: 'shown' };
  }
  // The window goes to the candidate. If our button was never pressed, theirs
  // will be: what the page shows before it is noted now, once.
  function showCode() {
    var seen = showAsked();
    var form = window.__oqAtsSubmitted || window.__oqAtsHanded ? null : findForm();
    if (!form) return seen;
    window.__oqAtsHanded = true;
    return Object.assign(seen, beforePress(form));
  }
  function beforePress(form) {
    var marked = keysOf(form, invalidNodes(form));
    var counted = Boolean(window.gtmFormSubmissionData);
    window.__oqAtsChecks = checkRequests().map(text);
    watchAnswer();
    return { invalidBefore: marked, countedBefore: counted };
  }

  // Writes the code the candidate typed in the app; the press is a step of its own,
  // once the board has taken the last sign.
  function codeFill() {
    window.__oqAtsCodeArmed = false;
    if (!inPlace()) return { state: 'off_target' };
    if (captcha()) return { state: 'captcha' };
    var cells = visible(CODE_CELLS);
    if (cells.length !== ARG.code.length) return { state: 'code_missing' };
    cells.forEach(function (cell) {
      setText(cell, '');
    });
    cells.forEach(function (cell, index) {
      setText(cell, ARG.code.charAt(index));
    });
    var held = visible(CODE_CELLS)
      .map(function (cell) {
        return cell.value;
      })
      .join('');
    if (held !== ARG.code) return { state: 'code_refused' };
    window.__oqAtsCodeArmed = true;
    return { state: 'filled' };
  }
  function codeButton() {
    var form = findForm();
    var buttons = form ? submitButtons(form) : [];
    return buttons.length === 1 ? buttons[0] : null;
  }
  function isOff(button) {
    return button.disabled || button.getAttribute('aria-disabled') === 'true';
  }
  function codeSubmit() {
    if (!inPlace()) return { state: 'off_target' };
    if (captcha()) return { state: 'captcha' };
    if (!window.__oqAtsCodeArmed) return { state: 'code_missing' };
    var button = codeButton();
    if (!button) return { state: 'submit_ambiguous' };
    if (isOff(button)) return { state: 'submit_disabled' };
    window.__oqAtsCodeArmed = false;
    button.click();
    return { state: 'clicked' };
  }
  // The board clears its mark at the press and sets it again with a refusal; an
  // expired code also turns the button off.
  function codeAnswer() {
    var marked = visible(CODE_CELLS).some(function (cell) {
      return cell.getAttribute('aria-invalid') === 'true';
    });
    if (!marked) return 'pending';
    var button = codeButton();
    return button && isOff(button) ? 'code_expired' : 'code_wrong';
  }

  // The board's own number of the question: its open page names the same one.
  function questionNumber(form, node, asked) {
    var group = /^candidate\[answers_attributes\]\[\d{1,3}\]/.exec(nameOf(node) || '');
    var holder = group && form.querySelector('input[name="' + group[0] + '[question_id]"]');
    var number = holder && /^\d{1,20}$/.test(holder.value) ? holder.value : null;
    if (!number || asked[number]) return null;
    asked[number] = true;
    return number;
  }
  function readFields(form) {
    var seen = {};
    var fields = [];
    var asked = {};
    var unkeyed = 0;
    // Finding the controls is the slow part of a long form: once for both uses.
    var all = wanted(form);
    var offered = all.filter(isOffered);
    found = offered;
    walked = all;
    offered.forEach(function (node) {
      var kind = fieldKind(form, node);
      var key = keyOf(node, kind);
      if (!key) {
        unkeyed += 1;
        return;
      }
      if (seen[key]) return;
      seen[key] = true;
      var grouped =
        (kind === 'file' && !profile().ownFileLabel) ||
        kind === 'radio' ||
        kind === 'checkbox_group';
      var label =
        (grouped && groupLabel(node)) ||
        (kind !== 'checkbox' && blockTitle(node)) ||
        ownLabel(node) ||
        groupLabel(node);
      var borrowed = label ? null : componentLabel(node, kind);
      if (borrowed) label = borrowed.label;
      if (profile().full) label = profile().full(node, kind, label);
      if (profile().letter && node.matches(profile().letter)) label = 'Cover Letter';
      var added = kind === 'checkbox' ? addedToTick(node, label) : '';
      // Dayforce puts the whole policy by its tick: the label stays the tick's own, the rest
      // only says that the candidate has something to read.
      var isApart = Boolean(added) && node.matches(DAYFORCE_AGREE);
      fields.push({
        key: key,
        label:
          label.replace(/^\s*[*✱]\s*|\s*[*✱]\s*$/g, '') +
          (isApart ? '' : added),
        kind: kind,
        role: node.getAttribute('role'),
        required: isRequired(node, label) || sendsDefault(node, kind),
        autocomplete: node.getAttribute('autocomplete'),
        placeholder: node.getAttribute('placeholder'),
        options: optionsOf(node, kind, form),
        accept: kind === 'file' ? node.getAttribute('accept') : null,
        limits: limitsOf(node, kind),
        link: kind === 'checkbox' ? linkOf(node) : null,
        manyLinks: kind === 'checkbox' && hasManyLinks(node),
        links: addressesAt(node, kind),
        anchors: kind === 'checkbox' ? anchorsOf(node) : [],
        unread: isApart || Boolean(borrowed && borrowed.isBorrowed),
        question: questionNumber(form, node, asked),
      });
      if (!label && profile().deep) {
        fields[fields.length - 1].around = around(node);
        fields[fields.length - 1].parts = partsOf(node);
      }
    });
    var lost = droppedKeys(form, all, offered, seen);
    found = null;
    return { fields: fields, unkeyed: unkeyed + lost.length, lost: lost };
  }
  // The press that only shows the form: BambooHR and Zoho Recruit keep it back.
  // The buttons that open a form drawn on the job's own page.
  function openers() {
    var path = location.pathname;
    var found = function (selector) {
      return Array.prototype.slice.call(document.querySelectorAll(selector)).filter(shown);
    };
    // Zoho words its button as the company likes, in its language; the class is its own.
    if (/(^|\.)zohorecruit\.[a-z.]+$/.test(location.hostname) && /^\/jobs\/[^/]+\/\d+/.test(path)) {
      return found('button.cw-aply-job-action');
    }
    var bamboo = /^\/careers\/\d+\/?$/.test(path);
    if (!bamboo || !document.querySelector('[data-fabric-component]')) return [];
    return found('button, a, [role="button"]').filter(function (button) {
      return /^apply for this job$/i.test(text(button));
    });
  }
  function openForm() {
    if (!inPlace() || window.__oqAtsOpened) return;
    var opener = openers();
    // The page repeats the same button at its top and bottom.
    if (opener.length === 0) return;
    window.__oqAtsOpened = true;
    opener[0].click();
  }
  // The page draws its file fields after its scripts have come.
  function drawn(form) {
    var known = profile().uploader;
    if (!known) return true;
    return Array.prototype.slice.call(form.querySelectorAll(known)).every(function (box) {
      return box.querySelector('input[type="file"]') || box.querySelector(profile().uploaded);
    });
  }
  // The page's title, the heading just above the form and the form's own words.
  function isGeneral(form) {
    var above = Array.prototype.slice
      .call(document.querySelectorAll('h1, h2, h3'))
      .filter(function (head) {
        return Boolean(head.compareDocumentPosition(form) & 4);
      })
      .slice(-1);
    return Array.prototype.slice
      .call(document.querySelectorAll('h1'))
      .concat(above, findAll(form, 'h1, h2, h3, h4, legend, button, input[type="submit"]'))
      .some(function (node) {
        return GENERAL_TEXT.test(text(node) || node.value || '');
      });
  }
  // On an employer's own page a form that takes no resume is a search or a
  // subscription, and one that takes any resume is not this vacancy's.
  function foreign(form) {
    if (!ARG || !ARG.generic) return false;
    if (isGeneral(form)) return true;
    return !profile().root && findAll(form, 'input[type="file"]').length === 0;
  }
  var CLOSED_TEXT =
    /^(?:(?:sorry, )?(?:this|the) (?:job|position|role|vacancy|posting|job posting)(?: you(?:’|')re looking for| you are looking for)? (?:is |has |was )?(?:now )?(?:closed|expired|been (?:filled|closed)|filled|no longer (?:available|open|active|accepting applications))|job (?:is )?no longer available|вакансия (?:закрыта|снята|в архиве))[.!]?$/i;
  // A page that refuses the visitor can say this too: it takes a second sign.
  var NOT_FOUND_TEXT = /^(?:(?:job|vacancy) not found|вакансия не найдена)[.!]?$/i;
  // The board itself answers: it links to its own list of jobs above this one.
  function linksToList() {
    return Array.prototype.slice.call(document.querySelectorAll('a[href]')).some(function (link) {
      var list = link.pathname.replace(/\/+$/, '');
      return (
        link.host === location.host && list !== '' && location.pathname.indexOf(list + '/') === 0
      );
    });
  }
  // WebKit does not tell a page its own answer, so the same address is asked
  // once more; the next read finds the answer. A redirect or a refusal is none.
  function pageStatus() {
    var asked = window.__oqPageStatus;
    if (typeof fetch !== 'function') return 0;
    if (!asked || asked.url !== location.href) {
      asked = window.__oqPageStatus = { url: location.href, status: 0 };
      fetch(location.href, { redirect: 'manual', headers: { Accept: 'text/html' } }).then(
        function (answer) {
          asked.status = answer.status;
          asked.check = Boolean(answer.headers) && answer.headers.get('cf-mitigated') === 'challenge';
        },
        function () {},
      );
    }
    return asked.status;
  }
  // The board itself says that the vacancy is over: its answer or its heading.
  // A refusal, a check and a page that only has no form are not this.
  function vacancyClosed() {
    if (document.readyState !== 'complete' || captcha()) return false;
    var status = pageStatus();
    if (status === 404 || status === 410) return true;
    if (status >= 400) return false;
    var notFound = status === 200 && linksToList();
    return Array.prototype.slice
      .call(document.querySelectorAll('h1, h2'))
      .filter(shown)
      .map(text)
      .concat(document.title.trim())
      .some(function (words) {
        return CLOSED_TEXT.test(words) || (notFound && NOT_FOUND_TEXT.test(words));
      });
  }
  // The site answered, but refused this visitor: by its code, or by a page of
  // refusal some boards send with a plain 200. It says nothing of the vacancy.
  var REFUSED_TEXT =
    /^(?:403 forbidden|access denied|attention required! \| cloudflare|service temporarily unavailable|access is not authorized from your current location)[.!]?$/i;
  function refused() {
    if (document.readyState !== 'complete' || captcha()) return false;
    var status = pageStatus();
    // Cloudflare's check passes by itself or by the candidate: it is not a refusal.
    // Its words follow the visitor's language, so its own marks are read.
    if (window._cf_chl_opt || (window.__oqPageStatus || {}).check) return false;
    if (status === 403 || status === 429 || status === 451 || status >= 500) return true;
    return Array.prototype.slice
      .call(document.querySelectorAll('h1'))
      .filter(shown)
      .map(text)
      .concat(document.title.trim())
      .some(function (words) {
        return REFUSED_TEXT.test(words);
      });
  }
  function missing() {
    if (document.querySelector('input[type="password"]')) return 'account_required';
    return vacancyClosed() ? 'vacancy_closed' : 'form_missing';
  }
  // A field the page keeps folded until its own link is pressed.
  function reveal() {
    var link = profile().reveal && document.querySelector(profile().reveal);
    var file = link && document.querySelector('input[type="file"]');
    if (file && !shown(file.parentElement)) link.click();
  }
  function read() {
    reveal();
    var offered = declineOffer();
    var form = findForm();
    var base = {
      host: location.hostname,
      path: location.pathname,
      captcha: captcha(),
      loaded: document.readyState === 'complete',
    };
    if (!form) {
      openForm();
      base.state = missing();
      base.refused = base.state === 'form_missing' && refused();
      return base;
    }
    if (foreign(form)) {
      base.state = form.querySelector('input[type="password"]') ? 'account_required' : missing();
      base.refused = base.state === 'form_missing' && refused();
      return base;
    }
    var result = readFields(form);
    var buttons = submitButtons(form);
    base.state = form.querySelector('input[type="password"]') ? 'account_required' : 'ready';
    if (!drawn(form) || offered) base.state = 'loading';
    base.offer = offered;
    base.fields = result.fields;
    base.unkeyed = result.unkeyed;
    base.lost = result.lost;
    base.submitButtons = buttons.length;
    base.submitLabel = buttons.length === 1 ? caption(buttons[0]) : '';
    base.step = nextButtons(form).length > 0 ? 'next' : 'submit';
    var isUnnamed = result.fields.some(function (field) {
      return field.around;
    });
    if (isUnnamed) base.sources = sources();
    base.signature = signature(form);
    return base;
  }
  function signature(form) {
    return (
      location.pathname +
      '|' +
      readFields(form)
        .fields.map(function (field) {
          return field.key;
        })
        .join('|')
    );
  }

  function byName(form, name) {
    var node = document.getElementById(name);
    if (node && isImporter(node)) {
      node = Array.prototype.slice
        .call(document.querySelectorAll('[id="' + name + '"]'))
        .filter(function (twin) {
          return !isImporter(twin);
        })[0];
    }
    return node || renumbered(form, name);
  }
  // A page that rebuilt its past jobs may draw them under other numbers: the n-th
  // asked for and not found takes the n-th found and not asked for, and never a
  // job asked for under its own number.
  function renumbered(form, name) {
    var past = /^(.*History_)(\d+)(_.*)$/.exec(name);
    if (!past) return null;
    function numberOf(id) {
      var at = /^(.*History_)(\d+)(_.*)$/.exec(id);
      return at && at[1] === past[1] && at[3] === past[3] ? Number(at[2]) : null;
    }
    var asked = (window.__oqAtsKeys || [])
      .map(function (key) {
        return numberOf(key.slice(key.indexOf(':') + 1));
      })
      .filter(function (number) {
        return number !== null;
      });
    // Not `controls`: a past job waiting for the resume is left out of those.
    var drawn = Array.prototype.slice
      .call(form.querySelectorAll('input, select, textarea'))
      .filter(function (node) {
        return numberOf(node.id) !== null;
      });
    var free = drawn
      .filter(function (node) {
        return asked.indexOf(numberOf(node.id)) < 0;
      })
      .sort(function (a, b) {
        return numberOf(a.id) - numberOf(b.id);
      });
    var lost = asked
      .filter(function (number) {
        return !drawn.some(function (node) {
          return numberOf(node.id) === number;
        });
      })
      .sort(function (a, b) {
        return a - b;
      });
    return free[lost.indexOf(Number(past[2]))] || null;
  }
  function nodeFor(form, key) {
    var name = key.slice(key.indexOf(':') + 1);
    if (key.indexOf('id:') === 0 && profile().deep) {
      return (
        controls(form).filter(function (candidate) {
          return candidate.id === name;
        })[0] || null
      );
    }
    var uploaded = key.indexOf('id:') === 0 && uploadedFor(form, name);
    if (uploaded) return uploaded;
    if (key.indexOf('id:') === 0) {
      var node = byName(form, name);
      return node && form.contains(node) ? node : null;
    }
    return (
      controls(form).filter(function (candidate) {
        if (key.indexOf('path:') === 0) {
          var block = blockOf(candidate);
          return Boolean(block) && block.getAttribute('data-field-path') === name;
        }
        if (profile().named && kindOf(candidate) === 'checkbox' && blockOf(candidate)) {
          if (groupName(candidate) === name) return true;
        }
        if (/^(label|key):/.test(key)) return keyOf(candidate, kindOf(candidate)) === key;
        return nameOf(candidate) === name;
      })[0] || null
    );
  }
  function valueOf(form, node) {
    var kind = fieldKind(form, node);
    if (isTagInput(node)) return tagsOf(node).join(', ');
    if (kind === 'checkbox_group') return picked(choices(checksOf(form, node))).join('\n');
    if (kind === 'radio' && yesNoOf(node)) {
      return yesNoButtons(node)
        .filter(function (button) {
          return button.getAttribute('aria-pressed') === 'true';
        })
        .map(text)
        .join('');
    }
    if (kind === 'checkbox') return node.checked ? 'true' : 'false';
    if (kind === 'radio') {
      return picked(choices(radios(form, node.name)))[0] || '';
    }
    if (isUploaded(node)) return node.value.split('/').pop().slice(-200);
    if (kind === 'file') {
      var file = node.files && node.files[0];
      return file ? file.name + ':' + file.size : '';
    }
    if (kind === 'combobox' && (profile().hint || isListInput(node))) {
      var chosen = isListInput(node)
        ? node.closest(profile().listBox).querySelector(profile().listValue)
        : node.querySelector('.rw-input') || node;
      var words = text(chosen) || node.value || '';
      return profile().hint && profile().hint.test(words) ? '' : words;
    }
    if (kind === 'combobox') {
      var shell = node.closest('[class*="select__control"]');
      if (shell) {
        return text(shell.querySelector('[class*="single-value"], [class*="multi-value__label"]'));
      }
      return node.tagName === 'INPUT' ? node.value : text(node);
    }
    return node.value;
  }
  function snapshot() {
    var form = findForm();
    if (!form) return { state: 'form_missing', values: {} };
    var values = {};
    readFields(form).fields.forEach(function (field) {
      var node = nodeFor(form, field.key);
      if (node) values[field.key] = valueOf(form, node);
    });
    // A field the page renumbered is still the one the app asked to fill.
    (window.__oqAtsKeys || []).forEach(function (key) {
      var node = values[key] === undefined ? nodeFor(form, key) : null;
      if (node) values[key] = valueOf(form, node);
    });
    Object.keys(heldFiles()).forEach(function (key) {
      if (!values[key] && isHeld(key)) values[key] = heldFiles()[key].value;
    });
    return { state: 'ready', values: values };
  }

  function fire(node, type) {
    node.dispatchEvent(new Event(type, { bubbles: true }));
  }
  // A date written the way the field itself spells it.
  function dateFor(node, value) {
    var date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    var mask = [node.value, node.placeholder].filter(function (hint) {
      return hint && /[mdy]/i.test(hint) && DATE_MASK.test(hint);
    })[0];
    if (!date || !mask) return value;
    return mask
      .toLowerCase()
      .replace('yyyy', date[1])
      .replace('mm', date[2])
      .replace('dd', date[3]);
  }
  function setText(node, text) {
    var value = dateFor(node, text);
    var proto =
      node.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(node, value);
    fire(node, 'input');
    fire(node, 'change');
    fire(node, 'blur');
    if (profile().leaves && node.matches(profile().leaves)) fire(node, 'focusout');
  }
  function numberOr(text, otherwise) {
    return text !== null && text !== '' && isFinite(Number(text)) ? Number(text) : otherwise;
  }
  // The bounds a number field states; a slider has some even when it states none.
  function limitsOf(node, kind) {
    if (kind !== 'number' && kind !== 'range') return null;
    var slider = kind === 'range';
    var step = node.getAttribute('step');
    var given = numberOr(step, 1);
    return {
      min: numberOr(node.getAttribute('min'), slider ? 0 : null),
      max: numberOr(node.getAttribute('max'), slider ? 100 : null),
      step: step === 'any' || given <= 0 ? null : given,
      unit: (node.getAttribute('data-unit') || '').trim().slice(0, 20) || null,
    };
  }
  // The page sends a number of its own unless the candidate gives one: a slider
  // always stands somewhere, a number field may come filled in.
  function sendsDefault(node, kind) {
    return kind === 'range' || (kind === 'number' && Boolean(node.getAttribute('value')));
  }
  // A slider moves a value it cannot hold to one it can: the field is left as it
  // was unless it holds exactly the answer.
  function setNumber(node, value) {
    if (!/^-?\d+(\.\d+)?$/.test(value)) return 'value_refused';
    var limits = limitsOf(node, kindOf(node));
    var number = Number(value);
    if (limits.min !== null && number < limits.min) return 'value_refused';
    if (limits.max !== null && number > limits.max) return 'value_refused';
    var steps = limits.step ? (number - (limits.min || 0)) / limits.step : 0;
    if (Math.abs(steps - Math.round(steps)) > 1e-6) return 'value_refused';
    setText(node, value);
    return node.value !== '' && Number(node.value) === number ? 'set' : 'value_refused';
  }
  function setSelect(node, value) {
    var options = Array.prototype.slice.call(node.options);
    var option =
      options.filter(function (candidate) {
        return candidate.value === value || text(candidate) === value;
      })[0] || exactly(options, value);
    if (!option) return 'option_missing';
    node.value = option.value;
    fire(node, 'input');
    fire(node, 'change');
    return 'set';
  }
  function setFile(node, file) {
    try {
      var binary = atob(file.base64);
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      var transfer = new DataTransfer();
      transfer.items.add(new File([bytes], file.name, { type: file.type }));
      node.files = transfer.files;
      fire(node, 'input');
      fire(node, 'change');
      return node.files.length === 1 && node.files[0].size === bytes.length
        ? 'set'
        : 'file_not_attached';
    } catch (_) {
      return 'file_not_attached';
    }
  }
  // A file already taken makes room for the new one.
  async function emptyFile(form, node) {
    var box = isUploaded(node) && node.closest('.dz-preview, [data-controller]');
    var button = box && box.querySelector(profile().unload);
    if (!button) return isUploaded(node) ? null : node;
    var id = node.id;
    button.click();
    for (var attempt = 0; attempt < MENU_TRIES; attempt += 1) {
      await wait(MENU_WAIT_MS);
      var fresh = uploadedFor(form, id) ? null : document.getElementById(id);
      if (fresh && fresh.type === 'file' && !fresh.disabled) return fresh;
    }
    return null;
  }
  async function setUpload(form, node, file) {
    var id = node.id;
    var input = await emptyFile(form, node);
    if (!input) return 'file_not_attached';
    var result = setFile(input, file);
    // The board may have swapped the field while it was being set.
    if (result !== 'set' && input.isConnected) return result;
    for (var attempt = 0; attempt < UPLOAD_TRIES; attempt += 1) {
      if (uploadedFor(form, id)) {
        await wait(MENU_WAIT_MS);
        return 'set';
      }
      await wait(UPLOAD_WAIT_MS);
    }
    return 'upload_failed';
  }
  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }
  function menuOptions(node) {
    if (node.matches(SUGGESTED)) {
      return Array.prototype.slice.call(node.parentNode.querySelectorAll(SUGGESTION)).filter(shown);
    }
    if (isListInput(node)) {
      var own = node.closest(profile().listBox).getAttribute('aria-owns');
      var rows = byId(node, own || node.getAttribute('aria-controls'));
      if (rows && profile().listMenu) rows = rows.closest(profile().listMenu);
      return rows ? findAll(rows, profile().listRows).filter(shown) : [];
    }
    var menuId = node.getAttribute('aria-controls') || node.getAttribute('aria-owns');
    var scope =
      (menuId && byId(node, menuId)) ||
      node.closest('.select-shell, .select, .react-select') ||
      document;
    var skipped = profile().notRow;
    return Array.prototype.slice
      .call(findAll(scope, '[role="option"], [class*="select__option"]'))
      .filter(function (row) {
        return shown(row) && !(skipped && up(row, skipped));
      });
  }
  function press(node) {
    ['mousedown', 'mouseup'].forEach(function (type) {
      node.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
    });
    node.click();
  }
  // A page in an unfocused window moves its focus without telling its own scripts.
  function focusOn(node) {
    var told = false;
    var heard = function () {
      told = true;
    };
    node.addEventListener('focus', heard);
    if (node.focus) node.focus();
    node.removeEventListener('focus', heard);
    if (told || document.hasFocus()) return;
    node.dispatchEvent(new FocusEvent('focus'));
    node.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  }
  function openMenu(node) {
    // Paylocity's list stays shut when the focus and the press come together.
    if (isListInput(node)) return press(node);
    focusOn(node);
    var control = node.closest('[class*="select__control"]');
    if (!control) return press(node);
    // Some boards open the list on the press, others on its release.
    ['mousedown', 'mouseup'].forEach(function (type) {
      control.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
    });
  }
  function typeInto(node, value) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(node, value);
    fire(node, 'input');
    if (node.matches(SUGGESTED)) {
      node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Unidentified', bubbles: true }));
    }
  }
  function closeMenu(node) {
    node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fire(node, 'blur');
    if (node.blur) node.blur();
    if (!document.hasFocus()) {
      node.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    }
  }
  async function menuFor(node, query) {
    // This list narrows a moment after the typing: rows still as they were say nothing.
    var stale = query && isListInput(node) ? menuOptions(node).map(text).join('\n') : null;
    if (query && node.tagName === 'INPUT') typeInto(node, query);
    var before = -1;
    var tries = query && node.matches(SUGGESTED) ? SUGGESTED_TRIES : MENU_TRIES;
    for (var attempt = 0; attempt < tries; attempt += 1) {
      await wait(MENU_WAIT_MS);
      var found = menuOptions(node);
      var narrowed = stale === null || found.map(text).join('\n') !== stale;
      if (narrowed && found.length > 0 && found.length === before) return found;
      before = found.length;
    }
    return menuOptions(node);
  }
  // Exactly the named option; a near match is the candidate's choice, not ours.
  // Boards spell a soft sign as an apostrophe or drop it.
  function softless(words) {
    return words.toLowerCase().replace(/[\u0027\u2019\u02bc\u0060\u044c]/g, '').trim();
  }
  function exactly(options, value) {
    var alike = options.filter(function (option) {
      return softless(text(option)) === softless(value);
    });
    var named = [value.trim().toLowerCase()].concat(otherNames(value)).reduce(function (match, name) {
      return (
        match ||
        options.filter(function (option) {
          return text(option).toLowerCase() === name;
        })[0]
      );
    }, undefined);
    return named || (alike.length === 1 ? alike[0] : undefined);
  }
  async function setCombobox(node, value) {
    openMenu(node);
    var options = await menuFor(node, '');
    var match = exactly(options, value);
    // A place search may answer to the town alone, not to the whole row.
    var queries =
      node.tagName === 'INPUT' ? [value, value.split(',')[0].trim()].concat(otherNames(value)) : [];
    for (var i = 0; !match && i < queries.length; i += 1) {
      if (i && queries[i] === queries[0]) break;
      options = await menuFor(node, queries[i]);
      match = exactly(options, value);
    }
    if (!match) {
      if (node.tagName === 'INPUT') typeInto(node, '');
      closeMenu(node);
      return options.length === 0 ? 'menu_missing' : 'option_missing';
    }
    press(match);
    await wait(isListInput(node) ? MENU_WAIT_MS : 0);
    if (profile().waitsFor && node.matches(profile().waitsFor)) {
      window.__oqAtsChosen = Object.assign({}, window.__oqAtsChosen, {
        [profile().waitsFor]: true,
      });
    }
    return 'set';
  }
  // A long list draws only the rows in view: it is rolled to its end.
  async function rolled(node, seen) {
    var until = Date.now() + LIST_BUDGET_MS;
    var first = menuOptions(node)[0];
    var box = first && first.closest(profile().listRoll);
    var labels = seen;
    for (var before = -1; box && box.scrollTop !== before && labels.length < MAX_OPTIONS;) {
      // A list cut short would offer only its beginning: it is asked as a line instead.
      if (Date.now() >= until) return [];
      before = box.scrollTop;
      box.scrollTop = before + box.clientHeight;
      fire(box, 'scroll');
      await wait(ROLL_WAIT_MS);
      labels = menuOptions(node)
        .map(text)
        .reduce(function (list, label) {
          return list.indexOf(label) < 0 ? list.concat(label) : list;
        }, labels);
    }
    return labels;
  }
  async function readMenu(node, query) {
    openMenu(node);
    var found = (await menuFor(node, query)).map(text);
    if (isListInput(node)) found = await rolled(node, found);
    var labels = found.slice(0, MAX_OPTIONS).filter(function (label) {
      return !(profile().hint && profile().hint.test(label));
    });
    if (query && node.tagName === 'INPUT') typeInto(node, '');
    closeMenu(node);
    await wait(0);
    return labels.filter(Boolean).map(function (label) {
      return { value: label, label: label };
    });
  }
  // ARG.requests: [{ key, query }]. Reading a list picks nothing in it.
  function options() {
    var form = findForm();
    if (!form) return { state: 'form_missing' };
    var job = { done: false, results: {} };
    window.__oqAtsJob = job;
    (async function () {
      for (var i = 0; i < ARG.requests.length; i += 1) {
        var request = ARG.requests[i];
        var node = nodeFor(form, request.key);
        try {
          job.results[request.key] =
            node && kindOf(node) === 'combobox' ? await readMenu(node, request.query || '') : [];
        } catch (_) {
          job.results[request.key] = [];
        }
      }
      job.done = true;
    })();
    return { state: 'started' };
  }
  function setChecks(form, node, value) {
    var wanted = value.split('\n').filter(Boolean);
    var list = choices(checksOf(form, node));
    var known = wanted.every(function (item) {
      return list.some(function (choice) {
        return choice.value === item || choice.label === item;
      });
    });
    if (!known) return 'option_missing';
    list.forEach(function (choice) {
      var on = wanted.indexOf(choice.value) >= 0 || wanted.indexOf(choice.label) >= 0;
      if (choice.node.checked !== on) choice.node.click();
    });
    return 'set';
  }
  function setYesNo(node, value) {
    var button = yesNoButtons(node).filter(function (candidate) {
      return text(candidate) === value;
    })[0];
    if (!button) return 'option_missing';
    if (button.getAttribute('aria-pressed') !== 'true') button.click();
    return 'set';
  }
  function isTagInput(node) {
    return Boolean(profile().tags && node.matches(profile().tags));
  }
  function tagsOf(node) {
    var row = blockOf(node);
    var tags = row ? row.querySelectorAll(profile().tagNames) : [];
    return Array.prototype.slice.call(tags).map(text);
  }
  // One tag for one word of the answer, typed and confirmed with Enter.
  async function setTags(node, value) {
    var words = value.split(/[,;\n]/);
    var wanted = words.map(trimmed).filter(Boolean);
    for (var i = 0; i < wanted.length; i += 1) {
      if (tagsOf(node).indexOf(wanted[i]) >= 0) continue;
      focusOn(node);
      typeInto(node, wanted[i]);
      // The list takes Enter only a moment after the typing.
      await wait(TAG_WAIT_MS);
      ['keydown', 'keyup'].forEach(function (type) {
        node.dispatchEvent(
          new KeyboardEvent(type, { key: 'Enter', keyCode: 13, which: 13, bubbles: true }),
        );
      });
      await wait(TAG_WAIT_MS);
    }
    var added = tagsOf(node);
    return wanted.every(function (name) {
      return added.indexOf(name) >= 0;
    })
      ? 'set'
      : 'option_missing';
  }
  function trimmed(words) {
    return words.trim();
  }
  async function setOne(form, entry) {
    var node = nodeFor(form, entry.key);
    if (!node) return 'field_missing';
    var kind = fieldKind(form, node);
    if (isTagInput(node)) return setTags(node, entry.value);
    if (kind === 'checkbox_group') return setChecks(form, node, entry.value);
    if (kind === 'radio' && yesNoOf(node)) return setYesNo(node, entry.value);
    if (kind === 'file' && entry.file && profile().uploaded) {
      return setUpload(form, node, entry.file);
    }
    if (kind === 'file') return entry.file ? setFile(node, entry.file) : 'file_missing';
    if (kind === 'checkbox') {
      if (node.checked !== (entry.value === 'true')) node.click();
      return 'set';
    }
    if (kind === 'radio') {
      var choice = choices(radios(form, node.name)).filter(function (candidate) {
        return candidate.value === entry.value || candidate.label === entry.value;
      })[0];
      var radio = choice && choice.node;
      if (!radio) return 'option_missing';
      if (!radio.checked) radio.click();
      return 'set';
    }
    if (kind === 'select') return setSelect(node, entry.value);
    if (kind === 'combobox') return setCombobox(node, entry.value);
    if (kind === 'number' || kind === 'range') return setNumber(node, entry.value);
    setText(node, entry.value);
    return 'set';
  }
  // Files the board took away from their fields: it shows the name in the field's place.
  function heldFiles() {
    window.__oqAtsHeld = window.__oqAtsHeld || {};
    return window.__oqAtsHeld;
  }
  function placesOf(node) {
    var places = [];
    for (var at = node; at && places.length < HELD_LEVELS;) {
      at = at.parentNode || at.host;
      if (!at || at === document.body || at.tagName === 'FORM') break;
      if (at.nodeType === 1) places.push(at);
    }
    return places;
  }
  function shows(place, name) {
    if (place.textContent.indexOf(name) >= 0) return true;
    if (!profile().deep) return false;
    return [place].concat(Array.prototype.slice.call(findAll(place, '*'))).some(function (node) {
      return node.shadowRoot && node.shadowRoot.textContent.indexOf(name) >= 0;
    });
  }
  function isHeld(key) {
    var held = heldFiles()[key];
    return Boolean(
      held &&
      held.places.some(function (place) {
        return (
          place.isConnected &&
          shows(place, held.name) &&
          !place.querySelector(
            '[role="progressbar"], [aria-busy="true"], .ant-upload-list-item-error',
          )
        );
      }),
    );
  }
  async function settledFile(form, entry, places, result) {
    if (profile().uploaded || ['set', 'file_not_attached'].indexOf(result) < 0) return result;
    var value = entry.file.name + ':' + atob(entry.file.base64).length;
    if (places.length > 0) {
      heldFiles()[entry.key] = { name: entry.file.name, value: value, places: places };
    }
    var kept = 0;
    for (var turn = 0; turn < HELD_TURNS; turn += 1) {
      var node = nodeFor(form, entry.key);
      kept = node && kindOf(node) === 'file' && valueOf(form, node) === value ? kept + 1 : 0;
      var busy = profile().busy && document.querySelector(profile().busy);
      if (!busy && (kept > 5 || (kept === 0 && isHeld(entry.key)))) return 'set';
      await wait(HELD_WAIT_MS);
    }
    delete heldFiles()[entry.key];
    return 'file_not_attached';
  }
  async function setEntry(form, entry) {
    var node = entry.file ? nodeFor(form, entry.key) : null;
    var held = entry.file && !node && isHeld(entry.key) && heldFiles()[entry.key];
    if (held) {
      var same = held.value === entry.file.name + ':' + atob(entry.file.base64).length;
      return same ? 'set' : 'file_not_attached';
    }
    var parser = node && profile().parser && document.querySelector(profile().parser);
    if (parser && parser.checked) parser.click();
    var places = node ? placesOf(node) : [];
    var target = entry.file ? null : nodeFor(form, entry.key);
    var slow = Boolean(target && profile().waits && target.closest(profile().waits));
    var result = await setOne(form, entry);
    if (slow) await wait(ADDRESS_WAIT_MS);
    return node && kindOf(node) === 'file' ? settledFile(form, entry, places, result) : result;
  }
  // `written`: what each field held right after it was filled. It lives as long
  // as the filling does: the page keeps no copy of the candidate's answers.
  async function fillOne(form, entry, results, written) {
    try {
      results[entry.key] = await setEntry(form, entry);
      var node = nodeFor(form, entry.key);
      if (node && !entry.file) written[entry.key] = valueOf(form, node);
    } catch (_) {
      results[entry.key] = 'fill_failed';
    }
  }
  function picture() {
    var form = findForm();
    return (form ? controls(form) : [])
      .map(function (node) {
        return node.id + '=' + node.value;
      })
      .join('|');
  }
  async function calm() {
    var last = '';
    for (var turn = 0, same = 0; turn < CALM_TURNS && same < CALM_SAME; turn += 1) {
      await wait(HELD_WAIT_MS);
      var now = picture();
      var busy = profile().busy && document.querySelector(profile().busy);
      same = now === last && !busy ? same + 1 : 0;
      last = now;
    }
  }
  // The section of past jobs as it stands: what is drawn, never what is typed in it.
  function historySection() {
    var history = profile().history;
    var box = history && visible(history.box)[0];
    if (!box) return null;
    var buttons = Array.prototype.slice.call(box.querySelectorAll('button')).filter(shown);
    var ids = Array.prototype.slice
      .call(box.querySelectorAll('[test-id]'))
      .map(function (node) {
        return node.getAttribute('test-id');
      })
      .filter(function (id, index, all) {
        return all.indexOf(id) === index;
      })
      .slice(0, SECTION_IDS);
    return {
      buttons: buttons,
      cards: buttons.filter(function (button) {
        return history.card.test(button.getAttribute('aria-label') || '');
      }),
      fields: Array.prototype.slice.call(box.querySelectorAll('input, select, textarea')),
      ids: ids,
    };
  }
  function pastAsked() {
    var history = profile().history;
    return ARG.entries.filter(function (entry) {
      return history && history.key.test(entry.key);
    });
  }
  // An empty section offers only to add: anything else there is left alone.
  async function openHistory() {
    var section = pastAsked().length > 0 && historySection();
    if (!section || section.fields.length > 0 || section.buttons.length !== 1) return;
    if (text(section.buttons[0]).toLowerCase() !== profile().history.add) return;
    section.buttons[0].click();
    await calm();
  }
  // One record's card: the widest box that holds its button alone.
  function cardBox(button, cards) {
    var node = button;
    while (
      node.parentElement &&
      cards.filter(function (other) {
        return node.parentElement.contains(other);
      }).length === 1 &&
      !node.parentElement.matches(profile().history.box)
    ) {
      node = node.parentElement;
    }
    return node;
  }
  function plainWords(value) {
    return value.replace(/\s+/g, ' ').trim().toLowerCase();
  }
  // Whole lines of a card and their parts between its separators: a title inside
  // a longer one is another title.
  function cardTexts(card) {
    var walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    var texts = [];
    for (var node = walker.nextNode(); node; node = walker.nextNode()) {
      var whole = plainWords(node.nodeValue);
      if (whole) texts.push(whole);
    }
    return texts;
  }
  // Dates in the order written: the first starts the job, the second ends it.
  function datesIn(value) {
    var found = [];
    value.replace(CARD_DATE, function (all, name, year, first, second, slashed, iso, month, bare) {
      if (name) found.push({ year: +year, month: MONTH_NAMES.indexOf(name) + 1 });
      else if (slashed) found.push({ year: +slashed, month: +first > 12 ? +second : +first });
      else if (iso) found.push({ year: +iso, month: +month });
      else found.push({ year: +bare, month: 0 });
      return all;
    });
    return found;
  }
  function isOnCard(entry, card) {
    var value = plainWords(entry.value);
    if (!value) return true;
    var at = /Start/.test(entry.key) ? 0 : /End/.test(entry.key) ? 1 : -1;
    if (at >= 0) {
      var asked = datesIn(value)[0];
      var shownAt = card.dates[at];
      if (!asked || !shownAt || asked.year !== shownAt.year) return false;
      return !asked.month || !shownAt.month || asked.month === shownAt.month;
    }
    if (/_isCurrent$/.test(entry.key)) return (value === 'true') === CARD_NOW.test(card.words);
    return card.lines.indexOf(value) >= 0;
  }
  // A field counts as written only when the card of its job shows that very value:
  // the page reads the resume its own way, and a job read wrong is not the candidate's.
  function noteCards(results) {
    var section = pastAsked().length > 0 && historySection();
    if (!section) return null;
    var key = profile().history.key;
    var cards = section.cards.map(function (button) {
      var box = cardBox(button, section.cards);
      var texts = cardTexts(box);
      // Apart, not glued: «Acme» and «Mar 2020» of two elements stay two words.
      var words = texts.join(' ');
      var lines = texts.concat(
        texts.reduce(function (parts, one) {
          return parts.concat(one.split(CARD_PARTS));
        }, []),
      );
      return { words: words, lines: lines, dates: datesIn(words) };
    });
    var free = cards.slice();
    var jobs = {};
    pastAsked().forEach(function (entry) {
      var number = key.exec(entry.key)[1];
      jobs[number] = (jobs[number] || []).concat([entry]);
    });
    Object.keys(jobs).forEach(function (number) {
      var named = jobs[number].filter(function (entry) {
        return profile().history.named.test(entry.key) && entry.value.trim();
      });
      var place = free.findIndex(function (card) {
        return named.every(function (entry) {
          return isOnCard(entry, card);
        });
      });
      if (named.length < 2 || place < 0) return;
      var card = free.splice(place, 1)[0];
      jobs[number].forEach(function (entry) {
        if (results[entry.key] === 'field_missing' && isOnCard(entry, card)) {
          results[entry.key] = 'on_card';
        }
      });
    });
    return {
      cards: section.cards.length,
      buttons: section.buttons.length,
      fields: section.fields.length,
      dates: cards.reduce(function (sum, card) {
        return sum + card.dates.length;
      }, 0),
      ids: section.ids,
    };
  }
  // A page that reads the resume writes itself over: the file goes first, the
  // rest once it keeps still, and what it took away is written once more.
  async function fillAll(form, results) {
    var rebuilds = Boolean(profile().resumeFirst);
    var files = ARG.entries.filter(function (entry) {
      return rebuilds && entry.file;
    });
    var rest = ARG.entries.filter(function (entry) {
      return files.indexOf(entry) < 0;
    });
    var written = {};
    window.__oqAtsKeys = ARG.entries.map(function (entry) {
      return entry.key;
    });
    for (var i = 0; i < files.length; i += 1) await fillOne(form, files[i], results, written);
    if (files.length > 0) await calm();
    await openHistory();
    for (var j = 0; j < rest.length; j += 1) await fillOne(form, rest[j], results, written);
    if (!rebuilds || rest.length === 0) return;
    await calm();
    for (var k = 0; k < rest.length; k += 1) {
      var node = nodeFor(form, rest[k].key);
      var isKept = node && valueOf(form, node) === written[rest[k].key];
      if (results[rest[k].key] !== 'set' || !isKept) {
        await fillOne(form, rest[k], results, written);
      }
    }
  }
  function fill() {
    var form = findForm();
    if (!form) return { state: 'form_missing' };
    var job = { done: false, results: {} };
    window.__oqAtsJob = job;
    (async function () {
      await fillAll(form, job.results);
      job.section = noteCards(job.results);
      window.__oqAtsFilled = true;
      job.done = true;
    })();
    return { state: 'started' };
  }
  function job() {
    var current = window.__oqAtsJob;
    return current
      ? { done: current.done, results: current.results, section: current.section }
      : { done: false, missing: true };
  }

  function invalidNodes(form) {
    var marked = Array.prototype.slice.call(findAll(form, '[aria-invalid="true"]'));
    var block = profile().invalid;
    if (!block) return marked;
    return controls(form).filter(function (node) {
      return marked.indexOf(node) >= 0 || Boolean(node.closest(block));
    });
  }
  function keysOf(form, nodes) {
    return nodes
      .map(function (node) {
        return keyOf(node, fieldKind(form, node));
      })
      .filter(Boolean);
  }
  function invalidKeys(form) {
    return keysOf(form, invalidNodes(form).filter(shown));
  }
  // The page may have changed its own address since the app last looked.
  function inPlace() {
    var path = ARG && ARG.path ? ARG.path.replace(/\/+$/, '') : '';
    return Boolean(
      path &&
      ARG.hosts.indexOf(location.hostname) >= 0 &&
      location.protocol === 'https:' &&
      (location.pathname === path || location.pathname.indexOf(path + '/') === 0) &&
      sameQuery(),
    );
  }
  // Where the address names the vacancy by parameters, each keeps its one value.
  function sameQuery() {
    var wanted = (ARG && ARG.query) || {};
    var held = new URLSearchParams(location.search);
    return Object.keys(wanted).every(function (key) {
      var values = held.getAll(key);
      return values.length === 1 && values[0] === wanted[key];
    });
  }
  // A board's application leaves only for the board's hosts, never for an
  // address the page put on its form or button. An employer's own form sends it
  // where the form says, never in the clear.
  function staysHome(form, button) {
    var holder = button.form || form;
    var action = button.getAttribute('formaction') || holder.getAttribute('action');
    if (!action) return true;
    var to = new URL(action, document.baseURI);
    // A form sent by the page's own script names no address of its own.
    if (ARG.generic) return to.protocol === 'https:' || to.protocol === 'javascript:';
    return to.protocol === 'https:' && ARG.hosts.indexOf(to.hostname) >= 0;
  }
  // Moves to the next page of the form; never the button that sends it.
  function next() {
    if (!inPlace()) return { state: 'off_target' };
    var form = findForm();
    if (!form) return { state: 'form_missing' };
    if (captcha()) return { state: 'captcha' };
    var buttons = nextButtons(form);
    if (buttons.length !== 1) return { state: 'next_ambiguous', count: buttons.length };
    if (buttons[0].disabled || buttons[0].getAttribute('aria-disabled') === 'true') {
      return { state: 'next_disabled' };
    }
    var from = signature(form);
    buttons[0].click();
    return { state: 'clicked', signature: from };
  }
  function moved() {
    var form = findForm();
    if (captcha()) return { state: 'captcha' };
    if (!form) return { state: 'pending' };
    var now = read();
    var changed = Boolean(now.signature) && now.signature !== ARG.signature;
    var grown = changed && onlyGrew(ARG.signature, now.signature);
    if (changed && !grown) return { state: 'moved', form: now };
    var keys = invalidKeys(form);
    if (keys.length > 0) return { state: 'invalid', keys: keys };
    return grown ? { state: 'grown', form: now } : { state: 'pending' };
  }
  // Every field of the page is still there, at the same address: more was added
  // to it, or the old page has not left yet.
  function onlyGrew(before, now) {
    var was = before.split('|');
    var is = now.split('|');
    return (
      was[0] === is[0] &&
      was.slice(1).every(function (key) {
        return is.indexOf(key, 1) >= 0;
      })
    );
  }

  function submit() {
    if (!inPlace()) return { state: 'off_target' };
    if (window.__oqAtsSubmitted) return { state: 'already_submitted' };
    var form = findForm();
    if (!form) return { state: 'form_missing' };
    if (captcha()) return { state: 'captcha' };
    // The board checks that a person sends the form: the last press is the candidate's.
    if (profile().byHand) return { state: 'captcha' };
    if (profile().handsOver && profile().handsOver()) return { state: 'captcha' };
    var buttons = submitButtons(form);
    // A page that still offers «Next» is not the last one.
    if (nextButtons(form).length > 0) return { state: 'submit_ambiguous', count: buttons.length };
    if (buttons.length !== 1) return { state: 'submit_ambiguous', count: buttons.length };
    if (buttons[0].disabled || buttons[0].getAttribute('aria-disabled') === 'true') {
      return { state: 'submit_disabled' };
    }
    if (!staysHome(form, buttons[0])) return { state: 'off_target' };
    var before = beforePress(form);
    window.__oqAtsSubmitted = true;
    buttons[0].click();
    return Object.assign({ state: 'clicked' }, before);
  }
  function visible(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector)).filter(shown);
  }
  // Takes room on the page and can be read: a message kept ready unseen is neither.
  function seen(selector) {
    return visible(selector).filter(function (node) {
      var style = window.getComputedStyle(node);
      return style.visibility !== 'hidden' && style.opacity !== '0';
    });
  }
  // Signs a board itself draws or sends after it took the application. Only
  // BambooHR has none but its words.
  var THANKS = {
    ashby: function () {
      return (
        visible('.ashby-application-form-success-container').length > 0 &&
        visible(
          '.ashby-application-form-failure-container, .ashby-application-form-blocked-application-container',
        ).length === 0
      );
    },
    workable: function () {
      return (
        visible('[data-ui="successful-submit"]').length > 0 &&
        !document.querySelector('form[data-ui="application-form"]')
      );
    },
    // The server answered the press with success and a new heading stands where
    // the form was. Words alone may be an error drawn in the same frame.
    teamtailor: function () {
      if (window.__oqAtsAnswer !== true) return false;
      if (document.querySelector('form#job-application-form, .turbo-frame-error')) return false;
      var before = window.__oqAtsHeads || [];
      return visible('h1, h2, h3').some(function (head) {
        return text(head) !== '' && before.indexOf(text(head)) < 0;
      });
    },
    // Its thank-you page names the sent application for the site's counters;
    // the name must be absent at the press.
    pinpoint: function () {
      return (
        ARG.countedBefore === false &&
        Boolean(window.gtmFormSubmissionData) &&
        !document.querySelector('form#application-form')
      );
    },
    // The words change with the page's language; the tick in the form's place does not.
    manatal: function (form) {
      return !form && seen('.text-center > p.font-weight-bold + .fa.fa-check').length > 0;
    },
    zoho: function () {
      return seen('#thanks-message').length > 0;
    },
    bamboohr: function (form) {
      if (form) return false;
      return visible('h2').some(function (head) {
        var said = head.nextElementSibling;
        return (
          text(head) === 'Thank You' &&
          Boolean(said) &&
          shown(said) &&
          text(said) === 'Your application was submitted successfully'
        );
      });
    },
  };
  // What the page shows before the press and how its server answers it.
  function watchAnswer() {
    window.__oqAtsHeads = visible('h1, h2, h3').map(text);
    window.__oqAtsAnswer = null;
    document.addEventListener('turbo:submit-end', function (event) {
      var sent = event.detail && event.detail.formSubmission;
      var form = (sent && sent.formElement) || event.target;
      if (form && form.id === 'job-application-form') {
        window.__oqAtsAnswer = event.detail.success === true;
      }
    });
  }
  function thanked(form) {
    var sign = ARG && THANKS[ARG.thanks];
    var here = location.pathname.replace(/\/+$/, '');
    return Boolean(sign) && (ARG.thanksPaths || []).indexOf(here) >= 0 && sign(form);
  }
  // The page of the sent application: its own address, no form left and a heading
  // of its own. The cookie notice over it is a dialog and says nothing either way.
  function sentPage() {
    var base = ARG && ARG.sentBase;
    if (!base || document.readyState === 'loading') return false;
    var here = location.pathname.replace(/\/+$/, '');
    if (here.indexOf(base) !== 0 || !/^[\w-]{6,}$/.test(here.slice(base.length))) return false;
    if (document.querySelector('form#job-application-form, input[type="file"], .turbo-frame-error'))
      return false;
    return visible('h1, h2, h3').some(function (head) {
      return text(head) !== '' && !head.closest('dialog, [role="dialog"]');
    });
  }
  function outcome() {
    var confirmPath = ARG && ARG.confirmationPath;
    var here = location.pathname.replace(/\/+$/, '');
    if (confirmPath && here === confirmPath) return { state: 'confirmed', path: location.pathname };
    var form = findForm();
    if (sentPage() || thanked(form)) return { state: 'confirmed', path: location.pathname };
    if (captcha() || checkAsked()) return { state: 'captcha' };
    if (codeInput() && !(ARG && ARG.codeSent)) return { state: 'code' };
    if (codeInput() && codeAnswer() !== 'pending') return { state: codeAnswer() };
    if (form) {
      // A mark older than the press is not the board's answer to it.
      var before = (ARG && ARG.invalidBefore) || [];
      var invalid = keysOf(form, invalidNodes(form)).filter(function (key) {
        return before.indexOf(key) < 0;
      });
      if (invalid.length > 0) return { state: 'invalid', keys: invalid };
    }
    return { state: 'pending' };
  }

  var ops = {
    read: read,
    snapshot: snapshot,
    fill: fill,
    job: job,
    options: options,
    next: next,
    moved: moved,
    submit: submit,
    show_code: showCode,
    code_fill: codeFill,
    code_submit: codeSubmit,
    outcome: outcome,
  };
  try {
    return JSON.stringify(ops[OP] ? ops[OP]() : { state: 'unknown_op' });
  } catch (_) {
    return JSON.stringify({ state: 'script_failed' });
  }
})();
