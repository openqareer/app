import { describe, expect, it } from 'vitest';
import { isBareTermsLabel, isTicked, linksToRules, mandatedLabel, signsTruth } from './atsMandatedLabel';

const TRUTH = 'I certify that the information provided is true';

describe('B1012: какие обязательные галочки поручено ставить', () => {
  it.each([
    ['I agree to the terms and conditions & privacy policy This field is required.', 'terms'],
    ['I agree to the terms and conditions & privacy policy', 'terms'],
    ['I have read and accept the privacy policy *', 'terms'],
    ['I accept the Privacy Policy and Terms of Use', 'terms'],
    ['Do you agree to the website terms and conditions?', 'terms'],
    ['Я принимаю условия использования сайта', 'terms'],
    ['Согласен с политикой конфиденциальности и условиями сервиса', 'terms'],
    ['Ознакомлена и согласна с правилами сайта', 'terms'],
    ['(Required) Allow us to process your personal information.', 'processing'],
    ['I agree to the processing of my personal data for recruitment purposes as described in the Privacy Notice and the Applicant Privacy Policy', 'processing'],
    ['I hereby certify that the information provided on this application and any accompanying resume is true and complete to the best of my knowledge.', 'truth'],
    ['I certify that the information provided in this application is true and complete to the best of my knowledge. I understand that false or incomplete information may result in disqualification from employment consideration.', 'truth'],
    ['I confirm that all the information I have provided is true, accurate and complete', 'truth'],
    ['Подтверждаю, что сведения в отклике достоверны', 'truth'],
  ])('ставит: %s', (label, kind) => expect(mandatedLabel(label)).toBe(kind));

  it.each([
    'I agree to receive text messages about my application',
    'I consent to receive SMS messages',
    'I agree to the terms and to receive marketing emails',
    'I agree to the terms and conditions. Send me the newsletter.',
    'I agree to the processing of my personal data for other positions',
    'I agree to the privacy policy and to sharing my data with partners',
    'I agree to the privacy policy of our partners',
    'I consent to the transfer of my personal data to third parties',
    'By checking this box, I agree to allow Acme to store and process my data for the purpose of considering my application for employment.',
    'Согласен на обработку персональных данных и их передачу партнёрам',
    'Согласен с условиями и рассылкой новостей',
    'Согласен с условиями договора',
    'I certify that answers given herein are true and complete. I authorize Acme and its agents to conduct an investigation of all statements contained in this application.',
    'I certify that all information I will provide as part of this application and the hiring process will be true and complete.',
    'I certify that the information is true and that I am at least 18 years of age',
    'I confirm that I have the right to work and the information is correct',
    'I confirm that based on the information given I can complete a 12-month assignment',
    'I acknowledge the job details and accept the correct shift pattern',
    'By checking this box you confirm you full working rights with no restrictions.',
    'I agree to the terms, including binding arbitration',
    'I agree to the terms and accept any salary you propose',
    'I agree to work weekends under the terms',
    'I agree to the terms',
    'I agree with the terms and conditions',
    'I agree to these terms and conditions',
    'I accept all terms and conditions',
    'I have read and agree to these terms of use',
    'Do you accept the rules?',
    'Я принимаю условия',
    'Согласна с правилами',
    'I agree to the terms of employment',
    'I agree to be recorded and accept the terms and conditions',
    'I agree to let Acme process and publish my information',
    'I agree to the Terms. I will relocate at my own expense.',
    'I understand that false information may result in dismissal',
    `${TRUTH}. I understand that false information may result in termination and I waive all claims`,
    'I understand that I am required to abide by all rules and regulations of Acme.',
    'I am not a robot',
    'I do not agree to the terms',
    'Не согласен с условиями',
    'I have read the job description',
    'Yes',
    '',
    `I agree to the terms ${'x'.repeat(2_000)}`,
  ])('оставляет кандидату: %s', (label) => expect(mandatedLabel(label)).toBeNull());

  it('без новой редакции поручения условия и верность сведений остаются кандидату', () => {
    const scope = { policy: true, terms: false };
    expect(isTicked(TRUTH, scope)).toBe(false);
    expect(isTicked('I agree to the terms of use', scope)).toBe(false);
    expect(isTicked('I accept the privacy policy', scope)).toBe(true);
    expect(isTicked('I accept the privacy policy', { policy: false, terms: false })).toBe(false);
    expect(isTicked(TRUTH, { policy: true, terms: true })).toBe(true);
  });

  it.each(['I agree to the terms', 'I agree with the terms and conditions', 'I accept your conditions *', 'Я принимаю условия', 'Согласна с правилами'])(
    'условия без слова, чьи они, узнаются отдельно: %s',
    (label) => expect(isBareTermsLabel(label)).toBe(true),
  );

  it.each([
    'I agree to the terms of employment',
    'I agree to the terms, including binding arbitration',
    'Согласен с условиями работы',
    'I agree to the terms and to receive offers',
  ])('лишнее слово — уже не просто условия: %s', (label) => expect(isBareTermsLabel(label)).toBe(false));

  it.each([
    ['https://www.lever.co/terms-of-service', true],
    ['https://acme.com/legal/privacy-policy', true],
    ['https://careers.acme.com/politika', true],
    ['https://acme.com/legal/terms_of_use.html?lang=en', true],
    ['https://acme.com/', false],
    ['https://acme.com/terms/relocation', false],
    ['https://acme.com/relocation/terms', false],
    ['https://acme.com/hr/terms', false],
    ['https://acme.com/hr-us/terms', false],
    ['https://acme.com/hr-hr/terms', true],
    ['https://acme.com/jobs/terms', false],
    ['https://relocation.acme.com/terms', false],
    ['https://hr.acme.com/terms', false],
    ['https://staff.acme.com/terms', false],
    ['https://acme.com/training-repayment/terms', false],
    ['https://acme.com/en-us/legal/privacy', true],
    ['https://acme.com/terms-of-work', false],
    ['https://acme.com/terms?doc=17', false],
    ['https://acme.com/terms#non-compete', false],
    ['https://acme.com/%61rbitration/terms', false],
    ['https://acme.com/employment-terms', false],
    ['https://acme.com/legal/arbitration-policy', false],
    ['https://ads.example.com/terms', false],
    ['https://acme.evil.com/terms', false],
    ['javascript:terms', false],
    [null, false],
  ])('ссылка ведёт на правила площадки или работодателя: %s → %s', (link, result) =>
    expect(linksToRules(link, 'jobs.lever.co', 'Acme')).toBe(result));

  it.each([
    ['talent.acme.com', true],
    ['relocation.acme.com', false],
    ['hr.acme.com', false],
    ['staff.acme.com', false],
    ['hr-portal.acme.com', false],
    ['myhr.acme.com', false],
    ['internal.acme.com', false],
  ])('правила на адресе самой формы: %s → %s', (host, result) =>
    expect(linksToRules(`https://${host}/terms`, host, 'Acme')).toBe(result));

  it.each([
    ['https://evil.github.io/terms', 'acme.github.io'],
    ['https://evil.msk.ru/terms', 'acme.msk.ru'],
    ['https://evil.azurewebsites.net/terms', 'acme.azurewebsites.net'],
  ])('чужой поддомен общего адреса — не та же площадка: %s', (link, host) =>
    expect(linksToRules(link, host, 'Other')).toBe(false));

  it('длинная враждебная подпись проверяется быстро', () => {
    const started = performance.now();
    mandatedLabel(`I agree to ${'the terms and conditions and '.repeat(17)}`);
    mandatedLabel(`I certify that ${'the information provided '.repeat(19)}`);
    expect(performance.now() - started).toBeLessThan(200);
  });
});

describe('B1012: подпись именем под «сведения верны»', () => {
  const TRUE = 'I certify that the information in this application is true and complete to the best of my knowledge';

  it.each([
    `${TRUE}. Signature *`,
    `${TRUE}. Please type your full name to sign`,
    `By typing my full name below, ${TRUE}`,
    `Electronic signature: ${TRUE}`,
    'Подтверждаю, что указанные сведения верны. Подпись (фамилия и имя)',
  ])('ставится: %s', (label) => expect(signsTruth(label)).toBe(true));

  it.each([
    'Signature',
    'Type your full name to sign',
    TRUE,
    `${TRUE} and I agree to at-will employment. Signature`,
    `${TRUE}. I authorize a background check. Signature`,
    `${TRUE}. Signature of parent or guardian`,
    `By typing my name, I accept the terms of employment`,
  ])('решает кандидат: %s', (label) => expect(signsTruth(label)).toBe(false));
});
