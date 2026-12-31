import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** B922: письмо в форме Greenhouse — поле-файл; вопрос о проверке приходит словами на странице. */
const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8');
const GREENHOUSE = readFileSync(join(__dirname, 'ats_fixtures/greenhouse_letter.html'), 'utf8');
const URL_OF = 'https://job-boards.greenhouse.io/acme/jobs/1';
const PLACE = { hosts: ['job-boards.greenhouse.io'], path: '/acme/jobs/1' };

type Answer = Record<string, unknown> & {
  readonly state?: string;
  readonly done?: boolean;
  readonly results?: Record<string, string>;
  readonly values?: Record<string, string>;
  readonly fields?: readonly { key: string; label: string; kind: string; required: boolean }[];
};

let page: JSDOM | null = null;
afterEach(() => page?.window.close());

/** Площадка забирает выбранный файл из поля и показывает его имя, как настоящая. */
const TAKES_FILES = `
  window.DataTransfer = class { constructor() { this.files = []; this.items = { add: (f) => this.files.push(f) }; } };
  window.__taken = {};
  document.querySelectorAll('input[type=file]').forEach((input) => {
    Object.defineProperty(input, 'files', { writable: true, value: [] });
    input.addEventListener('change', () => {
      const [file] = input.files;
      window.__taken[input.id] = { name: file.name, type: file.type, size: file.size };
      const name = document.createElement('p');
      name.textContent = file.name;
      input.closest('.file-upload__wrapper').replaceChildren(name);
    });
  });`;

function open(html: string, setup = '') {
  page = new JSDOM(html, { runScripts: 'outside-only', url: URL_OF });
  const { window } = page;
  window.Element.prototype.getClientRects = function (this: Element) {
    return (this.closest('[hidden]') ? [] : [{}]) as unknown as DOMRectList;
  };
  window.eval(setup);
  return (op: string, arg: unknown = null): Answer =>
    JSON.parse(
      window.eval(
        source
          .replace('__OQ_ATS_OP__', () => JSON.stringify(op))
          .replace('__OQ_ATS_ARG__', () => JSON.stringify(arg)),
      ) as string,
    );
}

const pdf = (name: string) => ({ name, type: 'application/pdf', base64: 'JVBERg==' });

describe('письмо файлом', () => {
  it('поле письма читается своим именем, отдельно от резюме', () => {
    const { fields } = open(GREENHOUSE)('read', PLACE);
    expect(fields).toMatchObject([
      { key: 'id:first_name' },
      { key: 'id:resume', label: 'Resume/CV', kind: 'file', required: true },
      { key: 'id:cover_letter', label: 'Cover Letter', kind: 'file', required: false },
    ]);
  });

  it('B1012: у галочки берётся видимая подпись, а не подпись для чтеца', () => {
    const box =
      '<input id="c" type="checkbox" required aria-label="I accept the privacy policy"><label for="c">I accept the policy and offers</label>';
    const { fields } = open(GREENHOUSE.replace('</form>', `${box}</form>`))('read', PLACE);
    expect(fields?.find(({ kind }) => kind === 'checkbox')?.label).toContain('and offers');
  });

  it('B1012: видимый текст из aria-labelledby и вторая ссылка не теряются', () => {
    const box =
      '<input id="c" type="checkbox" required aria-labelledby="extra"><label for="c">I accept the <a href="/terms">terms</a> and conditions</label><a id="extra" href="/nda">and binding arbitration</a>';
    const { fields } = open(GREENHOUSE.replace('</form>', `${box}</form>`))('read', PLACE);
    const field = fields?.find(({ kind }) => kind === 'checkbox');
    expect(field?.label).toContain('binding arbitration');
    expect(field).toMatchObject({ manyLinks: true });
  });

  it('B1012: ссылка соседней подписи не выдаётся за ссылку самой галочки', () => {
    const near = '<label>See <a href="/privacy">privacy</a></label>';
    const read = (own: string, more = '') =>
      open(
        `<form><div><label for="n">Name</label><input id="n" name="n" required></div><div><input id="c" type="checkbox" required aria-describedby="d">${own}</div><p id="d">${more}</p><button type="submit">Submit</button></form>`,
      )('read', PLACE).fields?.find(({ kind }) => kind === 'checkbox');
    expect(read(`<label for="c">I agree to the terms and conditions</label>${near}`)).toMatchObject({ link: null });
    const linked = '<label for="c">I agree to the <a href="/terms">terms</a></label>';
    expect(read(linked)).toMatchObject({ manyLinks: false });
    expect(read(linked + near)).toMatchObject({ manyLinks: true });
    expect(read(`${linked} <a href="/repayment">repayment agreement</a>`)).toMatchObject({ manyLinks: true });
    expect(read(linked, 'Includes the <a href="/nda">NDA</a>')).toMatchObject({ manyLinks: true });
  });

  it('B1012: второй документ рядом с галочкой виден при любой вложенности', () => {
    const tick = '<input id="c" type="checkbox" required>';
    const label = '<label for="c">I agree to the <a href="/terms">terms</a></label>';
    const nda = '<p>Includes the <a href="/nda">NDA</a></p>';
    const name = '<div><label for="n">Name</label><input id="n" name="n" required></div>';
    const read = (inner: string) =>
      open(`<form>${name}${inner}<button type="submit">Submit</button></form>`)('read', PLACE).fields?.find(
        ({ kind }) => kind === 'checkbox',
      );
    const twin = '<input type="hidden" name="c" value="0">';
    expect(read(`<div>${twin}${tick}${label}</div>`)).toMatchObject({ manyLinks: false });
    expect(read(`<div>${twin}${tick}${label}${nda}</div>`)).toMatchObject({ manyLinks: true });
    expect(read(`<div><div><div>${tick}${label}</div></div>${nda}</div>`)).toMatchObject({ manyLinks: true });
    expect(read(`${tick}${label}${nda}`)).toMatchObject({ manyLinks: true });
    expect(read(`<div>${tick}${label}</div>${nda}`)).toMatchObject({ manyLinks: true });
    const other = '<div><a href="/news">News</a><input id="o" type="checkbox"><label for="o">News</label></div>';
    expect(read(`<div>${tick}${label}</div>${other}`)).toMatchObject({ manyLinks: false });
  });

  it('оба файла встают в свои поля, и перечитанная перед нажатием форма держит письмо', async () => {
    const run = open(GREENHOUSE, TAKES_FILES);
    const entries = [
      { key: 'id:resume', value: '', file: pdf('Test Person.pdf') },
      { key: 'id:cover_letter', value: '', file: pdf('Test Person Cover Letter.pdf') },
    ];
    run('fill', { entries });
    await vi.waitFor(() => expect(run('job').done).toBe(true), { timeout: 5000 });
    expect(run('job').results).toEqual({ 'id:resume': 'set', 'id:cover_letter': 'set' });
    expect(page!.window.eval('window.__taken')).toMatchObject({
      resume: { name: 'Test Person.pdf' },
      cover_letter: { name: 'Test Person Cover Letter.pdf', type: 'application/pdf', size: 4 },
    });
    expect(run('snapshot').values).toMatchObject({
      'id:cover_letter': 'Test Person Cover Letter.pdf:4',
    });
    // Площадка потеряла письмо: форма об этом говорит, и сверка перед нажатием его не найдёт.
    page!.window.eval(
      `document.querySelector('[aria-labelledby="upload-label-cover_letter"] p').remove()`,
    );
    expect(run('snapshot').values).not.toHaveProperty('id:cover_letter');
  });
});

