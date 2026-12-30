import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const SCRIPT = readFileSync(join(__dirname, 'linkedin_easy_apply.js'), 'utf8');
const JOB = 'https://www.linkedin.com/jobs/view/4487891415/';

const ACT = {
  fields: [
    { key: 'phone', value: '+7 965 193 6059' },
    { key: 'city', value: 'Москва' },
    { key: 'years', skill: 'Team Management', value: '14' },
    { key: 'right', value: 'Нет' },
    { key: 'visa', value: 'Да' },
  ],
  answers: [{ text: 'Why this role?', value: 'Fits my experience.' }],
};

const FORM = `
<button aria-label="Easy Apply to IT Director" id="open">Easy Apply</button>
<div role="dialog" id="dialog" hidden>
  <section id="s1">
    <label for="ph">Mobile phone number</label><input id="ph" required>
    <label for="ct">City</label><input id="ct" required value="Dubai">
    <button aria-label="Continue to next step" id="n1">Next</button>
  </section>
  <section id="s2" hidden>
    <label for="yr">How many years of work experience do you have with Team Management?</label>
    <input id="yr" type="text" required>
    <fieldset><legend>Are you legally authorized to work in United Arab Emirates?</legend>
      <input type="radio" id="ry" name="r" value="Yes" required><label for="ry">Yes</label>
      <input type="radio" id="rn" name="r" value="No" required><label for="rn">No</label>
    </fieldset>
    <label for="sp">Will you now or in the future require sponsorship?</label>
    <select id="sp" required><option value="">Select an option</option><option value="Yes">Yes</option><option value="No">No</option></select>
    <label for="why">Why this role?</label><textarea id="why"></textarea>
    <button aria-label="Review your application" id="n2">Review</button>
  </section>
  <section id="s3" hidden>
    <button aria-label="Submit application" id="submit">Submit application</button>
  </section>
</div>`;

function page(html: string, url = JOB, submit = false, extra: object = {}) {
  const { window } = new JSDOM(`<body>${html}</body>`, { url, runScripts: 'outside-only' });
  window.Element.prototype.getClientRects = function (this: Element) {
    return (this.closest('[hidden]') ? [] : [{}]) as unknown as DOMRectList;
  };
  const doc = window.document;
  const show = (id: string, hideId?: string) => {
    doc.getElementById(id)!.hidden = false;
    if (hideId) doc.getElementById(hideId)!.hidden = true;
  };
  doc.getElementById('open')?.addEventListener('click', () => show('dialog'));
  doc.getElementById('n1')?.addEventListener('click', () => show('s2', 's1'));
  doc.getElementById('n2')?.addEventListener('click', () => show('s3', 's2'));
  let submitted = false;
  doc.getElementById('submit')?.addEventListener('click', () => {
    submitted = true;
    doc.getElementById('s3')!.textContent = 'Your application was sent to Acme';
  });
  const scriptFor = (send: boolean) =>
    SCRIPT.replace('__OQ_EASY_APPLY__', () => JSON.stringify({ ...ACT, ...extra, submit: send }));
  let script = scriptFor(submit);
  let answer: { code: string; resumeFile?: string; resumeOurs?: boolean; appliedAt?: string } = {
    code: '',
  };
  const step = () => {
    answer = window.eval(script) as typeof answer;
    return answer.code;
  };
  /** Кандидат нажал «Отправить в LinkedIn»: та же страница, новая команда. */
  const confirm = () => {
    script = scriptFor(true);
    return run();
  };
  const run = () => {
    const codes: string[] = [];
    for (let i = 0; i < 24; i += 1) {
      const code = step();
      codes.push(code);
      if (!['opening', 'next', 'waiting', 'submitting'].includes(code)) break;
    }
    return codes;
  };
  const value = (id: string) => (doc.getElementById(id) as HTMLInputElement).value;
  return { run, confirm, step, value, doc, submitted: () => submitted, window, last: () => answer };
}

