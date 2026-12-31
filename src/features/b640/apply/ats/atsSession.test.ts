import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const desktop = vi.hoisted(() => ({
  openAtsForm: vi.fn(),
  closeAtsForm: vi.fn(),
  readAtsOptions: vi.fn(),
}));
const consents = vi.hoisted(() => ({ getAccountCapabilityConsents: vi.fn() }));
vi.mock('./atsDesktop', () => desktop);
vi.mock('../../../account/accountCapabilityConsentApi', () => consents);
const loadAtsResume = vi.hoisted(() => vi.fn());
const loadAtsLetter = vi.hoisted(() => vi.fn());
const profile = vi.hoisted(() => ({ facts: {} as Record<string, string> }));
vi.mock('./atsFacts', () => ({
  loadAtsFacts: async () => profile.facts,
  loadAtsResume,
  loadAtsLetter,
}));

const { MANUAL_APPLY_MANDATES, TERMS_MANDATES } = await import('../../../legal/capabilityConsents');
const {
  closeCandidateWindow,
  inCandidateWindow,
  inWindow,
  isCandidateWindow,
  mandateAccepted,
  openForm,
  releaseCandidateWindow,
  sendSession,
} = await import('./atsSession');

const ADDRESS = { url: 'https://jobs.lever.co/acme/1/apply', host: 'jobs.lever.co' };
const NAME = {
  key: 'id:name',
  label: 'Full name',
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
};
const READY = {
  state: 'ready',
  adapter: 'lever',
  host: ADDRESS.host,
  form: { fields: [NAME], step: 'submit' },
};

/** Работа, которую закончит сам тест. */
function held() {
  let finish = () => undefined as void;
  const done = new Promise<void>((resolve) => {
    finish = resolve;
  });
  return { job: () => done, finish: () => finish() };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  desktop.openAtsForm.mockReset().mockResolvedValue(READY);
  desktop.closeAtsForm.mockReset().mockResolvedValue(undefined);
  consents.getAccountCapabilityConsents.mockReset().mockResolvedValue([]);
});
afterEach(() => releaseCandidateWindow());

describe('B922: окно форм у кандидата и у автооткликов одно', () => {
  it('открытая форма держит окно за кандидатом', async () => {
    await openForm('v1', ADDRESS, 'Acme');
    expect(isCandidateWindow()).toBe(true);
  });

  it('форма не открылась или не для приложения: окно свободно', async () => {
    desktop.openAtsForm.mockRejectedValueOnce(new Error('сеть'));
    await expect(openForm('v1', ADDRESS, 'Acme')).rejects.toThrow();
    expect(isCandidateWindow()).toBe(false);
    desktop.openAtsForm.mockResolvedValueOnce({ ...READY, state: 'captcha' });
    await openForm('v1', ADDRESS, 'Acme');
    expect(isCandidateWindow()).toBe(false);
  });

  it('нажатие кандидата ждёт идущий автоотклик и не идёт вместе с ним', async () => {
    const auto = held();
    const running = inWindow(auto.job);
    const send = vi.fn(async () => 'ушло');
    const sent = inCandidateWindow(send);
    await settle();
    expect(send).not.toHaveBeenCalled();
    expect(isCandidateWindow()).toBe(true);
    auto.finish();
    await running;
    expect(await sent).toBe('ушло');
  });

  it('уход с экрана не закрывает форму идущего автоотклика', async () => {
    const auto = held();
    const running = inWindow(auto.job);
    const closed = closeCandidateWindow();
    await settle();
    expect(desktop.closeAtsForm).not.toHaveBeenCalled();
    auto.finish();
    await running;
    await closed;
    expect(desktop.closeAtsForm).toHaveBeenCalledTimes(1);
  });

  it('кандидат ушёл, пока форма открывалась: окно закрыто и свободно', async () => {
    const opened = openForm('v1', ADDRESS, 'Acme');
    const closed = closeCandidateWindow();
    await opened;
    await closed;
    expect(desktop.closeAtsForm).toHaveBeenCalledTimes(1);
    expect(isCandidateWindow()).toBe(false);
  });
});

