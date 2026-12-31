import { describe, expect, it } from 'vitest';
import {
  clearedChoice,
  needsConsent,
  planForm,
  type CandidateFacts,
  type PlanContext,
} from './atsFieldPlan';
import { namesEmployer } from './atsOwnConsent';
import { askedFields } from './atsQuestions';
import type { AtsField, AtsFormReport, AtsReceipt } from './atsFormTypes';
import { manualCaseAfterSubmit, manualCaseBeforeSubmit } from './atsManualReason';
import { hasApplyMandate, mandateScope } from './atsMandate';

const field = (key: string, label: string, extra: Partial<AtsField> = {}): AtsField => ({
  key,
  label,
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
  ...extra,
});
const box = (key: string, label: string, required = true, link: string | null = null): AtsField =>
  field(key, label, { kind: 'checkbox', required, link });

const resume = { name: 'cv.pdf', type: 'application/pdf', base64: 'AAAA' };
const facts: CandidateFacts = {
  firstName: 'Тест',
  lastName: 'Кандидат',
  email: 'candidate@example.com',
  phone: '+10000000000',
  linkedin: 'https://www.linkedin.com/in/example',
  resume,
  answers: {},
};
const context = (mandateAccepted: boolean): PlanContext => ({
  host: 'job-boards.greenhouse.io',
  mandateAccepted,
  now: new Date('2026-11-25T10:00:00.000Z'),
});
const plan = (fields: readonly AtsField[], mandate = true, answers: Record<string, string> = {}) =>
  planForm(fields, { ...facts, answers }, context(mandate));