describe('B641: ответы в форме Easy Apply в окне LinkedIn приложения', () => {
  it('открывает форму, заполняет шаги и останавливается на «Submit application»', () => {
    const p = page(FORM);
    const codes = p.run();
    expect(codes.at(-1)).toBe('ready');
    expect(codes[0]).toBe('opening');
    expect(p.value('ph')).toBe('+7 965 193 6059');
    expect(p.value('ct')).toBe('Москва');
    expect(p.value('yr')).toBe('14');
    expect((p.doc.getElementById('rn') as HTMLInputElement).checked).toBe(true);
    expect(p.value('sp')).toBe('Yes');
    expect(p.value('why')).toBe('Fits my experience.');
    expect(p.submitted()).toBe(false);
  });

  it('город ставит из профиля поверх подставленного LinkedIn, прочее не переписывает', () => {
    const p = page(
      FORM.replace('<input id="ph" required>', '<input id="ph" required value="+971 50">'),
    );
    p.run();
    expect(p.value('ct')).toBe('Москва');
    expect(p.value('ph')).toBe('+971 50');
  });

  it('незнакомый обязательный вопрос оставляет кандидату', () => {
    const p = page(FORM.replace('with Team Management', 'with Kubernetes'));
    const codes = p.run();
    expect(codes.at(-1)).toBe('needs_candidate');
    expect(p.value('yr')).toBe('');
    expect(p.submitted()).toBe(false);
  });

  it('видит окно <dialog> без role, как его рисует LinkedIn', () => {
    const native = FORM.replace(
      '<div role="dialog" id="dialog" hidden>',
      '<dialog open id="dialog" hidden>',
    ).replace(/<\/div>\s*$/, '</dialog>');
    const p = page(`<dialog open><p>Messaging</p></dialog>${native}`);
    const codes = p.run();
    expect(codes.at(-1)).toBe('ready');
    expect(codes.filter((code) => code === 'opening')).toHaveLength(1);
    expect(p.value('yr')).toBe('14');
    expect(p.submitted()).toBe(false);
  });

  it('видит окно формы внутри shadow root', () => {
    const p = page(
      '<button aria-label="Easy Apply to IT Director" id="open">Easy Apply</button><div id="host"></div>',
    );
    const root = p.doc.getElementById('host')!.attachShadow({ mode: 'open' });
    p.doc.getElementById('open')!.addEventListener('click', () => {
      root.innerHTML = `<dialog open><label for="ph">Mobile phone number</label><input id="ph" required>
        <button>Submit application</button></dialog>`;
    });
    expect(p.run().at(-1)).toBe('ready');
    expect((root.getElementById('ph') as HTMLInputElement).value).toBe('+7 965 193 6059');
  });

  it('фразу из окна сообщений не считает отправкой', () => {
    const chat =
      '<dialog open><p>Your application was sent</p><div contenteditable="true"></div></dialog>';
    const p = page(`${chat}${FORM}`, JOB, true);
    expect(p.step()).toBe('opening');
    expect(p.submitted()).toBe(false);
  });

  it('отправку другой вакансии не принимает за свою', () => {
    const p = page('<dialog open><p>Your application was sent to Globex</p></dialog>', JOB, true);
    p.doc.title = '(3) IT Director | Acme | LinkedIn';
    expect(p.step()).toBe('waiting');
  });

  it('отправку с названием компании этой вакансии принимает', () => {
    const p = page('<dialog open><p>Your application was sent to Acme!</p></dialog>', JOB, true);
    p.doc.title = 'IT Director | Acme | LinkedIn';
    expect(p.step()).toBe('already_sent');
  });

  it('вне LinkedIn и на странице входа ничего не делает', () => {
    expect(page(FORM, 'https://example.com/jobs/view/1/').step()).toBe('off_page');
    expect(page(FORM, 'https://www.linkedin.com/login').step()).toBe('signed_out');
  });

  it('по подтверждению кандидата нажимает «Submit application» и видит отправку', () => {
    const p = page(FORM);
    p.run();
    const codes = p.confirm();
    expect(p.submitted()).toBe(true);
    expect(codes.at(-1)).toBe('already_sent');
  });

  it('отправляет форму такой, какой её оставил кандидат', () => {
    const p = page(FORM);
    p.run();
    const field = (id: string) => p.doc.getElementById(id) as HTMLInputElement;
    // Вернулся к первому шагу и поправил город.
    p.doc.getElementById('s3')!.hidden = true;
    p.doc.getElementById('s1')!.hidden = false;
    field('ct').value = 'Дубай';
    field('why').value = 'My own words.';
    // Шаг и ответы уже не те, что он проверил: сначала показываем ещё раз.
    expect(p.confirm().at(-1)).toBe('ready');
    expect(p.submitted()).toBe(false);
    expect(p.confirm().at(-1)).toBe('already_sent');
    expect(p.value('ct')).toBe('Дубай');
    expect(p.value('why')).toBe('My own words.');
  });

  it('поле на проверенном шаге изменилось — возвращает к проверке, а не отправляет', () => {
    const p = page(FORM);
    p.run();
    (p.doc.getElementById('ct') as HTMLInputElement).value = 'Дубай';
    expect(p.confirm().at(-1)).toBe('ready');
    expect(p.submitted()).toBe(false);
  });

  it('LinkedIn не ответил на отправку — второй раз «Submit application» не нажимает', () => {
    const p = page(FORM);
    p.run();
    let presses = 0;
    // Обрыв: нажатие ушло, а форма осталась на месте.
    p.doc.getElementById('submit')!.addEventListener(
      'click',
      (event) => {
        presses += 1;
        event.stopImmediatePropagation();
      },
      true,
    );
    p.confirm();
    expect(p.confirm().at(-1)).toBe('waiting');
    expect(presses).toBe(1);
  });

  it('форму, которой кандидат не видел, заполняет и показывает, а не отправляет', () => {
    const p = page(FORM, JOB, true);
    expect(p.run().at(-1)).toBe('ready');
    expect(p.submitted()).toBe(false);
    expect(p.confirm().at(-1)).toBe('already_sent');
  });

  it('закрытую и открытую заново форму снова показывает до отправки', () => {
    const p = page(FORM);
    p.run();
    p.doc.getElementById('dialog')!.hidden = true;
    expect(p.confirm().at(-1)).toBe('ready');
    expect(p.submitted()).toBe(false);
  });

  it('форму, которую кандидат закрыл и открыл сам, снова показывает до отправки', () => {
    const p = page(FORM);
    p.run();
    // LinkedIn рисует новое окно формы со своими значениями.
    const old = p.doc.getElementById('dialog')!;
    const fresh = old.cloneNode(true) as HTMLElement;
    old.replaceWith(fresh);
    fresh.querySelector('#s3')!.addEventListener('click', () => fresh.remove());
    expect(p.confirm().at(-1)).toBe('ready');
    expect(p.doc.getElementById('dialog')).not.toBeNull();
    expect(p.confirm().at(-1)).not.toBe('ready');
    expect(p.doc.getElementById('dialog')).toBeNull();
  });

  it('без подтверждения и с пустым обязательным вопросом не отправляет', () => {
    const p = page(FORM.replace('with Team Management', 'with Kubernetes'), JOB, true);
    expect(p.run().at(-1)).toBe('needs_candidate');
    expect(p.submitted()).toBe(false);
  });

  describe('кнопки «Easy Apply» нет', () => {
    const reason = (html: string, lang = 'en') => {
      const p = page(html);
      p.doc.documentElement.lang = lang;
      const codes = p.run();
      expect(codes[0]).toBe('waiting');
      return codes.at(-1);
    };

    it.each([
      [
        'отклик на сайте компании',
        '<a aria-label="Apply to IT Director on company website">Apply</a>',
        'external_apply',
      ],
      ['вакансия закрыта', '<span>No longer accepting applications</span>', 'job_closed'],
      // Живая страница 21.12: вакансия SmAile Health, LinkedIn 4498917124.
      ['отклики не принимают', '<span>Not currently accepting applications</span>', 'job_closed'],
      ['вход не выполнен', '<button>Join to apply</button>', 'signed_out'],
      [
        'закрыта соседняя вакансия',
        '<ul><li><span>No longer accepting applications</span></li></ul>',
        'waiting',
      ],
      ['страница ещё грузится', '<p>About the job</p>', 'waiting'],
    ])('%s', (_, html, code) => {
      expect(reason(html)).toBe(code);
    });

    it('LinkedIn на другом языке', () => {
      expect(reason('<button>Candidature simplifiée</button>', 'fr')).toBe('not_english');
    });

    it('кнопка появилась позже остального — форма открывается', () => {
      const p = page('<a aria-label="Apply to X on company website">Apply</a>');
      p.step();
      p.doc.body.innerHTML = FORM;
      expect(p.step()).toBe('opening');
    });
  });

  it('скрипт не отправляет форму и не ходит в сеть', () => {
    for (const call of [
      'fetch(',
      'XMLHttpRequest',
      'requestSubmit',
      '.submit(',
      'location.assign',
      'location.href =',
    ]) {
      expect(SCRIPT.includes(call), call).toBe(false);
    }
  });
});