describe('B922: город выбирают при чтении формы', () => {
  const city = {
    ...NAME,
    key: 'id:candidate-location',
    label: 'Location (City)',
    kind: 'combobox',
  };
  const options = [
    { value: 'Dubai, Dubai, United Arab Emirates', label: 'Dubai, Dubai, United Arab Emirates' },
    { value: 'Dubai, Virginia, United States', label: 'Dubai, Virginia, United States' },
  ];
  const read = async () => {
    desktop.openAtsForm.mockResolvedValue({
      ...READY,
      form: { fields: [NAME, city], step: 'submit' },
    });
    const opened = await openForm('v1', ADDRESS, 'Acme');
    if (opened.kind !== 'form') throw new Error(opened.kind);
    return opened.form.page[1]!;
  };
  beforeEach(() => {
    profile.facts = { location: 'Dubai, UAE', city: 'Dubai' };
    desktop.readAtsOptions.mockReset().mockResolvedValue(options);
    const versionId = MANUAL_APPLY_MANDATES[0];
    consents.getAccountCapabilityConsents.mockResolvedValue([{ versionId, revokedAt: null }]);
  });
  afterEach(() => {
    profile.facts = {};
  });

  it('строки списка под город профиля приходят вместе с вопросами', async () => {
    expect((await read()).options).toEqual(options);
    expect(desktop.readAtsOptions).toHaveBeenCalledExactlyOnceWith('v1', city.key, 'Dubai');
  });

  it.each([
    ['пуст', () => desktop.readAtsOptions.mockResolvedValue([])],
    ['не прочитался', () => desktop.readAtsOptions.mockRejectedValue(new Error('нет ответа'))],
  ])('список %s: вопрос остаётся текстовым, форма открыта', async (_name, given) => {
    given();
    expect((await read()).options).toEqual([]);
  });

  it.each([
    ['не дано', async () => []],
    ['не прочиталось', async () => Promise.reject(new Error('сеть'))],
  ])('поручение на отклик %s: город на сайте не набирается', async (_name, given) => {
    consents.getAccountCapabilityConsents.mockImplementation(given);
    expect((await read()).options).toEqual([]);
    expect(desktop.readAtsOptions).not.toHaveBeenCalled();
  });

  it('почта и имя при чтении формы не набираются, даже если поле — список', async () => {
    profile.facts = { fullName: 'Мила Пример', email: 'mila@example.com' };
    const listed = [NAME, { ...NAME, key: 'id:email', label: 'Email' }];
    const fields = listed.map((field) => ({ ...field, kind: 'combobox' }));
    desktop.openAtsForm.mockResolvedValue({ ...READY, form: { fields, step: 'submit' } });
    await openForm('v1', ADDRESS, 'Acme');
    expect(desktop.readAtsOptions).not.toHaveBeenCalled();
  });

  it('города в профиле нет: список не трогаем', async () => {
    profile.facts = {};
    expect((await read()).options).toEqual([]);
    expect(desktop.readAtsOptions).not.toHaveBeenCalled();
  });
});

it('B922: файл письма не собрался — форма не заполняется и не отправляется', async () => {
  loadAtsLetter.mockRejectedValue(new Error('500'));
  const deps = new Proxy({}, { get: () => () => expect.unreachable('форма тронута') }) as never;
  const field = { ...NAME, key: 'id:cover_letter', label: 'Cover Letter', kind: 'file' };
  const form = { adapter: 'greenhouse', page: [field], passed: [], recorded: [], step: 'submit' };
  const result = await sendSession(
    { form, facts: { fullName: 'Мила Пример' } } as never,
    {
      vacancyId: 'v1',
      employer: 'Acme',
      approved: { applicationId: 'a', resume: null } as never,
      letterText: 'Здравствуйте!',
      draft: {},
    },
    { ...(deps as object), journal: { settle: vi.fn() } } as never,
  );
  expect(result).toEqual({ kind: 'failed', rejected: 'letter' });
  expect(loadAtsLetter).toHaveBeenCalledWith('a', 'Здравствуйте!', 'Мила Пример');
});