describe('план заполнения формы работодателя', () => {
  it('ставит известные данные кандидата и файл резюме, остальное обязательное спрашивает', () => {
    const result = plan([
      field('id:first_name', 'First Name'),
      field('id:last_name', 'Last Name'),
      field('id:email', 'Email'),
      field('id:phone', 'Phone', { kind: 'tel' }),
      field('id:resume', 'Resume/CV', { kind: 'file' }),
      field('id:cover_letter', 'Cover Letter', { kind: 'file', required: false }),
      field('id:question_1', 'LinkedIn Profile', { required: false }),
      field('id:question_2', 'What are your salary expectations?'),
      field('id:question_3', 'Anything else?', { required: false }),
    ]);
    expect(result.entries).toEqual([
      { key: 'id:first_name', value: 'Тест' },
      { key: 'id:last_name', value: 'Кандидат' },
      { key: 'id:email', value: 'candidate@example.com' },
      { key: 'id:phone', value: '+10000000000' },
      { key: 'id:resume', value: '', file: resume },
      { key: 'id:question_1', value: 'https://www.linkedin.com/in/example' },
    ]);
    expect(result.questions.map((item) => [item.key, item.reason])).toEqual([
      ['id:question_2', 'no_answer'],
    ]);
  });

  describe('B922: письмо в поле-файл', () => {
    const letterFile = { name: 'Т Cover Letter.pdf', type: 'application/pdf', base64: 'AA==' };
    const withLetter = (...fields: AtsField[]) =>
      planForm(fields, { ...facts, coverLetter: 'Здравствуйте!', letterFile }, context(true));
    const file = field('id:cover_letter', 'Cover Letter', { kind: 'file', required: false });

    it('необязательное поле письма получает файл, резюме остаётся резюме', () => {
      const cv = field('id:resume', 'Resume/CV', { kind: 'file' });
      expect(withLetter(cv, file).entries).toEqual([
        { key: 'id:resume', value: '', file: resume },
        { key: 'id:cover_letter', value: '', file: letterFile },
      ]);
    });

    it('письмо стоит текстом: необязательный файл не нужен, обязательный получает его', () => {
      const text = field('id:letter', 'Cover letter', { kind: 'textarea', required: false });
      const entry = { key: 'id:letter', value: 'Здравствуйте!' };
      expect(withLetter(text, file).entries).toEqual([entry]);
      expect(withLetter(text, { ...file, required: true }).entries).toEqual([
        entry,
        { key: 'id:cover_letter', value: '', file: letterFile },
      ]);
    });

    it('другой файл и поле «Резюме и письмо» письмом не занимаются', () => {
      const other = field('id:p', 'Portfolio', { kind: 'file', required: false });
      const both = field('id:r', 'CV / Cover letter', { kind: 'file' });
      expect(withLetter(other, both).entries).toEqual([{ key: 'id:r', value: '', file: resume }]);
    });
  });

  it('согласие на обработку ставит только при принятом поручении и пишет его в журнал', () => {
    const consent = box(
      'id:gdpr',
      'I consent to the processing of my personal data',
      true,
      'https://acme.example/privacy',
    );
    const accepted = plan([consent], true);
    expect(accepted.entries).toEqual([{ key: 'id:gdpr', value: 'true' }]);
    expect(accepted.consents).toEqual([
      {
        key: 'id:gdpr',
        text: 'I consent to the processing of my personal data',
        link: 'https://acme.example/privacy',
        host: 'job-boards.greenhouse.io',
        at: '2026-11-25T10:00:00.000Z',
      },
    ]);
    const without = plan([consent], false);
    expect(without.entries).toEqual([]);
    expect(without.consents).toEqual([]);
    expect(without.questions[0]?.reason).toBe('consent_needs_mandate');
  });

  it('необязательную галочку обработки не ставит даже по ответу кандидата', () => {
    const consent = box('id:gdpr', 'I consent to the processing of my personal data', false);
    const cases: Record<string, string>[] = [{}, { 'id:gdpr': 'true' }];
    for (const answers of cases) {
      expect(plan([consent], true, answers)).toEqual({ entries: [], questions: [], consents: [] });
    }
  });

  it('ответ кандидата на обязательную галочку обработки тоже требует поручения и пишется в журнал', () => {
    const consent = box('id:gdpr', 'I consent to the processing of my personal data');
    const accepted = plan([consent], true, { 'id:gdpr': 'true' });
    expect(accepted.entries).toEqual([{ key: 'id:gdpr', value: 'true' }]);
    expect(accepted.consents.map((item) => item.key)).toEqual(['id:gdpr']);
    const without = plan([consent], false, { 'id:gdpr': 'true' });
    expect(without.entries).toEqual([]);
    expect(without.questions.map((item) => item.reason)).toEqual(['consent_needs_mandate']);
    const refused = plan([consent], true, { 'id:gdpr': 'false' });
    expect(refused.entries).toEqual([]);
    expect(refused.consents).toEqual([]);
    expect(refused.questions.map((item) => item.reason)).toEqual(['no_answer']);
  });

  it('галочка с фактом и обработкой сразу ждёт ответа кандидата и пишется как согласие', () => {
    const mixed = box('id:m', 'I certify this is true and consent to processing of my data');
    expect(plan([mixed]).questions.map((item) => item.reason)).toEqual(['fact_needed']);
    const answered = plan([mixed], true, { 'id:m': 'true' });
    expect(answered.entries).toEqual([{ key: 'id:m', value: 'true' }]);
    expect(answered.consents.map((item) => item.key)).toEqual(['id:m']);
    expect(plan([mixed], false, { 'id:m': 'true' }).entries).toEqual([]);
  });

  it('согласие списком: «да» кандидата требует поручения и журнала, «нет» — это не согласие', () => {
    const list = field('id:l', 'I consent to the processing of my personal data', {
      kind: 'select',
      options: [
        { value: '1', label: 'Yes' },
        { value: '0', label: 'No' },
      ],
    });
    expect(plan([list], true, { 'id:l': '1' }).consents.map((item) => item.key)).toEqual(['id:l']);
    expect(plan([list], false, { 'id:l': '1' }).entries).toEqual([]);
    const no = plan([list], true, { 'id:l': 'No' });
    expect(no.entries).toEqual([{ key: 'id:l', value: 'No' }]);
    expect(no.consents).toEqual([]);
  });

  it.each(['Я даю согласие', 'Даю согласие', 'Я согласна', 'I give my consent'])(
    '«%s» в списке — согласие: поручение и журнал',
    (label) => {
      const options = [
        { value: '1', label },
        { value: '0', label: 'Я не даю согласие' },
      ];
      const list = field('id:l', 'Обработка персональных данных', { kind: 'select', options });
      const given = plan([list], true, { 'id:l': '1' });
      expect(given.consents.map((item) => item.key)).toEqual(['id:l']);
      expect(plan([list], false, { 'id:l': '1' }).entries).toEqual([]);
      expect(plan([list], true, { 'id:l': '0' }).consents).toEqual([]);
    },
  );

  it('согласие среди нескольких галочек одного вопроса тоже требует поручения и журнала', () => {
    const options = ['Москва', 'Даю согласие на обработку персональных данных'].map((label) => ({
      value: label,
      label,
    }));
    const group = field('name:g', 'Отметьте нужное', { kind: 'checkbox_group', options });
    const both = { 'name:g': options.map((option) => option.value).join('\n') };
    expect(plan([group], true, both).consents.map((item) => item.key)).toEqual(['name:g']);
    expect(plan([group], false, both).entries).toEqual([]);
    expect(plan([group], true, { 'name:g': 'Москва' }).consents).toEqual([]);
  });

  it('рассылки и хранение на будущее не ставит никогда, даже по ответу; обязательные — вопрос', () => {
    const fields = [
      box('id:news', 'Send me job alerts and marketing emails', false),
      box('id:keep', 'Retain my personal data for future opportunities', false),
      box('id:keep2', 'Keep my application on file for future openings'),
      box('id:ru', 'Согласен на хранение данных для будущих вакансий', false),
    ];
    const result = plan(fields, true, { 'id:news': 'true', 'id:keep': 'true' });
    expect(result.entries).toEqual([]);
    expect(result.consents).toEqual([]);
    expect(result.questions.map((item) => [item.key, item.reason])).toEqual([
      ['id:keep2', 'optional_consent_required'],
    ]);
  });

  it.each([
    'I want to receive communications',
    'Send me updates about new roles',
    'You may contact me about other jobs',
    'Join our talent pool',
    'Согласен получать рекламные материалы',
    'Включить в кадровый резерв',
  ])('«%s» не ставится', (label) => {
    const result = plan([box('id:m', label, false), box('id:r', label)], true, { 'id:r': 'true' });
    expect(result.entries).toEqual([]);
    expect(result.questions.map((item) => item.reason)).toEqual(['optional_consent_required']);
  });

  it('составную галочку «обработка и рассылка» ставит только кандидат, с записью в журнал', () => {
    const label = 'I agree to the Privacy Policy and to receive marketing communications';
    for (const required of [true, false]) {
      const mixed = box('id:m', label, required);
      expect(plan([mixed]).entries).toEqual([]);
      const given = plan([mixed], true, { 'id:m': 'true' });
      expect(given.entries).toEqual([{ key: 'id:m', value: 'true' }]);
      expect(given.consents.map((item) => item.key)).toEqual(['id:m']);
      expect(plan([mixed], false, { 'id:m': 'true' }).entries).toEqual([]);
      expect(plan([mixed], true, { 'id:m': 'false' }).entries).toEqual([]);
    }
  });

  it('вопрос с полем для текста рассылкой не считается', () => {
    const essay = field('id:e', 'Describe your marketing communications experience');
    expect(plan([essay]).questions.map((item) => item.reason)).toEqual(['no_answer']);
    expect(plan([essay], true, { 'id:e': 'Пять лет' }).entries).toHaveLength(1);
  });

  it('факты о кандидате берёт только из его ответа, иначе спрашивает', () => {
    const yesNo = [
      { value: '1', label: 'Yes' },
      { value: '0', label: 'No' },
    ];
    const fields = [
      field('id:q1', 'Are you legally authorized to work in the country?', {
        kind: 'combobox',
        options: yesNo,
      }),
      field('id:q2', 'Will you require visa sponsorship?', {
        kind: 'select',
        options: yesNo,
        required: false,
      }),
      box('id:q3', 'I certify that the information is true and accurate'),
      field('id:q4', 'Have you ever been convicted of a crime?', { kind: 'radio', options: yesNo }),
    ];
    expect(plan(fields).entries).toEqual([]);
    expect(plan(fields).questions.map((item) => item.reason)).toEqual(Array(4).fill('fact_needed'));
    const answered = plan(fields, true, { 'id:q1': 'Yes', 'id:q3': 'true' });
    expect(answered.entries).toEqual([
      { key: 'id:q1', value: 'Yes' },
      { key: 'id:q3', value: 'true' },
    ]);
    expect(answered.consents).toEqual([]);
    expect(answered.questions.map((item) => item.key)).toEqual(['id:q2', 'id:q4']);
  });

  it('в демографии выбирает отказ от ответа, а без такого варианта оставляет пустым или спрашивает', () => {
    const decline = [
      { value: '1', label: 'Female' },
      { value: '3', label: 'Prefer not to say' },
    ];
    const noDecline = [{ value: '1', label: 'Yes' }];
    const result = plan([
      field('id:g', 'What gender do you identify as?', {
        kind: 'combobox',
        options: decline,
        required: false,
      }),
      field('id:d', 'Do you identify as a person with a disability?', {
        kind: 'select',
        options: noDecline,
      }),
      field('id:v', 'Veteran status', { kind: 'select', options: noDecline, required: false }),
    ]);
    expect(result.entries).toEqual([{ key: 'id:g', value: 'Prefer not to say' }]);
    expect(result.questions.map((item) => [item.key, item.reason])).toEqual([
      ['id:d', 'demographic'],
    ]);
  });

  it('неузнанную обязательную галочку не ставит, а спрашивает; необязательную не трогает', () => {
    const result = plan([
      box('id:x', 'I accept the Candidate Code'),
      box('id:y', 'Tick if you like', false),
    ]);
    expect(result.entries).toEqual([]);
    expect(result.questions.map((item) => [item.key, item.reason])).toEqual([
      ['id:x', 'unknown_checkbox'],
    ]);
  });
});