const FILE = { name: 'Alexey Denisov.pdf', type: 'application/pdf', base64: btoa('%PDF-1.7 ours') };
const OLD = 'Alexey Denisov LinkedIn Profile.pdf';

const card = (name: string, checked: boolean) =>
  `<div class="card"><h3>${name}</h3><input type="radio" name="cv" ${checked ? 'checked' : ''}></div>`;

const RESUME_FORM = `
<button aria-label="Easy Apply" id="open">Easy Apply</button>
<dialog open id="dialog" hidden>
  <section id="s1">
    <div id="cards">${card(OLD, true)}</div>
    <label for="jobs-resume-upload">Upload resume</label><input type="file" id="jobs-resume-upload" hidden>
    <button aria-label="Continue to next step" id="n1">Next</button>
  </section>
  <section id="s3" hidden>
    <p id="review"></p>
    <input type="checkbox" id="follow-company-checkbox" checked><label for="follow-company-checkbox">Follow Smart Bricks to stay up to date</label>
    <button aria-label="Submit application" id="submit">Submit application</button>
  </section>
</dialog>`;

function resumePage({ accepts = true, submit = false, resume = FILE as typeof FILE | null } = {}) {
  const p = page(RESUME_FORM, JOB, submit, resume ? { resume } : {});
  // jsdom не умеет класть файлы в поле: ставим их сами, как это делает браузер.
  const picked: File[] = [];
  const input = p.doc.getElementById('jobs-resume-upload') as HTMLInputElement;
  Object.defineProperty(input, 'files', {
    get: () => picked,
    set: (list: File[]) => picked.splice(0, picked.length, ...list),
  });
  p.window.DataTransfer = class {
    files: File[] = [];
    items = { add: (file: File) => this.files.push(file) };
  } as unknown as typeof DataTransfer;
  let uploads = 0;
  input.addEventListener('change', () => {
    uploads += 1;
    if (!accepts) return;
    p.doc.getElementById('cards')!.innerHTML = card(picked[0]!.name, true) + card(OLD, false);
  });
  p.doc.getElementById('n1')!.addEventListener('click', () => {
    const radios = [...p.doc.querySelectorAll<HTMLInputElement>('#cards input')];
    const chosen = radios.find((radio) => radio.checked)!;
    p.doc.getElementById('review')!.textContent =
      chosen.parentElement!.querySelector('h3')!.textContent;
    p.doc.getElementById('s1')!.hidden = true;
    p.doc.getElementById('s3')!.hidden = false;
  });
  let atSubmit: boolean | null = null;
  p.doc.getElementById('submit')!.addEventListener(
    'click',
    () => {
      atSubmit = followed();
    },
    true,
  );
  const wasFollowed = () => atSubmit;
  const followed = () =>
    (p.doc.getElementById('follow-company-checkbox') as HTMLInputElement).checked;
  return { ...p, picked, followed, wasFollowed, uploads: () => uploads };
}