describe('B922: галочку политики ставит только поручение, которое её называет', () => {
  const policy = {
    ...NAME,
    key: 'id:policy',
    label: 'I accept the privacy policy',
    kind: 'checkbox',
  };
  const mixed = {
    ...policy,
    key: 'id:mixed',
    label: 'I accept the Privacy Policy and Terms of Use',
  };
  const marks = async () => {
    const form = { fields: [NAME, policy, mixed], step: 'submit' };
    desktop.openAtsForm.mockResolvedValue({ ...READY, form });
    const opened = await openForm('v1', ADDRESS, 'Acme');
    if (opened.kind !== 'form') throw new Error(opened.kind);
    return opened.form.page.flatMap((field) => (field.isPolicyMandated || field.mandated ? [field.key] : []));
  };
  const accepted = (versionId: string, revokedAt: string | null = null) =>
    consents.getAccountCapabilityConsents.mockResolvedValue([{ versionId, revokedAt }]);

  it('v1.3 — отмечена только галочка о политике, составная остаётся кандидату', async () => {
    accepted('actions_on_behalf-v1.3');
    expect(await marks()).toEqual(['id:policy']);
  });

  it('B1012: форма с письмом помечает заверение, без письма — нет', async () => {
    accepted('actions_on_behalf-v1.4');
    const truth = { ...policy, key: 'id:truth', label: 'I certify that the information provided is true' };
    const letter = { ...NAME, key: 'id:letter', label: 'Cover letter', kind: 'textarea' };
    const read = async (fields: readonly object[], step = 'submit') => {
      desktop.openAtsForm.mockResolvedValue({ ...READY, form: { fields, step } });
      const opened = await openForm('v1', ADDRESS, 'Acme');
      if (opened.kind !== 'form') throw new Error(opened.kind);
      return opened.form.page.find(({ key }) => key === 'id:truth');
    };
    expect(await read([NAME, letter, truth])).toMatchObject({ mandated: 'truth', isBesideLetter: true });
    expect(await read([NAME, truth])).not.toHaveProperty('isBesideLetter');
    expect(await read([NAME, truth], 'next')).toMatchObject({ isBesideLetter: true });
  });

  it('B1012: «согласен с условиями» отмечается только со ссылкой на правила', async () => {
    accepted('actions_on_behalf-v1.4');
    const marked = async (link: string | null) => {
      const bare = { ...policy, key: 'id:bare', label: 'I agree to the terms', link };
      desktop.openAtsForm.mockResolvedValue({ ...READY, form: { fields: [NAME, bare], step: 'submit' } });
      const opened = await openForm('v1', ADDRESS, 'Acme');
      return opened.kind === 'form' && opened.form.page.some(({ mandated }) => mandated === 'terms');
    };
    expect(await marked('https://acme.com/terms')).toBe(true);
    expect(await marked('https://acme.com/offer-terms')).toBe(false);
    expect(await marked(null)).toBe(false);
  });

  it('B1012: v1.4 — отмечены и условия', async () => {
    accepted('actions_on_behalf-v1.4');
    expect(await marks()).toEqual(['id:policy', 'id:mixed']);
  });

  it.each([
    ['actions_on_behalf-v1.4', '2026-12-31T10:00:00.000Z'],
    ['actions_on_behalf-v1.2', null],
    ['actions_on_behalf-v1.3', '2026-12-24T10:00:00.000Z'],
  ])('%s, отзыв %s — не отмечена', async (version, revokedAt) => {
    accepted(version, revokedAt);
    expect(await marks()).toEqual([]);
  });

  it('согласия не прочитаны — форма открывается, галочка за кандидатом', async () => {
    consents.getAccountCapabilityConsents.mockRejectedValue(new Error('сеть'));
    expect(await marks()).toEqual([]);
  });
});

it('B922: одобренное резюме не прочиталось — форма сайта не заполняется и не отправляется', async () => {
  loadAtsResume.mockRejectedValue(new Error('404'));
  const deps = new Proxy({}, { get: () => () => expect.unreachable('форма тронута') }) as never;
  const resume = { kind: 'master', versionId: null, documentId: 'd', snapshotAt: '' } as const;
  const form = { page: [], passed: [], step: 'submit', adapter: 'teamtailor' } as never;
  await expect(
    sendSession(
      { form, facts: { fullName: 'Мила Пример' } } as never,
      {
        vacancyId: 'v1',
        employer: 'Acme',
        approved: { applicationId: 'a', resume },
        letterText: '',
        draft: {},
      },
      deps,
    ),
  ).rejects.toThrow('404');
  expect(loadAtsResume).toHaveBeenCalledWith(resume, 'Мила Пример');
});

it('B1012: разрешение на условия отозвали после чтения формы — отправка спрашивает поручение заново', async () => {
  const accept = (...versions: readonly string[]) =>
    consents.getAccountCapabilityConsents.mockResolvedValue(versions.map((versionId) => ({ versionId, revokedAt: null })));
  const scope = { policy: true, terms: true };
  accept(TERMS_MANDATES[0]!);
  expect(await mandateAccepted(scope)).toBe(true);
  accept(MANUAL_APPLY_MANDATES.find((version) => !TERMS_MANDATES.includes(version))!);
  expect(await mandateAccepted(scope)).toBe(false);
  expect(await mandateAccepted()).toBe(true);
});