describe('поручение и коды причин для очереди', () => {
  it.each([
    ['v1.4', { policy: true, terms: true }],
    ['v1.3', { policy: true, terms: false }],
    ['v1.2', { policy: false, terms: false }],
    ['v1.1', { policy: false, terms: false }],
  ])('какие галочки называет %s', (version, scope) => {
    expect(mandateScope([`actions_on_behalf-${version}`])).toEqual(scope);
  });

  it('поручение на отклик по нажатию дают v1.1, v1.2 и v1.3, но не v1.0', () => {
    expect(hasApplyMandate(['actions_on_behalf-v1.3'])).toBe(true);
    expect(hasApplyMandate(['actions_on_behalf-v1.2'])).toBe(true);
    expect(hasApplyMandate(['terms-v3', 'actions_on_behalf-v1.1'])).toBe(true);
    expect(hasApplyMandate(['actions_on_behalf-v1.0'])).toBe(false);
    expect(hasApplyMandate([])).toBe(false);
  });

  const report = (state: AtsFormReport['state']): AtsFormReport => ({
    state,
    adapter: 'greenhouse',
    host: 'job-boards.greenhouse.io',
    form: {},
  });
  const receipt = (outcome: AtsReceipt['outcome'], invalidKeys: string[] = []): AtsReceipt => ({
    outcome,
    reason: null,
    host: 'boards.greenhouse.io',
    path: '/acme/jobs/1',
    pressedAtMs: 1,
    fieldKeys: [],
    invalidKeys,
  });

  it('до отправки называет причину и отдаёт собранные ответы, файл — именем', () => {
    const ready = plan([
      field('id:first_name', 'First Name'),
      field('id:resume', 'Resume', { kind: 'file' }),
    ]);
    expect(manualCaseBeforeSubmit(report('ready'), ready)).toBeNull();
    expect(manualCaseBeforeSubmit(report('account_required'), null)?.code).toBe('account');
    expect(manualCaseBeforeSubmit(report('captcha'), ready)).toEqual({
      code: 'captcha',
      host: 'job-boards.greenhouse.io',
      prepared: [
        { key: 'id:first_name', value: 'Тест' },
        { key: 'id:resume', value: 'cv.pdf' },
      ],
      fieldKeys: [],
    });
    const asks = plan([field('id:q', 'Salary?')]);
    expect(manualCaseBeforeSubmit(report('ready'), asks)).toMatchObject({
      code: 'unknown_field',
      fieldKeys: ['id:q'],
    });
  });

  it('после нажатия «отправлено» — только подтверждение доски', () => {
    const ready = plan([field('id:first_name', 'First Name')]);
    expect(manualCaseAfterSubmit(receipt('confirmed'), ready)).toBeNull();
    expect(manualCaseAfterSubmit(receipt('unconfirmed'), ready)?.code).toBe('unconfirmed');
    const again = { ...receipt('not_submitted'), reason: 'already_submitted' as const };
    expect(manualCaseAfterSubmit(again, ready)?.code).toBe('unconfirmed');
    expect(manualCaseAfterSubmit(receipt('captcha'), ready)?.code).toBe('captcha');
    expect(manualCaseAfterSubmit(receipt('rejected', ['id:email']), ready)).toMatchObject({
      code: 'rejected_form',
      fieldKeys: ['id:email'],
    });
  });
});