describe('B868: резюме под вакансию в форме Easy Apply', () => {
  it('прикладывает одобренный файл один раз и снимает «Follow»', () => {
    const p = resumePage();
    expect(p.run().at(-1)).toBe('ready');
    expect(p.uploads()).toBe(1);
    expect(p.picked[0]!.name).toBe(FILE.name);
    expect(p.last()).toMatchObject({ resumeFile: FILE.name, resumeOurs: true });
    expect(p.followed()).toBe(false);
    expect(p.submitted()).toBe(false);
  });

  it('LinkedIn не принял файл — называет тот, что уйдёт, и за наш не выдаёт', () => {
    const p = resumePage({ accepts: false });
    expect(p.run().at(-1)).toBe('ready');
    expect(p.last()).toMatchObject({ resumeFile: OLD, resumeOurs: false });
  });

  it('без одобренного файла ничего не прикладывает и называет файл LinkedIn', () => {
    const p = resumePage({ resume: null });
    expect(p.run().at(-1)).toBe('ready');
    expect(p.uploads()).toBe(0);
    expect(p.last()).toMatchObject({ resumeFile: OLD, resumeOurs: false });
    expect(p.followed()).toBe(false);
  });

  it('по «Отправить» с нашим файлом не отправляет, если файл не встал', () => {
    const p = resumePage({ accepts: false });
    p.run();
    expect(p.confirm().at(-1)).toBe('resume_lost');
    expect(p.submitted()).toBe(false);
  });

  it('по «Отправить» файл второй раз не загружает и «Follow» кандидата не трогает', () => {
    const p = resumePage();
    p.run();
    (p.doc.getElementById('follow-company-checkbox') as HTMLInputElement).checked = true;
    // Галочка другая: форма возвращается на проверку, затем уходит как есть.
    expect(p.confirm().at(-1)).toBe('ready');
    p.confirm();
    expect(p.submitted()).toBe(true);
    expect(p.uploads()).toBe(1);
    expect(p.wasFollowed()).toBe(true);
  });
});

