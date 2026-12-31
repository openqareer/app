import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LabelFact } from '../../shared/candidateField';
import { goesWithoutCandidate, type RequiredFields } from '../domain/siteFormFields';
import { isSiteFormPaused, readSiteForm as readWith, resetSiteFormRefusals, type SiteFormProblem } from './siteFormReader';

const readSiteForm = (url: string, fetchImpl: typeof fetch) => readWith(url, undefined, fetchImpl);

beforeEach(() => resetSiteFormRefusals());

const JOB = '84b0f708-e0b1-4535-a34e-5baa5e14efb2';
const ASHBY = `https://jobs.ashbyhq.com/Redesign%20Health/${JOB}`;
const LEVER = `https://jobs.lever.co/acme/${JOB}`;
const BAMBOO = 'https://acme.bamboohr.com/careers/41?source=indeed';
const GREENHOUSE = 'https://job-boards.greenhouse.io/acme/jobs/77';
const answering = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
const calledUrl = (fetchImpl: ReturnType<typeof answering>) => String(fetchImpl.mock.calls[0]?.[0]);

describe('B922: форма Ashby', () => {
  const entry = (title: string, type: string, isRequired = true) => ({ isRequired, field: { title, type } });
  const posting = (fieldEntries: readonly unknown[], surveyForms: readonly unknown[] = []) => ({
    data: { jobPosting: { applicationForm: { sections: [{ fieldEntries }] }, surveyForms } },
  });

  it('отдаёт обязательные поля, незнакомые виды — кандидату', async () => {
    const fetchImpl = answering(
      posting([entry('Name', 'String'), entry('Resume', 'File'), entry('Location', 'Location'), entry('Blog', 'Url', false)]),
    );
    expect(await readSiteForm(`${ASHBY}/application`, fetchImpl)).toEqual([
      { label: 'Name', kind: 'text' },
      { label: 'Resume', kind: 'file' },
      { label: 'Location', kind: 'other' },
    ]);
    const { method, body, redirect } = fetchImpl.mock.calls[0]![1]!;
    expect({ method, redirect }).toEqual({ method: 'POST', redirect: 'error' });
    expect(JSON.parse(String(body)).variables).toEqual({ board: 'Redesign Health', job: JOB });
  });

  it('обязательный вопрос опроса виден, снятая вакансия не читается', async () => {
    const survey = [{ sections: [{ fieldEntries: [entry('Gender', 'ValueSelect')] }] }];
    expect(await readSiteForm(ASHBY, answering(posting([entry('Name', 'String')], survey)))).toHaveLength(2);
    expect(await readSiteForm(ASHBY, answering({ data: { jobPosting: null } }))).toBe('unreadable');
  });
});

describe('B922: форма Lever', () => {
  const page = (more: string) =>
    `<input type="text" name="name" required><input name="email" type="email" required><input type="file" name="resume">${more}`;

  it('читает страницу отклика', async () => {
    const fetchImpl = answering(page('<input type="text" name="urls[LinkedIn URL]" required><input name="phone">'));
    expect(await readSiteForm(`${LEVER}?lever-source=Indeed`, fetchImpl)).toEqual([
      { label: 'Full name', kind: 'text' },
      { label: 'Email', kind: 'text' },
      { label: 'LinkedIn URL', kind: 'text' },
    ]);
    expect(calledUrl(fetchImpl)).toBe(`${LEVER}/apply`);
  });

  it.each([
    ['место', '<input class="location-input" name="location" required>'],
    ['вопрос', '<textarea name="cards[a][field0]" required="required"></textarea>'],
    ['группа галочек только в описании', '<input type="hidden" name="cards[a][baseTemplate]" value="{&quot;required&quot;:true}">'],
  ])('%s: отвечает кандидат', async (_name, control) => {
    const fields = await readSiteForm(LEVER, answering(page(control)));
    expect(fields).toContainEqual(expect.objectContaining({ kind: 'other' }));
  });

  it('страница больше общего предела читается, без формы — нет', async () => {
    expect(await readSiteForm(LEVER, answering(page(' '.repeat(750_000))))).toHaveLength(2);
    expect(await readSiteForm(LEVER, answering('<h1>Not found</h1>'))).toBe('unreadable');
  });
});

