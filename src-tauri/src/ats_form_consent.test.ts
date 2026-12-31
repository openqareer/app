// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { isOwnProcessing, mandatedValue } from '../../src/features/b640/apply/ats/atsFieldPlan';
import { formOf } from '../../src/features/b640/apply/ats/atsRun';
import type { FormAnswers } from '../../shared/formAnswers';
import type { AtsField, AtsFormReport } from '../../src/features/b640/apply/ats/atsFormTypes';

const source = readFileSync(join(__dirname, 'ats_form.js'), 'utf8')
  .replace('__OQ_ATS_OP__', '"read"')
  .replace('__OQ_ATS_ARG__', 'null');

const HOST = 'job-boards.greenhouse.io';

/** Поля, которые приложение отдаст плану отклика, с пометкой «ставим за кандидата». */
function fieldsOf(
  inside: string,
  employer = 'Acme',
  answers: FormAnswers = {},
): readonly AtsField[] {
  const html = inside.startsWith('<div test-id=')
    ? inside
    : `<main><h1>VP</h1><form id="application-form">
    <label for="name">Full name</label><input id="name" required>
    <label for="email">Email</label><input id="email" type="email" required>
    ${inside}<button type="submit">Submit application</button></form></main>`;
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: `https://${HOST}/acme/jobs/1` });
  Object.defineProperty(dom.window.document, 'readyState', { value: 'complete' });
  dom.window.Element.prototype.getClientRects = () => [{}] as unknown as DOMRectList;
  dom.window.Element.prototype.getBoundingClientRect = () =>
    ({ width: 10, height: 10, top: 0, bottom: 10 }) as DOMRect;
  dom.window.eval(source);
  // Приложение заворачивает поля страницы в отчёт так же, как нативная часть.
  const read = JSON.parse(dom.window.eval(source) as string) as { fields: readonly AtsField[] };
  const report = {
    adapter: 'greenhouse',
    host: HOST,
    state: 'ready',
    form: { fields: read.fields },
  };
  const scope = { terms: true, policy: true };
  const form = formOf(
    report as unknown as AtsFormReport,
    HOST,
    employer,
    undefined,
    scope,
    answers,
  );
  // Форму целиком кандидату отдают без полей: за него там ничего не ставится.
  if (!('page' in form)) return [];
  return form.page;
}

const mandated = (inside: string): boolean => fieldsOf(inside).some((field) => field.mandated);

const QUESTION = 'Do you agree to our privacy policy?';
const WIDER = 'By answering yes you also agree to arbitration of all disputes.';