describe('B868: наблюдение за окном после «ready»', () => {
  const watch = (html: string) => page(html, JOB, false, { watch: true });

  it('готовую форму не трогает', () => {
    const p = watch('<dialog open><button id="submit">Submit application</button></dialog>');
    expect(p.step()).toBe('waiting');
    expect(p.submitted()).toBe(false);
  });

  it('видит, что кандидат отправил: окно об отправке или статус на вакансии', () => {
    expect(watch('<dialog open><p>Your application was sent to Acme</p></dialog>').step()).toBe(
      'already_sent',
    );
    expect(watch('<span>Application submitted</span>').step()).toBe('applied_before');
  });

  it('«people applied» и пометки соседних вакансий отправкой не считает', () => {
    const p = watch(
      '<span>Over 100 people applied</span><span>Applied 2 days ago</span><button>Easy Apply</button>',
    );
    expect(p.step()).toBe('waiting');
  });

  it('вакансия с «Application submitted»: отдаёт дату LinkedIn и ничего не нажимает', () => {
    const p = page(
      '<ul><li><span>Application submitted</span><span>23 minutes ago</span></li></ul>',
    );
    const before = Date.now();
    expect(p.step()).toBe('applied_before');
    const at = Date.parse(p.last().appliedAt!);
    expect(before - at).toBeGreaterThanOrEqual(23 * 60_000 - 2_000);
    expect(before - at).toBeLessThan(24 * 60_000);
  });
});