describe('B922: форма Workable', () => {
  const ask = (label: string, type: string, required = true) => ({ id: label, label, type, required });

  it('читает поля всех разделов', async () => {
    const fetchImpl = answering([
      { name: 'Personal', fields: [ask('First name', 'text'), ask('Email', 'email'), ask('Headline', 'text', false)] },
      { name: 'Details', fields: [ask('Photo', 'file'), ask('Do you agree?', 'boolean')] },
    ]);
    expect(await readSiteForm('https://apply.workable.com/acme/j/ABBA75AE4B/apply/', fetchImpl)).toEqual([
      { label: 'First name', kind: 'text' },
      { label: 'Email', kind: 'text' },
      { label: 'Photo', kind: 'file' },
      { label: 'Do you agree?', kind: 'other' },
    ]);
    expect(calledUrl(fetchImpl)).toBe('https://apply.workable.com/api/v1/jobs/ABBA75AE4B/form');
  });

  it('ответ без полей — форма не прочитана', async () => {
    expect(await readSiteForm('https://apply.workable.com/j/ABBA75AE4B', answering({ error: 'x' }))).toBe('unreadable');
  });
});

describe('B922: форма BambooHR и Greenhouse', () => {
  const input = (label: string, isRequired = true) => ({ label, isRequired, value: '' });
  const bamboo = (formFields: object, jobOpeningStatus = 'Open') => ({ result: { jobOpening: { jobOpeningStatus }, formFields } });

  it('BambooHR: адрес и вопросы работодателя остаются кандидату', async () => {
    const form = {
      firstName: input('First Name'), state: input('State'), zip: input('ZIP', false), resumeFileId: input('Resume'),
      customQuestions: [{ question: 'Notice?', isRequired: true, type: 'short' }], genderId: [],
    };
    const fetchImpl = answering(bamboo(form));
    expect(await readSiteForm(BAMBOO, fetchImpl)).toEqual([
      { label: 'First Name', kind: 'text' },
      { label: 'State', kind: 'other' },
      { label: 'Resume', kind: 'file' },
      { label: 'Notice?', kind: 'other' },
    ]);
    expect(calledUrl(fetchImpl)).toBe('https://acme.bamboohr.com/careers/41/detail');
    expect(await readSiteForm(BAMBOO, answering(bamboo(form, 'Closed')))).toBe('unreadable');
  });

  it.each([GREENHOUSE, 'https://job-boards.greenhouse.io/embed/job_app?for=acme&token=77'])('Greenhouse: %s', async (url) => {
    const ask = (label: string, type: string, required = true) => ({ label, required, fields: [{ name: 'x', type }] });
    const fetchImpl = answering({
      questions: [ask('Email', 'input_text'), ask('Portfolio', 'input_file'), ask('Visa?', 'multi_value_single_select'), ask('Site', 'input_text', false)],
      location_questions: [ask('Latitude', 'input_hidden'), ask('Location', 'input_text')],
      data_compliance: [{ type: 'gdpr', requires_retention_consent: true }],
      demographic_questions: { questions: [{ label: 'Gender', required: true }] },
    });
    expect(await readSiteForm(url, fetchImpl)).toEqual([
      { label: 'Email', kind: 'text' },
      { label: 'Portfolio', kind: 'file' },
      { label: 'Visa?', kind: 'other' },
      { label: 'Location', kind: 'text' },
      { label: 'Gender', kind: 'other' },
      { label: 'Consent', kind: 'other' },
    ]);
    expect(calledUrl(fetchImpl)).toBe('https://boards-api.greenhouse.io/v1/boards/acme/jobs/77?questions=true');
  });
});