describe('B922: форма уходит без нажатия кандидата', () => {
  const auto = (fields: readonly AtsField[], answers: Record<string, string> = {}) =>
    planForm(fields, { ...facts, answers }, { ...context(true), automatic: true });

  it.each([
    'I consent to the processing of my personal data for this application',
    'I agree to the processing of my personal data in accordance with the Privacy Policy. *',
    'Даю согласие на обработку персональных данных в соответствии с 152-ФЗ',
    'Согласен на обработку персональных данных в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных»',
    'Даю согласие на обработку моих персональных данных согласно ФЗ-152',
    'Даю согласие на обработку персональных данных',
    'Я согласен на обработку моих персональных данных в соответствии с политикой конфиденциальности',
  ])('обязательная галочка об обработке данных ставится и попадает в журнал: %s', (label) => {
    const result = auto([box('id:gdpr', label)]);
    expect(result.entries).toEqual([{ key: 'id:gdpr', value: 'true' }]);
    expect(result.consents).toMatchObject([{ key: 'id:gdpr', text: label }]);
  });

  it('обработка данных самим работодателем: только его имя и только эта цель', () => {
    const named = (label: string) => namesEmployer(label, 'Acme Inc.');
    expect(named('I consent to Acme processing my personal data')).toBe(true);
    expect(
      named('I consent to Acme, Inc. processing my personal data for this application *'),
    ).toBe(true);
    expect(named('I consent to Globex processing my personal data')).toBe(false);
    expect(named('I consent to Acme and its partners processing my personal data')).toBe(false);
    expect(named('I consent to Acme processing my personal data for marketing')).toBe(false);
    expect(named(`${'.'.repeat(40_000)}x`)).toBe(false);
    expect(namesEmployer('I consent to  processing my personal data', '')).toBe(false);
    const field = box('id:gdpr', 'I consent to Acme processing my personal data');
    expect(auto([field]).entries).toEqual([]);
    expect(auto([{ ...field, namesEmployer: true }]).entries).toEqual([
      { key: 'id:gdpr', value: 'true' },
    ]);
  });

  it.each([
    'I agree to the privacy policy of our partners',
    'I accept the Privacy Policy and Terms of Use',
    'I have read the Privacy Notice and certify that my answers are true',
    'Согласен с политикой конфиденциальности и условиями сервиса',
    'I agree to the processing of my personal data and sharing it with third parties',
    'Согласен на обработку персональных данных и передачу третьим лицам',
    'I consent to the processing of my personal data and offers from your partners',
    'Согласен на обработку персональных данных и получение информационных сообщений',
  ])('и при отправке по нажатию эту галочку ставит только сам кандидат: %s', (label) => {
    const consent = box('id:x', label);
    for (const automatic of [true, false]) {
      const result = planForm(
        [consent],
        { ...facts, answers: {} },
        { ...context(true), automatic },
      );
      expect(result.entries).toEqual([]);
      expect(result.questions).toHaveLength(1);
    }
    expect(askedFields([consent])).toEqual([consent]);
    expect(plan([consent], true, { 'id:x': 'true' }).consents.map((item) => item.key)).toEqual([
      'id:x',
    ]);
  });

  it.each([
    'I agree to the Privacy Statement',
    'I accept the privacy policy',
    'I have read and agree to the Privacy Notice. *',
    'Согласен с политикой конфиденциальности',
    'Принимаю политику конфиденциальности',
  ])(
    'галочку политики ставит поручение v1.3 с записью, при v1.2 её ставит кандидат: %s',
    (label) => {
      const link = 'https://acme.example/privacy';
      const before = { ...box('id:x', label), link };
      const policy = { ...before, isPolicyMandated: true as const };
      expect(plan([before]).entries).toEqual([]);
      expect(askedFields([before])).toEqual([before]);
      for (const automatic of [true, false]) {
        const context_ = { ...context(true), automatic };
        const result = planForm([policy], { ...facts, answers: {} }, context_);
        expect(result.entries).toEqual([{ key: 'id:x', value: 'true' }]);
        expect(result.consents).toMatchObject([{ key: 'id:x', text: label, link }]);
      }
      expect(askedFields([policy])).toEqual([]);
      expect(plan([policy], false).entries).toEqual([]);
      expect(plan([{ ...policy, required: false }]).entries).toEqual([]);
    },
  );

  it('B1012: поручённая галочка ставится с записью и не спрашивается, необязательная и без поручения — нет', () => {
    const label = 'I certify that the information provided is true and complete';
    const mandated = { ...box('id:x', label), mandated: 'truth' as const };
    for (const automatic of [true, false]) {
      const result = planForm(
        [mandated],
        { ...facts, answers: {} },
        { ...context(true), automatic },
      );
      expect(result.entries).toEqual([{ key: 'id:x', value: 'true' }]);
      expect(result.consents).toMatchObject([{ key: 'id:x', text: label }]);
    }
    expect(askedFields([mandated])).toEqual([]);
    expect(plan([mandated], false).entries).toEqual([]);
    expect(plan([{ ...mandated, required: false }]).entries).toEqual([]);
    expect(askedFields([box('id:x', label)])).toHaveLength(1);
  });

  it('B1012: рядом с непроверенным письмом верность сведений в автоотклике подтверждает кандидат', () => {
    const truth = {
      ...box('id:x', 'I certify that the information provided is true'),
      mandated: 'truth' as const,
      isBesideLetter: true as const,
    };
    const result = (automatic: boolean, isLetterFactual = false) =>
      planForm(
        [truth],
        { ...facts, answers: {} },
        { ...context(true), automatic, isLetterFactual },
      );
    expect(result(true)).toMatchObject({
      entries: [],
      consents: [],
      questions: [{ reason: 'fact_needed' }],
    });
    expect(result(false).entries).toEqual([{ key: 'id:x', value: 'true' }]);
    // Письмо сверено с профилем: поручение подтверждает и его.
    expect(result(true, true)).toMatchObject({
      entries: [{ key: 'id:x', value: 'true' }],
      consents: [{ key: 'id:x' }],
    });
  });

  it('B1012: список подтверждается только единственным вариантом без своих условий', () => {
    const list = (...labels: string[]) => ({
      ...field('id:s', 'Do you agree to the terms and conditions?', {
        kind: 'radio',
        options: labels.map((text) => ({ value: text, label: text })),
      }),
      mandated: 'terms' as const,
    });
    expect(plan([list('Yes', 'No')])).toMatchObject({
      entries: [{ value: 'Yes' }],
      consents: [{ key: 'id:s' }],
    });
    expect(plan([list('Yes, and send me offers', 'No')]).entries).toEqual([]);
    expect(plan([list('Yes', 'I agree')]).entries).toEqual([]);
  });

  it.each(['radio', 'select', 'combobox'] as const)(
    'согласие в виде «%s» не ставится и с поручением: остаётся кандидату',
    (kind) => {
      const list = field('id:s', 'I consent to the processing of my personal data', {
        kind,
        options: ['Yes', 'No'].map((text) => ({ value: text, label: text })),
      });
      expect(plan([list])).toMatchObject({
        entries: [],
        consents: [],
        questions: [{ key: 'id:s', reason: 'no_answer' }],
      });
      // Вопрос не теряется: он в анкете кандидата до отправки, и его ответ ставится.
      expect(askedFields([list])).toEqual([list]);
      expect(plan([list], true, { 'id:s': 'Yes' }).entries).toEqual([
        { key: 'id:s', value: 'Yes' },
      ]);
    },
  );

  it.each([
    ['Receive our newsletter?', ['Yes', 'No'], 'Yes', 'No'],
    ['May we share your data with third parties?', ['Yes', 'No'], 'Yes', 'No'],
    [
      'Contact preferences',
      ['Send me job alerts', 'Do not contact'],
      'Send me job alerts',
      'Do not contact',
    ],
    ['Получать рассылку', ['Не возражаю', 'Нет, спасибо'], 'Не возражаю', 'Нет, спасибо'],
    ['Receive our newsletter?', ['Weekly', 'Monthly'], 'Weekly', null],
    ['Receive our newsletter?', ['Yes', 'No'], 'No', undefined],
    ['Получать рассылку', ['Нет возражений', 'Нет'], 'Нет возражений', 'Нет'],
    ['Receive our newsletter?', ['No problem', 'I do not object'], 'No problem', null],
    ['Preferred office', ['Berlin', 'London'], 'Berlin', undefined],
    ['Отдел', ['Информационные технологии', 'Продажи'], 'Информационные технологии', undefined],
  ])('выбранное страницей: %s %j', (label, options, held, expected) => {
    const list = field('id:s', label, {
      kind: 'radio',
      required: false,
      options: options.map((text) => ({ value: text, label: text })),
    });
    expect(clearedChoice(list, held)).toBe(expected);
  });

  it.each([
    'I agree to the privacy policy and to receive marketing communications',
    'I agree to the privacy policy and to sharing my personal data with third parties',
    'I accept the Terms of Service and Privacy Policy',
    'I do not consent to the processing of my personal data',
    'I agree that my personal data is transferred to group companies',
    'Согласие на обработку персональных данных и передачу третьим лицам',
    'Согласие на обработку персональных данных и рассылку новостей',
    'Не согласен на обработку персональных данных',
    'Keep my personal data for future opportunities',
    'I agree',
    'I agree to the processing of my personal data for advertising purposes',
    'I agree to my personal data being stored for 24 months for use in other recruitment procedures',
    'I consent to the processing of my personal data for future recruitment',
    'I agree to the privacy policy and to be contacted about similar jobs',
    'I agree that my personal data may be passed on to our clients',
    'I agree to my personal data being processed in the United States',
    'I consent to the processing of my personal data for research and statistical purposes',
    'I allow the company to keep my personal data for 2 years',
    'I consent to the processing of sensitive personal data about my religion',
    'I disagree with the privacy policy',
    'I object to the processing of my personal data',
    'Я против обработки моих персональных данных',
    'Даю согласие на обработку персональных данных для участия в других конкурсах',
    'Даю согласие на обработку персональных данных и получение предложений о работе',
    'Согласие на обработку персональных данных аффилированным лицам',
  ])('любая другая обязательная галочка остаётся кандидату: %s', (label) => {
    const result = auto([box('id:x', label)]);
    expect(result.entries).toEqual([]);
    expect(result.consents).toEqual([]);
    expect(needsConsent(result)).toBe(true);
  });

  it('необязательная галочка не ставится и отклик не держит', () => {
    const result = auto([
      box('id:x', 'I agree to the privacy policy', false),
      box('id:y', 'Send me job alerts', false),
    ]);
    expect(result).toEqual({ entries: [], questions: [], consents: [] });
  });

  it('согласие списком и ответом «Да» даёт только кандидат', () => {
    const options = [
      { value: '1', label: 'I agree' },
      { value: '2', label: 'No' },
    ];
    const list = field('id:s', 'Do you accept our privacy policy?', { kind: 'select', options });
    expect(needsConsent(auto([list]))).toBe(true);
    expect(needsConsent(auto([list], { 'id:s': '1' }))).toBe(true);
    expect(auto([list], { 'id:s': '1' }).consents).toEqual([]);
  });

  it('на вопросы о поле и национальности за кандидата не отвечаем и отказом', () => {
    const options = [{ value: '1', label: 'Prefer not to say' }];
    const gender = field('id:g', 'Gender', { kind: 'select', options });
    expect(auto([{ ...gender, required: false }]).entries).toEqual([]);
    expect(auto([gender]).questions).toMatchObject([{ reason: 'demographic' }]);
  });
});

describe('B1012: письмо по имени поля при любой подписи', () => {
  it.each([
    'id:hiring-manager-message-input',
    'id:candidate_job_applications_attributes_0_cover_letter',
    'id:cover_letter',
    'name:cCoverLetter',
    'name:candidate.coverLetterFile',
    'name:coverLetterFileId',
    'id:jobPostingApplication_files_coverLetter',
    'id:btn-coverLetter',
  ])('%s: письмо входит в план', (key) => {
    for (const kind of ['text', 'textarea'] as const) {
      const letter = field(key, 'Let the company know about your interest working there', {
        kind,
        required: false,
      });
      expect(
        planForm([letter], { ...facts, coverLetter: 'Письмо' }, context(true)).entries,
      ).toEqual([{ key, value: 'Письмо' }]);
    }
  });
});