describe('B922: автоотклик не отвечает за кандидата', () => {
  const auto = (fields: string) =>
    page(
      `<button aria-label="Easy Apply to IT Director" id="open">Easy Apply</button>
       <div role="dialog" id="dialog" hidden>${fields}
       <button aria-label="Submit application" id="submit">Submit application</button></div>`,
      JOB,
      false,
      { background: true },
    );
  const CONTACTS = `<label for="ph">Mobile phone number</label><input id="ph" required>
    <label for="ct">City</label><input id="ct" required value="Dubai">
    <label for="fn">First name</label><input id="fn" required value="Анна">
    <label for="cc"><span>Phone country code</span><span>Phone country code</span></label>
    <select id="cc" required><option value="ru" selected>Russia (+7)</option></select>
    <label for="em">Email address</label><select id="em" required><option value="a@b.c" selected>a@b.c</option></select>`;
  const RESUME = `<div><input type="radio" name="cv" checked><span>CV.pdf</span></div>
    <div><input type="radio" name="cv"><span>Old.pdf</span></div>`;

  it('контакты и выбор резюме проходят до отправки', () => {
    const p = auto(CONTACTS + RESUME);
    expect(p.run().at(-1)).toBe('ready');
    expect(p.value('ph')).toBe('+7 965 193 6059');
    expect(p.value('ct')).toBe('Москва');
  });

  it.each([
    [
      'обязательный вопрос пуст',
      '<label for="q">How many years of work experience do you have with Team Management?</label><input id="q" required>',
      '',
    ],
    [
      'LinkedIn подставил прежний ответ',
      '<label for="q">Salary expectation</label><input id="q" required value="300000">',
      '300000',
    ],
    [
      'подставлен необязательный ответ',
      '<label for="q">Why this role?</label><textarea id="q">Old words</textarea>',
      'Old words',
    ],
    [
      'слово mobile в другом вопросе',
      '<label for="q">Years of mobile development experience?</label><input id="q" required>',
      '',
    ],
    [
      'выбран вариант в списке',
      '<label for="q">Will you require sponsorship?</label><select id="q"><option value="No" selected>No</option></select>',
      'No',
    ],
  ])('%s: отклик отдаётся кандидату', (_name, question, value) => {
    const p = auto(CONTACTS + question);
    expect(p.run().at(-1)).toBe('needs_candidate');
    expect(p.value('q')).toBe(value);
    expect(p.submitted()).toBe(false);
  });

  it('отмеченный за кандидата переключатель или галочка останавливают отклик', () => {
    const radio = `<fieldset><legend>Are you legally authorized to work?</legend>
      <input type="radio" id="ry" name="r" checked><label for="ry">Yes</label><input type="radio" id="rn" name="r"><label for="rn">No</label></fieldset>`;
    const box =
      '<input type="checkbox" id="ag" checked><label for="ag">I agree to receive job offers by email</label>';
    const role = '<div role="radio" aria-checked="true" aria-label="Yes, I have a visa">Yes</div>';
    for (const field of [radio, box, role])
      expect(
        auto(CONTACTS + field)
          .run()
          .at(-1),
      ).toBe('needs_candidate');
  });

  it('ответы в самодельных полях и под общей подписью тоже видны', () => {
    for (const field of [
      '<div role="combobox" aria-label="Notice period">2 weeks</div>',
      '<div contenteditable="true" aria-label="Cover letter">Old letter</div>',
      '<button aria-pressed="true" aria-label="I have a driving licence">Yes</button>',
      '<label>Share my profile with partners <input type="checkbox" hidden checked></label>',
    ])
      expect(
        auto(CONTACTS + field)
          .run()
          .at(-1),
      ).toBe('needs_candidate');
    expect(
      auto(`${CONTACTS}<div role="combobox" aria-label="Notice period">Select an option</div>`)
        .run()
        .at(-1),
    ).toBe('ready');
  });

  it('черновик, открытый сразу на проверке, не отправляется', () => {
    expect(auto('<p>Salary expectation: 300000</p>').run().at(-1)).toBe('needs_candidate');
  });

  it('пустой необязательный вопрос отправке не мешает', () => {
    expect(
      auto(`${CONTACTS}<label for="q">Anything else?</label><textarea id="q"></textarea>`)
        .run()
        .at(-1),
    ).toBe('ready');
  });
});