describe('B1012: согласие не шире своей подписи', () => {
  it.each([
    [
      'радио',
      `<fieldset><legend>${QUESTION} *</legend><p>${WIDER}</p>
        <label><input type="radio" name="c" value="y" required> Yes</label>
        <label><input type="radio" name="c" value="n"> No</label></fieldset>`,
    ],
    [
      'список',
      `<div><label for="c">${QUESTION} *</label><p>${WIDER}</p>
        <select id="c" required><option value="">Select</option><option>Yes</option><option>No</option></select></div>`,
    ],
  ])('вопрос в виде «%s» с арбитражем рядом остаётся кандидату', (_name, inside) => {
    expect(mandated(inside)).toBe(false);
  });

  it('слова перед галочкой, которых нет в списке, отдают её кандидату', () => {
    expect(
      mandated(`<div><p>Your profile may be shared with our hiring clients.</p>
        <label><input type="checkbox" name="agree" required> I agree to the privacy policy</label></div>`),
    ).toBe(false);
  });

  it('названный документ со ссылкой на другие обязательства остаётся кандидату', () => {
    expect(
      mandated(`<label><input type="checkbox" name="agree" required> I agree to the
        <a href="https://${HOST}/legal/arbitration-agreement">terms of service</a></label>`),
    ).toBe(false);
  });

  it('тот же документ без ссылки и с обычной ссылкой ставится', () => {
    expect(
      mandated(
        '<label><input type="checkbox" name="agree" required> I agree to the terms of service</label>',
      ),
    ).toBe(true);
    expect(
      mandated(`<label><input type="checkbox" name="agree" required> I agree to the
        <a href="https://${HOST}/terms">terms of service</a></label>`),
    ).toBe(true);
  });

  it('заголовок отправки формы перед галочкой ничего не добавляет', () => {
    expect(
      mandated(`<div><h3>4. Submit Application</h3>
        <label><input type="checkbox" name="agree" required> Allow us to process your personal information.</label></div>`),
    ).toBe(true);
    expect(
      mandated(`<div><p>Submit application and join our talent pool</p>
        <label><input type="checkbox" name="agree" required> Allow us to process your personal information.</label></div>`),
    ).toBe(false);
  });

  it('сохранённый ответ кандидата на вопрос да/нет работает как раньше', () => {
    const asked = `<fieldset><legend>Are you willing to undergo a background check? *</legend>
      <label><input type="radio" name="b" value="y" required> Yes</label>
      <label><input type="radio" name="b" value="n"> No</label></fieldset>`;
    expect(
      fieldsOf(asked, 'Acme', { background: true }).find((one) => one.kind === 'radio')?.saved,
    ).toBe('yes');
  });

  const box = (text: string) =>
    `<label><input type="checkbox" name="agree" required> ${text}</label>`;
  it.each([
    [
      'Teamtailor es',
      'Acme',
      'Al presentar esta solicitud, acepto que he leído la Política de privacidad y confirmo que Acme almacenará mis datos personales para poder procesar mi solicitud de empleo.',
    ],
    [
      'Teamtailor fr',
      'each One',
      "En envoyant ma candidature, je déclare avoir lu la Politique de confidentialité et je consens à ce que each One stocke mes données personnelles pour pouvoir traiter ma candidature. Veuillez attendre que les réponses vidéo aient fini d’être traitées avant d'envoyer votre candidature.",
    ],
    [
      'Teamtailor en',
      'Tabeo',
      'By submitting this application, I agree that I have read the Privacy Policy and confirm that Tabeo store my personal details to be able to process my job application. Please wait for the video answers to finish processing before submitting your application.',
    ],
    [
      'Teamtailor sv',
      'Oak Consulting',
      'När jag skickar in min ansökan godkänner jag att Oak Consulting behandlar mina personuppgifter i enlighet med integritetspolicyn för att kunna hantera rekryteringsprocessen.',
    ],
    [
      'Recruitee',
      '11 bit studios',
      'I hereby agree to the use of my personal data included in the recruitment application (including CV) in recruitment process for the position indicated in the job offer published by the company 11 bit studios S.A. (here you can find our Privacy Policy).',
    ],
  ])('обработка для этой вакансии ставится: %s', (_name, employer, text) => {
    const ticked = (label: string, company: string) =>
      fieldsOf(box(label), company).some((field) => field.mandated === 'processing');
    expect(ticked(text, employer)).toBe(true);
    // Другая компания в подписи или добавленное условие — решает кандидат.
    expect(ticked(text, 'Globex')).toBe(false);
    expect(ticked(`${text} You also agree to join our talent pool.`, employer)).toBe(false);
    expect(ticked(text.replace(employer, `${employer} and its partners`), employer)).toBe(false);
  });

  /** Приложение поставит галочку хоть одним из путей: по поручению или как согласие на обработку. */
  const ticks = (text: string): boolean =>
    fieldsOf(box(text)).some((field) => Boolean(field.mandated) || isOwnProcessing(field));
  const link = (href: string, text: string) => `<a href="${href}">${text}</a>`;

  it('ссылка на другие обязательства отдаёт кандидату и галочку об обработке данных', () => {
    expect(
      ticks(
        `I consent to the processing of my personal data in accordance with the ${link('/legal/arbitration-agreement', 'privacy policy')}`,
      ),
    ).toBe(false);
    expect(
      ticks(
        `I consent to the processing of my personal data in accordance with the ${link('/privacy', 'privacy policy')}`,
      ),
    ).toBe(true);
  });

  it('проверяются все ссылки подписи, а не первая', () => {
    expect(
      ticks(
        `I agree to the ${link('/privacy', 'privacy policy')} and ${link('/arbitration-agreement', 'terms of service')}`,
      ),
    ).toBe(false);
    expect(
      ticks(
        `I agree to the ${link('/privacy', 'privacy policy')} and ${link('/terms', 'terms of service')}`,
      ),
    ).toBe(true);
  });

  it('обязательство в имени поддомена тоже видно, а название компании в домене не мешает', () => {
    expect(
      ticks(`I agree to the ${link('https://arbitration.acme.com/terms', 'terms of service')}`),
    ).toBe(false);
    expect(ticks(`I agree to the ${link('https://bond-nda.com/terms', 'terms of service')}`)).toBe(
      true,
    );
  });

  it('сохранённый ответ не подписывает обязательство из ссылки, о котором он не спрашивал', () => {
    const saved = (text: string) =>
      fieldsOf(box(text), 'Acme', { companyRules: true, arbitration: true }).find(
        (one) => one.kind === 'checkbox',
      )?.saved;
    const rules = (href: string) =>
      `I agree to comply with ${link(href, "the company's policies")}`;
    expect(saved(rules('/policies'))).toBe('yes');
    expect(saved(rules('/legal/arbitration-agreement'))).toBeUndefined();
    expect(saved(`I agree to ${link('/legal/arbitration-agreement', 'binding arbitration')}`)).toBe(
      'yes',
    );
    expect(
      saved(`I agree to ${link('/legal/non-compete-arbitration', 'binding arbitration')}`),
    ).toBeUndefined();
  });

  const POLICIES = "the company's policies";
  it.each([
    [
      'радио',
      (
        href: string,
      ) => `<fieldset><legend>Do you agree to follow ${link(href, POLICIES)}? *</legend>
      <label><input type="radio" name="p" value="y" required> Yes</label><label><input type="radio" name="p" value="n"> No</label></fieldset>`,
    ],
    [
      'список',
      (
        href: string,
      ) => `<div><label for="p">Do you agree to follow ${link(href, POLICIES)}? *</label>
      <select id="p" required><option value="">Select</option><option>Yes</option><option>No</option></select></div>`,
    ],
    [
      'радио с внешним заголовком',
      (href: string) => `<p id="t">Do you agree to follow ${link(href, POLICIES)}?</p>
      <div role="radiogroup" aria-labelledby="t"><label><input type="radio" name="p" value="y" required> Yes</label>
      <label><input type="radio" name="p" value="n"> No</label></div>`,
    ],
  ])('ссылка у вопроса в виде «%s» проверяется и для сохранённого ответа', (_name, html) => {
    const saved = (href: string) =>
      fieldsOf(html(href), 'Acme', { companyRules: true }).find((one) => one.saved !== undefined)
        ?.saved;
    expect(saved('/policies')).toBe('yes');
    expect(saved('/legal/arbitration-agreement')).toBeUndefined();
  });

  it('Dayforce: в подписи только сама галочка, а текст окна оставляет её кандидату', () => {
    const [agree] =
      fieldsOf(`<div test-id="manual-application-dayforce-jobs"><h1>Candidate Info</h1></div>
      <div><h2>Cookie Preferences</h2><p>By clicking "Accept" you also allow optional advertising.</p><button>Accept</button></div>
      <div><div role="dialog"><h2>Privacy Policy</h2><div><p>Please review the policy below. We collect background check information.</p></div>
      <div><label><input type="checkbox" name="agree" test-id="client-privacy-policy-modal-agree-checkbox"> I agree to the Privacy Statement</label></div>
      <button>Save</button></div></div>`);
    expect(agree?.label).toBe('I agree to the Privacy Statement');
    expect(agree?.mandated).toBeUndefined();
    expect(agree?.isPolicyMandated).toBeUndefined();
    expect(isOwnProcessing(agree!)).toBe(false);
  });

  it('галочку с непоказанным текстом не ставит и сохранённый ответ', () => {
    const [agree] = fieldsOf(
      `<div test-id="manual-application-dayforce-jobs"><h1>Candidate Info</h1></div>
      <div role="dialog"><div><p>Arbitration applies to every dispute.</p></div>
      <div><label><input type="checkbox" name="agree" test-id="client-privacy-policy-modal-agree-checkbox"> I agree to comply with the company's policies</label></div></div>`,
      'Acme',
      { companyRules: true },
    );
    expect(agree?.unread).toBe(true);
    expect(agree?.saved).toBeUndefined();
    expect(mandatedValue(agree!)).toBeNull();
    expect(mandatedValue({ ...agree!, saved: 'yes' })).toBeNull();
  });

  const STATEMENT = 'By submitting you certify that the facts set forth above are true.';
  const tick = (above: string) =>
    `<div>${above}<input id="a" type="checkbox" name="ack" required><label for="a">${STATEMENT} I accept the above acknowledgement</label></div>`;
  const labelOf = (above: string) =>
    fieldsOf(tick(above)).find((one) => one.kind === 'checkbox')?.label;

  it('заголовок и текст над галочкой, уже сказанные подписью, не повторяются', () => {
    const said = `<h3>Acknowledgement</h3><p>${STATEMENT.slice(0, -1)}* (required)</p>`;
    expect(labelOf(said)).toBe(`${STATEMENT} I accept the above acknowledgement`);
  });

  it('новые слова над галочкой добавляются и рядом с повтором', () => {
    const more = `<h3>Acknowledgement</h3><p>${STATEMENT}</p><p>You waive any right to a jury.</p>`;
    const label = labelOf(more)!;
    expect(label).toContain('You waive any right to a jury.');
    expect(label.split(STATEMENT)).toHaveLength(2);
  });

  it('у согласия есть открываемые ссылки с названиями работодателя', () => {
    const [two] = fieldsOf(
      box(
        `I accept the ${link('/privacy', 'Privacy Policy')} and ${link('/notice', 'Candidate Notice')}`,
      ),
    ).filter((one) => one.kind === 'checkbox');
    expect(two?.anchors).toEqual([
      { url: `https://${HOST}/privacy`, text: 'Privacy Policy' },
      { url: `https://${HOST}/notice`, text: 'Candidate Notice' },
    ]);
    const [dayforce] =
      fieldsOf(`<div test-id="manual-application-dayforce-jobs"><h1>Candidate Info</h1></div>
      <div role="dialog"><label><input type="checkbox" name="agree" test-id="client-privacy-policy-modal-agree-checkbox"> I agree to the Privacy Statement</label></div>`);
    expect(dayforce?.anchors).toEqual([{ url: dayforce?.link, text: 'Privacy Statement' }]);
  });
});