it('Lever: поле «Additional information» — место для письма', () => {
  // Первый раздел анкеты: всю форму jsdom разбирает до 15 секунд, поле от остальных вопросов не зависит.
  const [contacts] = readFileSync(join(__dirname, 'ats_fixtures/lever.html'), 'utf8').split(
    '</ul>',
  );
  const lever = `${contacts}</ul><label for="additional-information"><h4>Additional information</h4></label><div class="application-additional">
     <textarea id="additional-information" name="comments" placeholder="Add a cover letter or anything else you want to share."></textarea></div></form>`;
  const field = open(lever)('read', PLACE).fields!.find(({ key }) => /additional/.test(key));
  expect(field).toMatchObject({ kind: 'textarea', label: 'Cover Letter' });
});

describe('ответ площадки после нажатия: пройти проверку', () => {
  const ASK = 'Please complete the reCAPTCHA and resubmit your application';
  const pressed = (setup: string) => {
    const run = open(
      GREENHOUSE,
      `document.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); ${setup} });`,
    );
    expect(run('submit', PLACE).state).toBe('clicked');
    return run;
  };
  const says = (text: string) =>
    `const p = document.createElement('div'); p.innerHTML = '<p>${text}</p>'; document.querySelector('form').append(p);`;

  it('просьба о проверке — сразу captcha', () => {
    expect(pressed(says(ASK))('outcome').state).toBe('captcha');
  });

  it('кандидат видит именно место проверки', () => {
    const run = pressed(says(ASK));
    page!.window.eval(
      'window.Element.prototype.scrollIntoView = function () { window.__seen = this.textContent; }',
    );
    expect(run('show_code').state).toBe('shown');
    expect(page!.window.eval('window.__seen')).toBe(ASK);
  });

  it.each([
    'Please complete the <b>reCAPTCHA</b> and resubmit your application',
    'reCAPTCHA verification failed. Try again.',
    'Пройдите reCAPTCHA и отправьте отклик ещё раз',
  ])('другая запись той же просьбы: %s', (words) => {
    expect(pressed(says(words))('outcome').state).toBe('captcha');
  });

  it.each([
    ['площадка ещё проверяет сама', says('Verifying reCAPTCHA…')],
    ['площадка молчит', ''],
    ['другая ошибка', says('Something went wrong')],
    ['юридическая строка о reCAPTCHA', says('Protected by reCAPTCHA, Google Privacy Policy')],
  ])('%s — это не проверка', (_name, setup) => {
    expect(pressed(setup)('outcome').state).toBe('pending');
  });

  it('те же слова без нажатия или в описании вакансии проверкой не считаются', () => {
    const before = GREENHOUSE.replace('<form', `<p>${ASK}</p><form`);
    const run = open(
      before,
      `document.querySelector('form').addEventListener('submit', (e) => e.preventDefault());`,
    );
    expect(run('outcome').state).toBe('pending');
    run('submit', PLACE);
    expect(run('outcome').state).toBe('pending');
  });

  it('проверка пройдена, площадка благодарит на своём адресе — отклик подтверждён', () => {
    const run = pressed(says(ASK));
    expect(run('outcome', { confirmationPath: '/acme/jobs/1' }).state).toBe('confirmed');
  });
});