describe('B922: проверка отклика только читает страницу вакансии', () => {
  const OFFER = '<button aria-label="Easy Apply to IT Director" id="offer">Easy Apply</button>';
  const look = (html: string, url = JOB) => {
    const { window } = new JSDOM(`<body>${html}</body>`, { url, runScripts: 'outside-only' });
    window.Element.prototype.getClientRects = function (this: Element) {
      return (this.closest('[hidden]') ? [] : [{}]) as unknown as DOMRectList;
    };
    const touched: string[] = [];
    for (const type of ['click', 'submit', 'input', 'change']) {
      window.document.addEventListener(type, () => touched.push(type), true);
    }
    const script = SCRIPT.replace('__OQ_EASY_APPLY__', () =>
      JSON.stringify({ watch: true, look: true }),
    );
    const step = () => (window.eval(script) as { code: string }).code;
    const settle = () => Array.from({ length: 24 }, step).at(-1);
    return { document: window.document, step, settle, touched };
  };

  it.each([
    ['отклик есть', '<span>Application submitted</span>', 'applied_before'],
    ['кнопка на месте, пометки нет', OFFER, 'not_applied'],
    ['пометка и кнопка вместе', `${OFFER}<span>Application submitted</span>`, 'applied_before'],
    ['гость с кнопкой', `<a href="/login">Sign in</a>${OFFER}`, 'waiting'],
    ['гость', '<a href="/signup">Join to apply for the IT Director role</a>', 'signed_out'],
    ['вакансия закрыта', '<span>No longer accepting applications</span>', 'job_closed'],
    ['кнопка соседней вакансии', `<ul><li>${OFFER}</li></ul>`, 'waiting'],
    ['страница пуста', '', 'waiting'],
    ['форма уже открыта', FORM.replace(' hidden>', '>'), 'waiting'],
  ])('%s', (_name, html, code) => {
    const p = look(html);
    expect(p.settle()).toBe(code);
    expect(p.touched).toEqual([]);
  });

  it('одного взгляда на недорисованную страницу мало: пометка появилась позже кнопки', () => {
    const p = look(OFFER);
    expect([p.step(), p.step(), p.step()]).toEqual(['waiting', 'waiting', 'waiting']);
    p.document.body.insertAdjacentHTML('beforeend', '<span>Application submitted</span>');
    expect(p.step()).toBe('applied_before');
    expect(p.touched).toEqual([]);
  });
});

describe('B787: сопроводительное письмо в форме Easy Apply', () => {
  const LETTER = 'Dear hiring team,\nI led a team of 40.';
  const form = (field: string) => `
    <dialog open id="dialog">${field}<button>Submit application</button></dialog>`;
  const COVER = '<label for="cl">Cover letter</label><textarea id="cl"></textarea>';
  const run = (field: string, extra: object = { coverLetter: LETTER }) => {
    const p = page(form(field), JOB, false, extra);
    expect(p.run().at(-1)).toBe('ready');
    return p;
  };

  it.each([
    'Cover letter',
    'Message to the hiring manager',
    'Message to the hiring team (optional)',
    'Сопроводительное письмо',
  ])('пустое поле «%s» получает письмо', (label) => {
    const p = run(COVER.replace('Cover letter', label));
    expect(p.value('cl')).toBe(LETTER);
  });

  it('написанное в поле не переписывает', () => {
    const p = run(COVER.replace('</textarea>', 'Mine.</textarea>'));
    expect(p.value('cl')).toBe('Mine.');
  });

  it('прежний ответ кандидата на этот же вопрос главнее письма', () => {
    const p = run(COVER, {
      coverLetter: LETTER,
      answers: [{ text: 'Cover letter', value: 'Saved answer.' }],
    });
    expect(p.value('cl')).toBe('Saved answer.');
  });

  it('письмо длиннее поля не обрезает — поле остаётся кандидату', () => {
    const p = run(COVER.replace('<textarea id="cl">', '<textarea id="cl" maxlength="10">'));
    expect(p.value('cl')).toBe('');
  });

  it('другие большие поля и однострочные письмо не получают', () => {
    const p = run(
      '<label for="cl">Additional information</label><textarea id="cl"></textarea>' +
        '<label for="one">Cover letter</label><input id="one" type="text">',
    );
    expect(p.value('cl')).toBe('');
    expect(p.value('one')).toBe('');
  });

  it('автоотклик письмо не вставляет: кандидат форму не видит', () => {
    const p = page(
      form('<label for="em">Email</label><input id="em" value="a@b.example">' + COVER),
      JOB,
      false,
      { coverLetter: LETTER, background: true },
    );
    p.run();
    expect(p.value('cl')).toBe('');
  });
});