describe('B922: форма Recruitee и Teamtailor', () => {
  it('Recruitee: обязательные поля самой площадки', async () => {
    const offer = { slug: 'cto', open_questions: [], options_phone: 'required', options_photo: 'required', options_cv: 'optional' };
    expect(await readSiteForm('https://acme.recruitee.com/o/cto/c/new', answering({ offer }))).toEqual([
      { label: 'Full name', kind: 'text' },
      { label: 'Email', kind: 'text' },
      { label: 'Phone', kind: 'text' },
      { label: 'Photo', kind: 'file' },
    ]);
    expect(await readSiteForm('https://acme.recruitee.com/o/cto', answering({ offer: null }))).toBe('unreadable');
  });

  it('Teamtailor: поля со звёздочкой', async () => {
    const star = (label: string) => `<label for="x">${label}<sup aria-hidden="true">*</sup><span>Required</span></label>`;
    const job = '<input type="hidden" value="77" name="candidate[job_applications_attributes][0][job_id]" />';
    const html = `${star('First name')}${star('Address')}${star('Upload CV')}<label for="y">Cover letter</label>${job}`;
    expect(await readSiteForm('https://acme.teamtailor.com/jobs/77-cto', answering(html))).toEqual([
      { label: 'First name', kind: 'text' },
      { label: 'Address', kind: 'text' },
      { label: 'Upload CV', kind: 'file' },
    ]);
  });
});

