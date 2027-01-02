import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AtsEntry, AtsField, AtsFormReport, AtsReceipt } from './atsFormTypes';
import { planForm } from './atsFieldPlan';
import { questionIdOf } from './atsQuestions';
import {
  AUTO_SEND_COMMAND,
  formOf,
  runAtsForm,
  type AtsDesktop,
  type AtsForm,
  type AtsRunInput,
} from './atsRun';

const HOST = 'jobs.lever.co';
const field = (key: string, label: string, more: Partial<AtsField> = {}): AtsField => ({
  key,
  label,
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
  ...more,
});
const name = field('id:name', 'Full name');
const resume = field('id:resume', 'Resume', { kind: 'file' });
const gdpr = field('id:gdpr', 'I consent to the processing of my personal data', {
  kind: 'checkbox',
});
const why = field('id:why', 'Why us?');
const report = (
  fields: readonly AtsField[],
  step: 'next' | 'submit' = 'submit',
): AtsFormReport => ({
  state: 'ready',
  adapter: 'lever',
  host: HOST,
  form: { fields, step },
});
const receipt = (more: Partial<AtsReceipt> = {}): AtsReceipt => ({
  outcome: 'confirmed',
  reason: null,
  host: HOST,
  path: '/acme/1/thanks',
  pressedAtMs: 5,
  fieldKeys: [],
  invalidKeys: [],
  ...more,
});

const desktop = {
  fillAtsForm: vi.fn(),
  submitAtsForm: vi.fn(),
  readAtsForm: vi.fn(),
  readAtsOptions: vi.fn(),
  nextAtsStep: vi.fn(),
};
const journal = { record: vi.fn(), result: vi.fn() };
const run = (form: AtsForm, more: Partial<AtsRunInput> = {}) =>
  runAtsForm(
    form,
    {
      vacancyId: 'v1',
      applicationId: 'a1',
      employer: 'Acme',
      letter: 'Здравствуйте!',
      facts: {},
      resume: { name: 'cv.pdf', type: 'application/pdf', base64: 'AA==' },
      draft: { [questionIdOf(name)]: 'Марина', [questionIdOf(why)]: 'Продукт' },
      now: () => new Date(0),
      ...more,
    },
    { desktop: desktop as unknown as AtsDesktop, journal, newId: () => 'id' },
  );
const form = (...fields: AtsField[]) => formOf(report(fields), HOST, 'Acme') as AtsForm;

beforeEach(() => {
  vi.resetAllMocks();
  desktop.fillAtsForm.mockImplementation(async (_: string, entries: readonly AtsEntry[]) => ({
    results: Object.fromEntries(entries.map(({ key }) => [key, 'set'])),
    values: Object.fromEntries(entries.map(({ key, value, file }) => [key, file?.name ?? value])),
  }));
  desktop.submitAtsForm.mockResolvedValue(receipt());
});

const LIMITS = { min: 0, max: 50_000, step: 500, unit: '$' };
const pay = field('id:pay', 'Salary, monthly', { kind: 'range', limits: LIMITS });

describe('числовое поле формы', () => {
  const answer = (text: string, more: Partial<AtsField> = {}) =>
    run(form({ ...pay, ...more }, resume), { draft: { [questionIdOf(pay)]: text } });

  it('число в границах уходит числом', async () => {
    expect((await answer('5 000')).kind).toBe('sent');
    expect(desktop.fillAtsForm.mock.calls[0]![1]).toContainEqual({ key: 'id:pay', value: '5000' });
  });

  it.each(['от 5 000 $', '7300', '60000'])('%s: форма не трогается, нажатия нет', async (text) => {
    expect((await answer(text, { required: false })).kind).toBe('ask');
    expect(desktop.fillAtsForm).not.toHaveBeenCalled();
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it('без ответа кандидата ползунок остаётся вопросом, нажатия нет', async () => {
    expect((await answer('')).kind).toBe('ask');
    expect(desktop.fillAtsForm).not.toHaveBeenCalled();
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    'форма держит другое число (required %s): нажатия нет',
    async (required) => {
      desktop.fillAtsForm.mockResolvedValue({
        results: { 'id:pay': 'set', 'id:resume': 'set' },
        values: { 'id:pay': '25000', 'id:resume': 'cv.pdf' },
      });
      expect(await answer('5000', { required })).toMatchObject({
        kind: 'ask',
        rejected: ['id:pay'],
      });
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    },
  );
});

describe('отклик формой работодателя', () => {
  it('заполняет поля, ведёт согласие до одного нажатия и отдаёт квитанцию', async () => {
    const order: string[] = [];
    journal.record.mockImplementation(async () => void order.push('consent'));
    desktop.submitAtsForm.mockImplementation(async () => {
      order.push('press');
      return receipt();
    });
    expect(await run(form(name, resume, gdpr))).toEqual({ kind: 'sent', receipt: receipt() });
    expect(order).toEqual(['consent', 'press']);
    expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    expect(desktop.submitAtsForm.mock.calls[0]![1]).toMatchObject({
      'id:name': 'Марина',
      'id:resume': 'cv.pdf',
    });
  });

  it('вопрос без ответа возвращается кандидату, кнопка не нажата', async () => {
    const result = await run(form(name, why), { draft: { [questionIdOf(name)]: 'Марина' } });
    expect(result.kind).toBe('ask');
    expect(desktop.fillAtsForm).not.toHaveBeenCalled();
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it('ответ открыл новый вопрос: страница читается снова, он уходит кандидату', async () => {
    desktop.fillAtsForm.mockResolvedValue({
      results: { 'id:name': 'set' },
      values: { 'id:name': 'Марина', 'id:why': '' },
    });
    desktop.readAtsForm.mockResolvedValue(report([name, why]));
    const result = await run(form(name), { draft: { [questionIdOf(name)]: 'Марина' } });
    expect(result).toMatchObject({ kind: 'ask', form: { page: [name, why] } });
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it('сайт не взял поле и тут же спросил новое: кандидат видит новое, а не отказ', async () => {
    const title = field('id:title', 'Position Title');
    desktop.fillAtsForm.mockResolvedValue({
      results: { 'id:name': 'set', 'id:title': 'field_missing' },
      values: { 'id:name': 'Марина', 'id:why': '' },
    });
    desktop.readAtsForm.mockResolvedValue(report([name, title, why]));
    const draft = { [questionIdOf(name)]: 'Марина', [questionIdOf(title)]: 'Director' };
    const result = await run(form(name, title), { draft });
    expect(result).toMatchObject({ kind: 'ask', form: { page: [name, title, why] } });
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it('поле, которое сайт записал сам и показал карточкой, считается заполненным', async () => {
    const title = field('id:title', 'Position Title');
    desktop.fillAtsForm.mockResolvedValue({
      results: { 'id:name': 'set', 'id:title': 'on_card' },
      values: { 'id:name': 'Марина' },
    });
    const draft = { [questionIdOf(name)]: 'Марина', [questionIdOf(title)]: 'Director' };
    expect((await run(form(name, title), { draft })).kind).toBe('sent');
  });

  it('поле без подписи не прячет остальные вопросы, а форма с ним не уходит', async () => {
    const nameless = field('id:q', '');
    const asked = form(name, nameless, why);
    expect(asked.page).toHaveLength(3);
    expect(await run(asked, { draft: {} })).toMatchObject({ kind: 'ask' });
    expect(await run(asked)).toMatchObject({ kind: 'manual' });
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it('на открывшийся вопрос кандидат уже ответил: второй раз не спрашивается', async () => {
    desktop.fillAtsForm.mockResolvedValue({
      results: { 'id:name': 'set', 'id:why': 'set' },
      values: { 'id:name': 'Марина', 'id:why': 'Продукт' },
    });
    desktop.readAtsForm.mockResolvedValue(report([name, why]));
    expect((await run(form(name))).kind).toBe('sent');
    expect(desktop.fillAtsForm).toHaveBeenCalledTimes(2);
  });

  it('список не взял текст: его варианты становятся вопросом', async () => {
    const city = field('id:city', 'City', { kind: 'combobox' });
    const options = [{ value: 'Berlin, Germany', label: 'Berlin, Germany' }];
    desktop.fillAtsForm.mockResolvedValue({ results: { 'id:city': 'no_option' }, values: {} });
    desktop.readAtsOptions.mockResolvedValue(options);
    const result = await run(form(city), { draft: { [questionIdOf(city)]: 'Berlin' } });
    expect(result).toMatchObject({ kind: 'ask', form: { page: [{ key: 'id:city', options }] } });
    expect(desktop.readAtsOptions).toHaveBeenCalledWith('v1', 'id:city', 'Berlin');
  });

  it('страница дорисовала поле резюме: оно заполняется без возврата на «Анкету»', async () => {
    desktop.fillAtsForm.mockResolvedValueOnce({
      results: { 'id:name': 'set' },
      values: { 'id:name': 'Марина', 'id:resume': '' },
    });
    desktop.readAtsForm.mockResolvedValue(report([name, resume]));
    expect((await run(form(name))).kind).toBe('sent');
    expect(desktop.fillAtsForm).toHaveBeenCalledTimes(2);
  });

  it('форма не взяла ответ: возвращается вопрос с отметкой', async () => {
    desktop.fillAtsForm.mockResolvedValue({ results: { 'id:name': 'set' }, values: {} });
    expect(await run(form(name))).toMatchObject({ kind: 'ask', rejected: ['id:name'] });
  });

  it('форма не взяла резюме: причина названа, кнопка не нажата', async () => {
    desktop.fillAtsForm.mockResolvedValue({
      results: { 'id:name': 'set', 'id:resume': 'upload_failed' },
      values: { 'id:name': 'Марина' },
    });
    expect(await run(form(name, resume))).toEqual({ kind: 'failed', rejected: 'resume' });
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it.each(['upload_failed', 'file_not_attached', 'fill_failed'])(
    'необязательное резюме, загрузка упала (%s): нажатия нет',
    async (code) => {
      desktop.fillAtsForm.mockResolvedValue({
        results: { 'id:name': 'set', 'id:resume': code },
        values: { 'id:name': 'Марина' },
      });
      const optional = { ...resume, required: false };
      expect(await run(form(name, optional))).toEqual({ kind: 'failed', rejected: 'resume' });
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    },
  );

  it.each(['text', 'textarea'] as const)(
    'письмо не взято полем %s: нажатия нет, даже если оно необязательное',
    async (kind) => {
      const letter = field('id:letter', 'Cover letter', { kind, required: false });
      desktop.fillAtsForm.mockResolvedValue({
        results: { 'id:name': 'set', 'id:letter': 'fill_failed' },
        values: { 'id:name': 'Марина' },
      });
      expect(await run(form(name, letter))).toEqual({ kind: 'failed', rejected: 'letter' });
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    },
  );

  it('B1012: форма берёт письмо, а в заполнение оно не вошло: нажатия нет', async () => {
    // Подпись-факт: поле остаётся кандидату, и план письмо в него не кладёт.
    const label = 'Are you authorized to work in the US?';
    const letter = field('id:cover_letter', label, { kind: 'textarea', required: false });
    expect(await run(form(name, resume, letter))).toEqual({ kind: 'failed', rejected: 'letter' });
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it('B1012: письмо, вставшее на первой странице, не теряется к отправке', async () => {
    const letter = field('id:cover_letter', 'Message', { kind: 'textarea', required: false });
    const first = formOf(report([name, letter], 'next'), HOST, 'Acme') as AtsForm;
    desktop.nextAtsStep.mockResolvedValue({ state: 'moved', form: report([resume]) });
    expect((await run(first)).kind).toBe('sent');
  });

  it('B1012: шаг не принял поле: показан вопрос, а не отказ площадки', async () => {
    const city = field('id:city', 'City');
    const first = formOf(report([name, city], 'next'), HOST, 'Acme') as AtsForm;
    desktop.nextAtsStep.mockResolvedValue({
      state: 'invalid',
      reason: null,
      invalidKeys: ['id:city'],
      form: null,
    });
    const draft = { [questionIdOf(name)]: 'Марина', [questionIdOf(city)]: 'Москва' };
    expect(await run(first, { draft })).toMatchObject({ kind: 'ask', rejected: ['id:city'] });
    expect((await run(first, { draft, automatic: true, isLetterFactual: true })).kind).toBe(
      'refused',
    );
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it('B1012: после «Далее» на странице остались поля первой: не дубль и не второй вопрос', async () => {
    const first = formOf(report([name, resume], 'next'), HOST, 'Acme') as AtsForm;
    desktop.nextAtsStep.mockResolvedValue({
      state: 'moved',
      reason: null,
      invalidKeys: [],
      form: report([name, why]),
    });
    expect((await run(first, { letter: '' })).kind).toBe('sent');
    expect(desktop.submitAtsForm.mock.calls[0]![1]).toMatchObject({ 'id:why': 'Продукт' });
  });

  it.each([
    ['та же галочка записывается один раз', gdpr.label, 1],
    [
      'галочка с другими словами — новое согласие',
      `${gdpr.label} in accordance with the Privacy Policy`,
      2,
    ],
  ])('B1012: после «Далее» согласие осталось на странице: %s', async (_, label, records) => {
    const first = formOf(report([name, resume, gdpr], 'next'), HOST, 'Acme') as AtsForm;
    desktop.nextAtsStep.mockResolvedValue({
      state: 'moved',
      reason: null,
      invalidKeys: [],
      form: report([{ ...gdpr, label }, why]),
    });
    expect((await run(first, { letter: '' })).kind).toBe('sent');
    expect(journal.record).toHaveBeenCalledTimes(records);
    expect(desktop.submitAtsForm.mock.calls[0]![2].consentIds).toHaveLength(records);
  });

  it('B1012: подпись, взятая из текста рядом, не подписывает за кандидата', () => {
    const typed: AtsField = {
      ...name,
      key: 'id:sign',
      label:
        'Electronic signature: I certify that the information in this application is true and complete to the best of my knowledge',
      autocomplete: null,
    };
    const signs = (unread: boolean) => {
      const read = formOf(report([{ ...typed, unread }, why]), HOST, 'Acme', undefined, {
        terms: true,
        policy: true,
      }) as AtsForm;
      return read.page[0]?.signs ?? false;
    };
    expect([signs(false), signs(true)]).toEqual([true, false]);
  });

  describe('B922: письмо файлом', () => {
    const letter = field('id:cover_letter', 'Cover Letter', { kind: 'file', required: false });
    const letterFile = { name: 'М Cover Letter.pdf', type: 'application/pdf', base64: 'AA==' };

    it('файл письма стоит в форме до нажатия', async () => {
      expect((await run(form(name, resume, letter), { letterFile })).kind).toBe('sent');
      expect(desktop.submitAtsForm.mock.calls[0]![1]).toMatchObject({
        'id:cover_letter': letterFile.name,
      });
    });

    it.each([
      ['форма отказала', 'file_not_attached', letterFile.name],
      ['поле осталось пустым', 'set', ''],
    ])('%s: нажатия нет', async (_name, result, held) => {
      desktop.fillAtsForm.mockResolvedValue({
        results: { 'id:name': 'set', 'id:cover_letter': result },
        values: { 'id:name': 'Марина', 'id:cover_letter': held },
      });
      expect(await run(form(name, letter), { letterFile })).toEqual({
        kind: 'failed',
        rejected: 'letter',
      });
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    });

    it.each([
      ['файл не собрался', null, letter],
      ['поле не берёт PDF', letterFile, { ...letter, accept: '.doc,.docx' }],
    ])('%s: письмо не пропускается молча, форма не тронута', async (_name, file, place) => {
      const result = await run(form(name, place), { letterFile: file });
      expect(result).toEqual({ kind: 'failed', rejected: 'letter' });
      expect(desktop.fillAtsForm).not.toHaveBeenCalled();
    });

    it('сайт отклонил письмо после нажатия — так и сказано', async () => {
      desktop.submitAtsForm.mockResolvedValue({
        ...{ outcome: 'rejected', reason: null, host: HOST, path: '/', pressedAtMs: 1 },
        ...{ fieldKeys: [], invalidKeys: ['id:cover_letter'] },
      });
      expect(await run(form(name, letter), { letterFile })).toEqual({
        kind: 'failed',
        rejected: 'letter_refused',
      });
    });

    it('обязательное поле письма приложение заполняет само', () => {
      expect(formOf(report([name, { ...letter, required: true }]), HOST, 'Acme')).toHaveProperty(
        'page',
      );
    });

    it('страницы пройдены, поля для письма нет: первый раз нажатия нет, второй — отклик', async () => {
      const moved = { state: 'moved', reason: null, invalidKeys: [], form: report([why]) };
      desktop.nextAtsStep.mockResolvedValue(moved);
      const start = formOf(report([name], 'next'), HOST, 'Acme') as AtsForm;
      const told = await run(start);
      expect(told.kind).toBe('no_letter');
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
      if (told.kind !== 'no_letter') return;
      expect((await run(told.form)).kind).toBe('sent');
      expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    });
  });

  it('нет файла для обязательного резюме — отклик уходит в очередь', async () => {
    expect(await run(form(name, resume), { resume: null })).toEqual({
      kind: 'manual',
      reason: 'other',
      host: HOST,
    });
  });

  it('проходит страницы и отправляет последнюю', async () => {
    desktop.nextAtsStep.mockResolvedValue({
      state: 'moved',
      reason: null,
      invalidKeys: [],
      form: report([why]),
    });
    const first = formOf(report([name], 'next'), HOST, 'Acme') as AtsForm;
    expect((await run(first, { letter: '' })).kind).toBe('sent');
    expect(desktop.nextAtsStep).toHaveBeenCalledTimes(1);
    expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
  });

  describe('без нажатия, несколько страниц', () => {
    const phone = field('id:phone', 'Phone', { kind: 'tel' });
    const moveTo = (...fields: AtsField[]) =>
      desktop.nextAtsStep.mockResolvedValue({
        state: 'moved',
        reason: null,
        invalidKeys: [],
        form: report(fields),
      });
    const auto = (fields: readonly AtsField[], more: Partial<AtsRunInput> = {}) =>
      run(formOf(report(fields, 'next'), HOST, 'Acme') as AtsForm, {
        automatic: true,
        draft: { [questionIdOf(name)]: 'Марина' },
        facts: { phone: '+79990000000', website: 'https://example.com' },
        ...more,
      });

    it('контакт второй страницы подставляется, отправка одна', async () => {
      moveTo(phone);
      expect((await auto([name, resume])).kind).toBe('sent');
      expect(desktop.fillAtsForm.mock.calls[1]![1]).toEqual([
        { key: 'id:phone', value: '+79990000000' },
      ]);
      expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['вопрос', why, 'ask'],
      ['сайт кандидата', field('id:site', 'Website'), 'ask'],
      ['согласие шире обработки', { ...gdpr, label: 'I accept the terms' }, 'manual'],
    ])('вторая страница требует ответа (%s): отправки нет', async (_name, asked, kind) => {
      moveTo(asked);
      expect((await auto([name, resume])).kind).toBe(kind);
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
      expect(journal.record).not.toHaveBeenCalled();
    });

    it('капча вместо следующей страницы: отправки нет', async () => {
      desktop.nextAtsStep.mockResolvedValue({ state: 'captcha', reason: null, invalidKeys: [] });
      expect(await auto([name, resume])).toMatchObject({ kind: 'manual', reason: 'captcha' });
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    });

    it('резюме на второй странице прикладывается; форма без резюме не уходит', async () => {
      moveTo(resume);
      expect((await auto([name])).kind).toBe('sent');
      moveTo(phone);
      expect((await auto([name])).kind).toBe('manual');
      expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    });
  });

  describe.each([
    ['автоотклик', { automatic: true as const }],
    ['по кнопке', {}],
  ])('согласие на первой странице, %s', (_name, more) => {
    const first = () => formOf(report([name, resume, gdpr], 'next'), HOST, 'Acme') as AtsForm;
    const next = (state: string, ...fields: AtsField[]) => ({
      state,
      reason: null,
      invalidKeys: [],
      ...(state === 'moved' ? { form: report(fields) } : {}),
    });

    it('записано до «Далее» и один раз, номер уходит с отправкой', async () => {
      desktop.nextAtsStep.mockResolvedValue(next('moved'));
      expect((await run(first(), { ...more, letter: '' })).kind).toBe('sent');
      expect(journal.record).toHaveBeenCalledTimes(1);
      expect(journal.record.mock.invocationCallOrder[0]).toBeLessThan(
        desktop.nextAtsStep.mock.invocationCallOrder[0]!,
      );
      expect(desktop.submitAtsForm.mock.calls[0]![2]).toMatchObject({ consentIds: ['id'] });
      expect(journal.result.mock.calls).toEqual([['id', 'sent']]);
    });

    it('не записалось: «Далее» не нажато', async () => {
      journal.record.mockRejectedValue(new Error('сеть'));
      expect(await run(first(), more)).toEqual({ kind: 'failed' });
      expect(desktop.nextAtsStep).not.toHaveBeenCalled();
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    });

    it('анкета оборвалась на следующей странице: запись есть, отклик не отправлен', async () => {
      const broken = { ...why, key: 'id:other', label: 'Other question' };
      desktop.nextAtsStep.mockResolvedValue(next('moved', broken));
      expect((await run(first(), more)).kind).toBe('ask');
      desktop.nextAtsStep.mockResolvedValue(next('captcha'));
      expect((await run(first(), more)).kind).toBe('manual');
      desktop.nextAtsStep.mockRejectedValue(new Error('окно закрыто'));
      await expect(run(first(), more)).rejects.toThrow('окно закрыто');
      expect(journal.record).toHaveBeenCalledTimes(3);
      expect(journal.result.mock.calls).toEqual(Array(3).fill(['id', 'failed']));
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    });
  });

  it('страница без единого ответа проходится, если она не первая', async () => {
    const gender = field('id:gender', 'Gender', { kind: 'select', required: false });
    const options = [{ value: 'm', label: 'Male' }];
    const moved = (fields: readonly AtsField[], step: 'next' | 'submit') => ({
      state: 'moved',
      reason: null,
      invalidKeys: [],
      form: report(fields, step),
    });
    desktop.nextAtsStep
      .mockResolvedValueOnce(moved([{ ...gender, options }], 'next'))
      .mockResolvedValueOnce(moved([], 'submit'));
    const first = formOf(report([name], 'next'), HOST, 'Acme') as AtsForm;
    expect((await run(first, { letter: '' })).kind).toBe('sent');
    expect(desktop.nextAtsStep).toHaveBeenCalledTimes(2);
    expect(desktop.fillAtsForm.mock.calls.map((call) => call[1].length)).toEqual([1, 0, 0]);
  });

  it.each([
    [receipt({ outcome: 'unconfirmed' }), 'unconfirmed'],
    [receipt({ outcome: 'captcha' }), 'captcha'],
    [receipt({ outcome: 'code' }), 'code'],
    [receipt({ outcome: 'not_submitted', reason: 'already_submitted' }), 'unconfirmed'],
    [receipt({ outcome: 'rejected' }), 'refused'],
    [receipt({ outcome: 'captcha', pressedAtMs: null }), 'captcha'],
    [receipt({ outcome: 'not_submitted', reason: 'off_target', pressedAtMs: null }), 'manual'],
    [
      receipt({ outcome: 'not_submitted', reason: 'attempt_unrecorded', pressedAtMs: null }),
      'failed',
    ],
  ])('итог %#: %s', async (answer, kind) => {
    desktop.submitAtsForm.mockResolvedValue(answer);
    expect((await run(form(name))).kind).toBe(kind);
  });

  it('проверка до нажатия: у кандидата окно остаётся, автоотклик отдаёт отклик ему', async () => {
    desktop.submitAtsForm.mockResolvedValue(receipt({ outcome: 'captcha', pressedAtMs: null }));
    expect(await run(form(name))).toEqual({ kind: 'captcha', host: HOST, unpressed: true });
    expect(await run(form(name, resume), { automatic: true })).toMatchObject({
      kind: 'manual',
      reason: 'captcha',
    });
  });

  it.each(['submit_ambiguous', 'submit_disabled'] as const)(
    'кнопка не нажата (%s): причина названа, отклик остаётся на «Отправке»',
    async (reason) => {
      desktop.submitAtsForm.mockResolvedValue(
        receipt({ outcome: 'not_submitted', reason, pressedAtMs: null }),
      );
      expect(await run(form(name))).toEqual({ kind: 'failed', rejected: 'button' });
    },
  );

  it('ответ приложения потерян после нажатия — не подтверждено', async () => {
    desktop.submitAtsForm.mockRejectedValue(new Error('lost'));
    expect(await run(form(name))).toEqual({ kind: 'unconfirmed', host: HOST });
  });

  it.each([
    ['captcha', 'captcha'],
    ['account_required', 'account_required'],
    ['form_missing', 'other'],
    ['off_target', 'other'],
  ] as const)('страница %s: причина очереди %s', (state, reason) => {
    expect(formOf({ ...report([]), state }, HOST, 'Acme')).toEqual({
      kind: 'manual',
      reason,
      host: HOST,
    });
  });
});

it('форма помнит площадку по отчёту, а не по имени хоста', () => {
  const read = formOf({ ...report([name]), adapter: 'teamtailor' }, 'careers.acme.example', 'Acme');
  expect(read).toMatchObject({ adapter: 'teamtailor' });
});

describe('B922: форма уходит без нажатия кандидата', () => {
  it('галочка записана в журнал как автоотклик до нажатия', async () => {
    const result = await run(form(name, resume, gdpr), { automatic: true });
    expect(result.kind).toBe('sent');
    expect(journal.record).toHaveBeenCalledWith(
      expect.objectContaining({ checkboxText: gdpr.label, command: AUTO_SEND_COMMAND }),
    );
    expect(journal.record.mock.invocationCallOrder[0]).toBeLessThan(
      desktop.submitAtsForm.mock.invocationCallOrder[0]!,
    );
  });

  it('согласие шире обработки: форма даже не заполняется', async () => {
    const terms = { ...gdpr, label: 'I accept the terms and the privacy policy' };
    expect(await run(form(name, resume, terms), { automatic: true })).toEqual({
      kind: 'manual',
      reason: 'other',
      host: HOST,
      consent: true,
    });
    expect(desktop.fillAtsForm).not.toHaveBeenCalled();
    expect(journal.record).not.toHaveBeenCalled();
  });

  it('обязательная рассылка узнаётся уже при чтении формы', () => {
    const news = { ...gdpr, label: 'Subscribe me to your newsletter' };
    expect(form(name, news)).toMatchObject({ kind: 'manual', consent: true });
  });

  const news = field('id:news', 'Receive our newsletter?', {
    kind: 'radio',
    required: false,
    options: ['Yes', 'No'].map((label) => ({ value: label, label })),
  });
  const heldNews = (options = news.options) => {
    const list = { ...news, options };
    let held = options[0]!.value;
    desktop.fillAtsForm.mockImplementation(async (_: string, entries: readonly AtsEntry[]) => {
      held = entries.find(({ key }) => key === list.key)?.value ?? held;
      const own = entries.map(({ key, value, file }) => [key, file?.name ?? value]);
      return {
        results: Object.fromEntries(entries.map(({ key }) => [key, 'set'])),
        values: {
          'id:name': 'Марина',
          'id:resume': 'cv.pdf',
          ...Object.fromEntries(own),
          'id:news': held,
        },
      };
    });
    return list;
  };

  it('страница заранее выбрала рассылку: стоит «нет», отклик уходит', async () => {
    const list = heldNews();
    expect((await run(form(name, resume, list))).kind).toBe('sent');
    expect(desktop.fillAtsForm).toHaveBeenLastCalledWith('v1', [{ key: 'id:news', value: 'No' }]);
  });

  it('снять рассылку нечем: кнопка не нажата, форма у кандидата', async () => {
    const list = heldNews([{ value: 'Weekly', label: 'Weekly' }]);
    expect(await run(form(name, resume, list), { automatic: true })).toMatchObject({
      kind: 'manual',
      consent: true,
    });
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });
});

describe('B1012: сохранённые ответы кандидата', () => {
  const ALL = { policy: true, terms: true };
  const check = (
    label: string,
    kind: AtsField['kind'],
    options: AtsField['options'] = [],
  ): AtsField => ({
    key: `id:${label}`,
    label,
    kind,
    role: null,
    required: true,
    options,
    accept: null,
    link: null,
  });
  const YES_NO = [
    { value: '1', label: 'Yes' },
    { value: '0', label: 'No' },
  ];
  const read = (answers: object, ...fields: AtsField[]) =>
    formOf(report(fields), HOST, 'Acme', undefined, ALL, answers) as AtsForm;
  const plan = (at: AtsForm) =>
    planForm(
      at.page,
      { answers: {} },
      { host: HOST, mandateAccepted: true, now: new Date(0), automatic: true },
    );
  const background = check('Are you willing to undergo a background check?', 'radio', YES_NO);
  const sms = check('Do we have permission to text you about your application?', 'select', YES_NO);

  it('«да» ставится с записью в журнал, «нет» про SMS — без согласия', () => {
    const { entries, consents, questions } = plan(
      read({ background: true, sms: false }, name, background, sms),
    );
    expect(entries).toEqual([
      { key: background.key, value: 'Yes' },
      { key: sms.key, value: 'No' },
    ]);
    expect(consents.map(({ text }) => text)).toEqual([background.label]);
    expect(questions.map(({ key }) => key)).toEqual([name.key]);
  });

  const FIVE = [
    ['правила компании', "Do you agree to follow the company's policies?"],
    ['арбитраж', 'Do you agree to binding arbitration?'],
    ['18 лет', 'Are you at least 18 years old?'],
    ['проверка биографии', 'Are you willing to undergo a background check?'],
    ['SMS', 'Do we have permission to text you about your application?'],
  ] as const;
  const ANSWERED = {
    companyRules: true,
    arbitration: true,
    adult: true,
    background: true,
    sms: true,
  };
  it.each(
    FIVE.flatMap(([name_, label]) =>
      (['radio', 'select'] as const).map((kind) => [name_, kind, label] as const),
    ),
  )('сохранённый ответ заполняет: %s, %s', (_name, kind, label) => {
    const asked = check(label, kind, YES_NO);
    expect(plan(read(ANSWERED, name, asked)).entries).toContainEqual({
      key: asked.key,
      value: 'Yes',
    });
  });

  it('ответ в этой анкете сильнее сохранённого', () => {
    const { entries } = planForm(
      read({ sms: false }, name, sms).page,
      { answers: { [sms.key]: 'Yes' } },
      { host: HOST, mandateAccepted: true, now: new Date(0) },
    );
    expect(entries).toEqual([{ key: sms.key, value: 'Yes' }]);
  });

  it('ответа нет — поле ждёт его, прежнее поручение не отвечает ничего', () => {
    expect(read({}, background).page[0]).toMatchObject({ waitsFor: ['background'] });
    const old = formOf(
      report([background]),
      HOST,
      'Acme',
      undefined,
      { policy: true, terms: false },
      { background: true },
    ) as AtsForm;
    expect(old.page[0]).not.toHaveProperty('saved');
  });

  it('подпись именем ставится только под «сведения верны» и пишется в журнал', () => {
    const TRUE = 'I certify that the information provided is true and complete.';
    const sign = (label: string) => field('id:sign', label);
    const at = (label: string, more = {}) =>
      planForm(
        read({}, name, sign(label)).page,
        { fullName: 'Марина Соколова', answers: {} },
        { host: HOST, mandateAccepted: true, now: new Date(0), automatic: true, ...more },
      );
    const signed = at(`${TRUE} Signature`);
    expect(signed.entries).toContainEqual({ key: 'id:sign', value: 'Марина Соколова' });
    expect(signed.consents.map(({ key }) => key)).toEqual(['id:sign']);
    for (const label of [
      'Signature',
      `${TRUE} I agree to binding arbitration. Signature`,
      'I accept the offer. Signature',
    ])
      expect(at(label).entries).not.toContainEqual(expect.objectContaining({ key: 'id:sign' }));
    expect(at(`${TRUE} Signature`, { mandateAccepted: false }).consents).toEqual([]);
  });

  it('вариант со своим условием выбирает кандидат', () => {
    const odd = {
      ...background,
      options: [
        { value: '1', label: 'Yes, and I waive my rights' },
        { value: '0', label: 'No' },
      ],
    };
    expect(plan(read({ background: true }, odd)).entries).toEqual([]);
  });

  it('автоотклик ждёт только ответов из «Настроить»; ещё один вопрос — и форма достаётся кандидату', async () => {
    const waiting = await run(read({}, background), { automatic: true });
    expect(waiting).toMatchObject({ kind: 'ask', waitsForAnswers: true });
    const mixed = await run(read({}, background, check('Why us?', 'textarea')), {
      automatic: true,
    });
    expect(mixed).not.toHaveProperty('waitsForAnswers');
  });
});