describe('B922: отказы и сбои', () => {
  it.each([403, 429])('%i останавливает чтение всей площадки, другие читаются', async (status) => {
    const refused = answering('', status);
    expect(await readSiteForm(LEVER, refused)).toBe('paused');
    expect(await readSiteForm(LEVER.replace('acme', 'other'), refused)).toBe('paused');
    expect(refused).toHaveBeenCalledTimes(1);
    expect(await readSiteForm(BAMBOO, answering({}))).toBe('unreadable');
  });

  it('отказ Recruitee останавливает и другие его доски', async () => {
    const refused = answering('', 429);
    expect(await readSiteForm('https://acme.recruitee.com/o/cto', refused)).toBe('paused');
    expect(await readSiteForm('https://other.recruitee.com/o/cto', refused)).toBe('paused');
    expect(refused).toHaveBeenCalledTimes(1);
  });

  it('сбой сети и ошибка сервера повторяются, снятая страница — нет', async () => {
    expect(await readSiteForm(LEVER, vi.fn(async () => Promise.reject(new Error('сеть'))))).toBe('failed');
    expect(await readSiteForm(LEVER, answering('', 502))).toBe('failed');
    expect(await readSiteForm(LEVER, answering('', 404))).toBe('unreadable');
    expect(await readSiteForm(BAMBOO, answering('<html>'))).toBe('unreadable');
  });

  it.each([
    ['код ответа', answering('', 502), { reason: 'status', status: 502 }],
    ['отказ площадки', answering('', 429), { reason: 'status', status: 429 }],
    ['снятая страница', answering('', 404), { reason: 'status', status: 404 }],
    ['разбор', answering('<html>'), { reason: 'not_parsed', status: 200 }],
    ['слишком большой ответ', answering('x'.repeat(2_000_001)), { reason: 'too_large', status: 200 }],
    ['сеть', vi.fn(async () => Promise.reject(new Error(`сбой ${BAMBOO}`))), { reason: 'network' }],
  ])('причина непрочитанной формы: %s, без адреса', async (_name, fetchImpl, expected) => {
    const problems: SiteFormProblem[] = [];
    await readWith(BAMBOO, (problem) => problems.push(problem), fetchImpl as typeof fetch);
    expect(problems).toEqual([{ board: 'bamboohr', ms: expect.any(Number) as number, ...expected }]);
  });

  it('причина непрочитанной формы: вышел срок', async () => {
    vi.useFakeTimers();
    try {
      const problems: SiteFormProblem[] = [];
      const silent = vi.fn(
        async (_url: unknown, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('срок')))),
      );
      const reading = readWith(BAMBOO, (problem) => problems.push(problem), silent as typeof fetch);
      await vi.advanceTimersByTimeAsync(8_000);
      expect(await reading).toBe('failed');
      expect(problems).toEqual([{ board: 'bamboohr', reason: 'timeout', ms: 8_000 }]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('пауза видна до чтения и только у своей площадки', async () => {
    expect(isSiteFormPaused(LEVER)).toBe(false);
    await readSiteForm(LEVER, answering('', 403));
    expect(isSiteFormPaused(LEVER)).toBe(true);
    expect(isSiteFormPaused(BAMBOO)).toBe(false);
  });

  it('площадка молчит три раза подряд: остальные её формы ждут следующего прохода', async () => {
    const down = answering('', 502);
    for (let read = 0; read < 3; read += 1) expect(await readSiteForm(LEVER, down)).toBe('failed');
    expect(await readSiteForm(LEVER, down)).toBe('paused');
    expect(down).toHaveBeenCalledTimes(3);
  });

  it.each([
    `https://jobs.lever.co.evil.example/acme/${JOB}`,
    `http://jobs.lever.co/acme/${JOB}`,
    `https://u:p@jobs.ashbyhq.com/acme/${JOB}`,
    `https://jobs.ashbyhq.com/%E0%A4%A/${JOB}`,
    'https://acme.bamboohr.com:8443/careers/1',
    'https://job-boards.greenhouse.io/embed/job_app?for=a/b&token=77',
    'https://apply.breezy.hr/p/1',
    'не адрес',
  ])('чужой или незнакомый адрес не запрашивается: %s', async (url) => {
    const fetchImpl = answering('');
    expect(await readSiteForm(url, fetchImpl)).toBe('unreadable');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('B922: форма Pinpoint', () => {
  const URL_ = `https://acme.pinpointhq.com/en/postings/${JOB}`;
  const label = (text: string, required = true) =>
    `<label class="external-form__label ${required ? 'external-form__label--required' : ''}" for="x">${text}</label>`;
  const block = (name: string, payload: object) =>
    `<script type="application/json" class="js-react-on-rails-component" data-component-name="Shared::Form::${name}" data-dom-id="d">${JSON.stringify(payload)}</script>`;
  const question = (name: string, title: string, required = true, parent: number | null = null) =>
    block(`Questions::${name}`, { questionDetails: { title, required }, conditionalQuestionParentQuestionId: parent });
  const page = (...parts: string[]) => `<form id="application-form">${label('First Name')}${label('Email Address')}${label('Phone')}${label('LinkedIn URL', false)}${parts.join('')}</form>`;

  it('контакты, вопросы и обязательная обработка данных; открываемые ответом вопросы не в счёт', async () => {
    const fetchImpl = answering(
      page(
        block('Phonenumberinput', { required: true }),
        '<div class="external-form__label external-form__label--required">Résumé / CV</div><p>Accepted formats: pdf</p>',
        block('Filefield', { labelText: 'Attach Résumé / CV' }),
        question('Boolean', 'Are you 18 years of age or older?'),
        question('Longtext', 'Why us?'),
        question('Shorttext', 'Desired salary', false),
        question('Longtext', 'Provide details', true, 7),
        '<input required="required" type="checkbox" value="1" name="application[process_information]" />',
      ),
    );
    expect(await readSiteForm(`${URL_}?utm=1`, fetchImpl)).toEqual([
      { label: 'First Name', kind: 'text' },
      { label: 'Email Address', kind: 'text' },
      { label: 'Phone', kind: 'text' },
      { label: 'Résumé / CV', kind: 'file' },
      { label: 'Attach Résumé / CV', kind: 'file' },
      { label: 'Are you 18 years of age or older?', kind: 'other' },
      { label: 'Why us?', kind: 'text' },
      { label: 'Allow us to process your personal information', kind: 'other' },
    ]);
    expect(calledUrl(fetchImpl)).toBe(`${URL_}/applications/new`);
  });

  it.each([
    ['подпись с тегом внутри', '<label for="x" class="external-form__label--required">Work permit <span>*</span></label>'],
    ['незнакомый обязательный блок', block('Address', { required: true })],
    ['вопрос без пометки об обязательности', block('Questions::Newkind', { questionDetails: { title: 'T' } })],
    ['блок с другим порядком атрибутов', `<script data-component-name="Shared::Form::Questions::Boolean2" class="js-react-on-rails-component">{"questionDetails":{"title":"a < b","required":true}}</script>`],
    ['другая обязательная галочка', '<input data-m="a>b" type="checkbox" required name="application[accept_terms]">'],
    ['обязательный список', '<select name="application[source]" aria-required="true"></select>'],
    ['незнакомый блок без пометки', block('ConsentCheckbox', { labelText: 'I certify' })],
    ['незнакомый блок, пометка глубже', block('Consent', { field: { required: true } })],
    ['чужие данные формы', '<script type="application/json">{"questions":[{"required":true}]}</script>'],
    ['галочка не полем', '<div role="checkbox" aria-required="true"></div>'],
    ['знак > в атрибуте блока', `<script data-x="a>b" class="js-react-on-rails-component" data-component-name="Shared::Form::Questions::Boolean">{"questionDetails":{"title":"V","required":true}}</script>`],
    ['атрибуты без пробела', '<input type="checkbox"/required name="c">'],
    ['атрибут вплотную к имени', '<input name="c"required>'],
  ])('%s: форма остаётся кандидату', async (_, part) => {
    const known = new Set<LabelFact>(['firstName', 'email', 'phone']);
    const read = async (html: string) => (await readSiteForm(URL_, answering(html))) as RequiredFields;
    expect(goesWithoutCandidate(await read(page()), known)).toBe(true);
    const withPart = await read(page(part));
    expect(withPart).toHaveLength(4);
    expect(goesWithoutCandidate(withPart, known)).toBe(false);
  });

  it.each([
    ['комментарий', '<!-- <script> --><input required name="application[x]">'],
    ['сценарий в форме', '<script>draw()</script>'],
    ['незакрытый сценарий', '<script type="application/json">{}'],
    ['тег в значении атрибута', '<i title="<script"></i><input required name="x"><script type="application/json">{}</script>'],
  ])('%s может скрыть вопрос: форма не читается', async (_, part) => {
    expect(await readSiteForm(URL_, answering(page(part)))).toBe('unreadable');
  });

  it('необязательные блоки настоящей формы и сценарии после неё не мешают', async () => {
    const named = (name: string) => block('x', { label: 'a' }).replace('Shared::Form::x', name);
    const html = `${page(
      '<script type="application/json" id="js-react-on-rails-context">{"locale":"en"}</script>',
      block('Address', {}),
      named('External::Jobs::Equalitymonitoring::Tsselect'),
      named('External::Jobs::Applications::New'),
      '<input class="required" aria-required="false" name="x">',
    )}<script nonce="n">track()</script>`;
    expect(await readSiteForm(URL_, answering(html))).toHaveLength(3);
  });

  it('уход на домен работодателя — не сбой площадки: форма остаётся кандидату', async () => {
    const moved = vi.fn<typeof fetch>(
      async () => new Response(null, { status: 302, headers: { location: 'https://careers.acme.example/' } }),
    );
    for (let read = 0; read < 4; read += 1) expect(await readSiteForm(URL_, moved)).toBe('unreadable');
    expect(moved.mock.calls[0]![1]).toMatchObject({ redirect: 'manual' });
    expect(isSiteFormPaused(URL_)).toBe(false);
    expect(await readSiteForm(URL_, answering('<p>Closed</p>'))).toBe('unreadable');
  });
});

describe('B922: форма Manatal', () => {
  const URL_ = 'https://www.careers-page.com/acme-hr/job/63698R9W';
  const one = (label: string, slug: string, extra: object = {}) => ({
    label, is_required: true, client_field_slug: slug, client_field_field_type: 'text', response_type: 'char', field_type: 'candidate_field', ...extra,
  });
  const FIELDS = [
    one('Full Name', 'full_name'),
    one('Email', 'email'),
    one('Cover Letter', 'description', { is_required: false, client_field_field_type: 'long_text', response_type: 'longtext' }),
    one('Notification', 'current_notice_period'),
    one('Expected salary', 'expected_salary', { client_field_field_type: '', response_type: 'integer' }),
    one('Resume & Cover Letter', '', { field_type: 'resume' }),
    one('Entitled to work in Canada.', '', { field_type: 'other', response_type: 'boolean' }),
  ];
  const site = (terms: string, fields: unknown = FIELDS, status = 200) =>
    vi.fn<typeof fetch>(async (url) =>
      String(url).endsWith('/apply')
        ? new Response(`const selectedJobId = "4448568"; const isTCPPRequired = "${terms}";`)
        : new Response(JSON.stringify(fields), { status }));

  it('номер берётся со страницы, поля — по нему; условия принимает кандидат', async () => {
    const fetchImpl = site('True');
    expect(await readSiteForm(`${URL_}/apply?src=1`, fetchImpl)).toEqual([
      { label: 'Full Name', kind: 'text' },
      { label: 'Email', kind: 'text' },
      { label: 'Notification', kind: 'other' },
      { label: 'Expected salary', kind: 'other' },
      { label: 'Resume', kind: 'file' },
      { label: 'Entitled to work in Canada.', kind: 'other' },
      { label: 'I agree to the terms and conditions & privacy policy', kind: 'other' },
    ]);
    expect(fetchImpl.mock.calls.map(([url]) => String(url))).toEqual([
      `${URL_}/apply`,
      'https://www.careers-page.com/api/v1.0/jobs/4448568/application-form/',
    ]);
    expect(await readSiteForm(URL_, site('False'))).toHaveLength(6);
  });

  it('сбои второго шага копятся до паузы, а чужой текст номер вакансии не подменяет', async () => {
    const down = site('True', '', 500);
    for (let read = 0; read < 3; read += 1) expect(await readSiteForm(URL_, down)).toBe('failed');
    expect(isSiteFormPaused(URL_)).toBe(true);
    resetSiteFormRefusals();
    const two = 'const selectedJobId = "1"; const selectedJobId = "4448568";';
    expect(await readSiteForm(URL_, answering(two))).toBe('unreadable');
    const text = 'isTCPPRequired = "False" const selectedJobId = "7"; const isTCPPRequired = "True";';
    const spoofed = vi.fn<typeof fetch>(async (url) => new Response(String(url).endsWith('/apply') ? text : JSON.stringify(FIELDS)));
    expect(await readSiteForm(URL_, spoofed)).toHaveLength(7);
  });

  it('отказ на втором шаге останавливает площадку, снятая вакансия не читается', async () => {
    expect(await readSiteForm(URL_, answering('<p>Not found</p>'))).toBe('unreadable');
    expect(await readSiteForm(URL_, site('True', []))).toBe('unreadable');
    expect(await readSiteForm(URL_, site('True', '', 403))).toBe('paused');
    expect(isSiteFormPaused(URL_)).toBe(true);
  });
});

describe('B922: уйдёт ли форма без кандидата', () => {
  const known = new Set<LabelFact>(['fullName', 'email', 'phone', 'city', 'linkedin']);
  const text = (label: string) => ({ label, kind: 'text' as const });
  const file = (label: string) => ({ label, kind: 'file' as const });

  it.each([
    [[], true],
    [[text('Name'), text('Email'), text('City'), text('LinkedIn Profile'), file('Resume/CV'), text('Cover Letter')], true],
    [[text('First Name')], false],
    [[text('Location')], false],
    [[text('Name of your manager')], false],
    [[text('')], false],
    [[file('Portfolio')], false],
  ])('%j → %s', (fields, expected) => {
    expect(goesWithoutCandidate(fields, known)).toBe(expected);
  });

  it('чужой текст не вешает сервер', async () => {
    const started = performance.now();
    expect(goesWithoutCandidate([text(`linkedin${'-профиль'.repeat(60)}!`)], known)).toBe(false);
    expect(goesWithoutCandidate(Array.from({ length: 5_000 }, (_, index) => text(`First name (${index})`)), known)).toBe(false);
    expect(await readSiteForm(LEVER, answering('<input '.repeat(280_000)))).toBe('unreadable');
    expect(performance.now() - started).toBeLessThan(2_000);
  });
});
